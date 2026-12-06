const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// Run the actual application with a deterministic clock and layout. No browser
// dependencies are needed; layout and visual behavior are also checked in-browser.
function createBar(width = 708, height = 410) {
  let now = 0;
  let nextId = 1;
  const frames = new Map();
  const timers = new Map();
  const nodes = new Map();
  const listeners = new Map();
  const captures = new Set();
  const context2d = new Proxy({}, { get: (target, key) => target[key] || (() => {}) });
  let document;

  class Element {
    constructor(id) {
      this.id = id;
      this.children = [];
      this.dataset = {};
      this.style = { setProperty() {} };
      this.attributes = {};
      this.handlers = new Map();
      this.classes = new Set();
      this.classList = {
        add: (...names) => names.forEach(name => this.classes.add(name)),
        remove: (...names) => names.forEach(name => this.classes.delete(name)),
        contains: name => this.classes.has(name),
        toggle: (name, force = !this.classes.has(name)) => {
          if (force) this.classes.add(name); else this.classes.delete(name);
          return force;
        },
      };
      this.textContent = '';
      this.hidden = false;
      this.disabled = false;
    }
    set className(value) { this.classes = new Set(value.split(' ')); }
    set innerHTML(value) { this.children = []; }
    appendChild(child) { this.children.push(child); child.parent = this; }
    remove() { if (this.parent) this.parent.children = this.parent.children.filter(el => el !== this); }
    contains(child) { return this === child || this.children.some(el => el.contains(child)); }
    addEventListener(type, fn) { this.handlers.set(type, [...(this.handlers.get(type) || []), fn]); }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    focus() { document.activeElement = this; }
    querySelector() { return nodes.get('opener-head'); }
    setPointerCapture(id) { captures.add(id); }
    hasPointerCapture(id) { return captures.has(id); }
    releasePointerCapture(id) { captures.delete(id); }
    getContext() { return context2d; }
    get clientWidth() { return this.id === 'pov-stage' ? width : this.offsetWidth - (this.id === 'player-glass' ? 6 : 0); }
    get clientHeight() { return this.id === 'pov-stage' ? height : this.offsetHeight - (this.id === 'player-glass' ? 5 : 0); }
    get offsetWidth() { return { 'bottle-wrap': 74, 'mug-player': 112, 'player-glass': 90, 'friend-glass': 90, 'mouth-target': 52 }[this.id] || width; }
    get offsetHeight() { return { 'bottle-wrap': 205, 'mug-player': 150, 'player-glass': 150, 'friend-glass': 150, 'mouth-target': 36 }[this.id] || height; }
    get offsetLeft() {
      return { 'bottle-wrap': width * 0.3 - 28, 'mug-player': width * 0.76 - 56 }[this.id] || 0;
    }
    get offsetTop() {
      return { 'bottle-wrap': height - 52 - 205, 'mug-player': height - 42 - 150 }[this.id] || 0;
    }
    getBoundingClientRect() {
      const rect = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h, width: w, height: h });
      if (this.id === 'mouth-target') return rect(width * 0.48 - 26, 180, 52, 36);
      if (this.id === 'friend-glass') return rect(width / 2 - 48, 78, 77, 129);
      if (this.id === 'player-glass') {
        const mug = nodes.get('mug-player');
        const transform = mug.style.transform || '';
        const [, x = 0, y = 0] = transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/) || [];
        const scale = Number((transform.match(/scale\(([-\d.]+)\)/) || [])[1] || 1);
        const theta = Number((transform.match(/rotate\(([-\d.]+)deg\)/) || [])[1] || 0) * Math.PI / 180;
        const points = [[0, 0], [90, 0], [0, 150], [90, 150]].map(([px, py]) => ({
          x: mug.offsetLeft + Number(x) + 56 + scale * ((px - 56) * Math.cos(theta) - (py - 127.5) * Math.sin(theta)),
          y: mug.offsetTop + Number(y) + 127.5 + scale * ((px - 56) * Math.sin(theta) + (py - 127.5) * Math.cos(theta)),
        }));
        const xs = points.map(p => p.x), ys = points.map(p => p.y);
        return rect(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      }
      return rect(this.offsetLeft, this.offsetTop, this.offsetWidth, this.offsetHeight);
    }
  }

  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  for (const match of html.matchAll(/id="([^"]+)"/g)) nodes.set(match[1], new Element(match[1]));
  nodes.set('opener-head', new Element('opener-head'));
  const pills = [1, 2, 3, 4].map(step => { const el = new Element(); el.dataset.step = String(step); return el; });
  const on = (type, fn) => listeners.set(type, [...(listeners.get(type) || []), fn]);
  document = {
    documentElement: new Element('root'), activeElement: null, hidden: false,
    getElementById: id => nodes.get(id), createElement: () => new Element(),
    querySelectorAll: selector => selector === '.step-pill' ? pills : nodes.get('beer-menu-grid').children,
    addEventListener: on,
  };
  const scope = {
    document, window: { devicePixelRatio: 1, addEventListener: on },
    requestAnimationFrame: fn => { const id = nextId++; frames.set(id, fn); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    setTimeout: (fn, ms) => { const id = nextId++; timers.set(id, { fn, time: now + ms }); return id; },
    clearTimeout: id => timers.delete(id),
  };
  const source = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  // Export closure members only in this isolated test copy.
  vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, 'globalThis.bar = { state, openBottle, enterCheersStep, triggerCheers, resetBar, updateMugDrag, renderLiquidLevel, pendingBeerMl, polygonArea, getLiquidGeometry, getRimCapacityMl, getRequiredDrinkAngle }; })();'), scope);
  scope.bar.state.soundOn = false;
  function frame(time) {
    now = time;
    for (const [id, timer] of [...timers]) if (timer.time <= now) { timers.delete(id); timer.fn(); }
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(fn => fn(now));
  }
  const fire = (target, type, options = {}) => {
    const event = { button: 0, isPrimary: true, pointerId: 1, clientX: 0, clientY: 0, preventDefault() {}, stopPropagation() {}, ...options };
    const handlers = target === 'window' || target === 'document' ? listeners.get(type) : nodes.get(target).handlers.get(type);
    (handlers || []).forEach(fn => fn(event));
  };
  return {
    ...scope.bar, nodes, frames, captures, document,
    fire, click: id => { assert.equal(nodes.get(id).disabled, false); fire(id, 'click'); },
    advance(ms, hz = 60) {
      frame(now);
      const start = now;
      const count = Math.ceil(ms / 1000 * hz);
      for (let i = 1; i <= count; i++) frame(start + Math.min(ms, i * 1000 / hz));
    },
  };
}

const volume = app => app.state.pourLevel * 3.5;
const conserved = app => app.state.bottleRemainingMl + volume(app) + app.state.spillMl + app.pendingBeerMl();

test('30/60/120/144 Hz produce the same amount after one second', () => {
  const amounts = [30, 60, 120, 144].map(hz => {
    const app = createBar();
    app.click('btn-assist');
    app.click('btn-assist');
    app.advance(1000, hz);
    assert.ok(Math.abs(conserved(app) - 500) < 1e-7);
    return app.state.bottleRemainingMl;
  });
  assert.ok(Math.max(...amounts) - Math.min(...amounts) < 1e-7);
});

test('assisted pouring stops at half a mug, then a full mug, on mobile and desktop', () => {
  for (const width of [272, 329, 708]) {
    const app = createBar(width, width < 680 ? 380 : 410);
    app.click('btn-assist');
    app.click('btn-assist');
    app.advance(5000);
    assert.ok(Math.abs(volume(app) - 175) < 1e-7);
    assert.equal(app.state.spillMl, 0);
    assert.equal(app.nodes.get('btn-to-cheers').disabled, false);
    app.click('btn-assist');
    app.advance(5000);
    assert.equal(app.state.pourLevel, 100);
    assert.equal(app.nodes.get('btn-assist').disabled, true);
    assert.ok(Math.abs(conserved(app) - 500) < 1e-7);
  }
});

test('a partial last drop is conserved and a small cup can continue', () => {
  const app = createBar();
  app.openBottle();
  app.state.bottleRemainingMl = 0.5;
  app.click('btn-assist');
  app.advance(2000);
  assert.equal(app.state.bottleRemainingMl, 0);
  assert.ok(Math.abs(volume(app) - 0.5) < 1e-7);
  app.click('btn-to-cheers');
  assert.equal(app.state.step, 3);
});

test('missed pouring is counted as spill and cannot advance with an empty mug', () => {
  const app = createBar();
  app.openBottle();
  app.fire('bottle-wrap', 'pointerdown', { clientX: 220, clientY: 280 });
  app.fire('pov-stage', 'pointermove', { clientX: 30, clientY: 160 });
  app.advance(1000);
  app.fire('window', 'pointerup');
  const remaining = app.state.bottleRemainingMl;
  app.advance(4000);
  assert.equal(app.state.bottleRemainingMl, remaining);
  assert.equal(app.state.pourLevel, 0);
  assert.ok(app.state.spillMl > 0);
  assert.ok(Math.abs(conserved(app) - 500) < 1e-7);
  app.enterCheersStep();
  assert.equal(app.state.step, 2);
});

test('continuing waits for the stream to settle, even for a small cup', () => {
  const app = createBar();
  app.openBottle();
  app.state.pourLevel = 1;
  app.state.particles.push({ ml: 1.4 });
  app.renderLiquidLevel();
  assert.equal(app.nodes.get('btn-to-cheers').hidden, false);
  assert.equal(app.nodes.get('btn-to-cheers').disabled, true);
  app.enterCheersStep();
  assert.equal(app.state.step, 2);
  app.state.particles = [];
  app.enterCheersStep();
  assert.equal(app.state.step, 3);
});

test('manual collision keeps the active drag after clinking; cancellation releases it', () => {
  const app = createBar();
  app.openBottle();
  app.state.pourLevel = 50;
  app.enterCheersStep();
  app.fire('mug-player', 'pointerdown', { pointerId: 9, clientX: 520, clientY: 300 });
  app.fire('pov-stage', 'pointermove', { pointerId: 9, clientX: 350, clientY: 180 });
  assert.equal(app.state.step, 4);
  assert.equal(app.state.draggingMug, true);
  assert.equal(app.state.activePointerId, 9);
  assert.equal(app.captures.has(9), true);
  app.fire('window', 'pointercancel', { pointerId: 9 });
  assert.equal(app.state.draggingMug, false);
  assert.equal(app.state.activePointerId, null);
  assert.equal(app.captures.size, 0);
});

test('reset during the clink transition cancels the delayed character and physics', () => {
  const app = createBar();
  app.openBottle();
  app.state.pourLevel = 50;
  app.enterCheersStep();
  app.triggerCheers();
  app.resetBar();
  app.advance(2000);
  assert.equal(app.state.step, 1);
  assert.equal(app.nodes.get('cartoon-drinker').classList.contains('is-visible'), false);
  assert.equal(app.state.drinkReady, false);
  assert.equal(app.state.rafId, null);
  assert.equal(app.frames.size, 0);
  assert.equal(app.nodes.get('beer-menu').hidden, false);
  assert.equal(app.nodes.get('pour-readout').hidden, true);
});

test('a held cup already at the mouth starts drinking when the character appears', () => {
  const app = createBar();
  app.openBottle();
  app.state.pourLevel = 50;
  app.enterCheersStep();
  app.fire('mug-player', 'pointerdown', { pointerId: 9, clientX: 520, clientY: 300 });
  app.fire('pov-stage', 'pointermove', { pointerId: 9, clientX: 350, clientY: 180 });
  app.fire('pov-stage', 'pointermove', { pointerId: 9, clientX: 348, clientY: 270 });
  assert.equal(app.state.step, 4);
  assert.equal(app.state.isDrinking, false);
  app.advance(400);
  assert.equal(app.state.isDrinking, true);
  assert.equal(app.state.draggingMug, true);
  app.fire('window', 'pointerup', { pointerId: 9 });
  const paused = volume(app);
  app.advance(1000);
  assert.equal(volume(app), paused);
});

test('keyboard actions complete the flow, pause preserves volume, and count increments once', () => {
  const app = createBar();
  app.fire('bottle-wrap', 'keydown', { key: 'Enter' });
  app.fire('bottle-wrap', 'keydown', { key: 'Enter' });
  app.advance(5000);
  app.click('btn-to-cheers');
  app.fire('mug-player', 'keydown', { key: 'Enter' });
  app.advance(400);
  app.fire('mug-player', 'keydown', { key: 'Enter' });
  app.advance(500);
  app.fire('mug-player', 'keydown', { key: 'Enter' });
  const paused = volume(app);
  app.advance(1000);
  assert.equal(volume(app), paused);
  app.fire('mug-player', 'keydown', { key: 'Enter' });
  app.advance(10000);
  assert.equal(app.state.step, 5);
  assert.equal(app.state.drinksCount, 1);
  app.advance(2000);
  assert.equal(app.state.drinksCount, 1);
  app.resetBar();
  assert.equal(app.state.drinksCount, 1);
});

test('hiding the page stops assisted pouring and prevents drinking in the background', () => {
  const app = createBar();
  app.openBottle();
  app.click('btn-assist');
  app.advance(500);
  app.document.hidden = true;
  app.fire('document', 'visibilitychange');
  const remaining = app.state.bottleRemainingMl;
  app.advance(2000);
  assert.equal(app.state.bottleRemainingMl, remaining);
  app.enterCheersStep();
  app.triggerCheers();
  app.advance(400);
  app.click('btn-assist');
  app.advance(200);
  app.fire('document', 'visibilitychange');
  const paused = volume(app);
  app.advance(1000);
  assert.equal(volume(app), paused);
});

test('liquid area matches volume and its surface remains horizontal at every cup angle', () => {
  const app = createBar();
  const width = 84, height = 145;
  for (const angle of [-89, -65, -30, 0, 12]) {
    for (const fraction of [0, 0.01, 0.2, 0.42, 0.84]) {
      const geometry = app.getLiquidGeometry(width, height, fraction, angle);
      assert.ok(Math.abs(app.polygonArea(geometry.polygon) - width * height * fraction) < 0.001);
      assert.ok(app.polygonArea(geometry.foam) <= app.polygonArea(geometry.polygon) + 1e-7);
      const surface = geometry.polygon.filter(p => Math.abs(geometry.nx * p.x + geometry.ny * p.y - geometry.plane) < 1e-5);
      assert.ok(surface.length >= 2);
      const worldY = p => Math.sin(angle * Math.PI / 180) * p.x + Math.cos(angle * Math.PI / 180) * p.y;
      assert.ok(Math.abs(worldY(surface[0]) - worldY(surface[1])) < 1e-5);
    }
  }
});

test('less beer requires a larger drinking angle, with the liquid just reaching the lip', () => {
  const app = createBar();
  const angles = [100, 75, 50, 10, 1].map(level => {
    const angle = app.getRequiredDrinkAngle(level, 84, 145);
    assert.ok(Math.abs(app.getRimCapacityMl(angle, 84, 145) - level * 3.5) < 1e-7);
    return angle;
  });
  for (let i = 1; i < angles.length; i++) assert.ok(angles[i] > angles[i - 1]);
});

test('the cup tilts before beer flows, tilts farther as it empties, and returns upright on pause', () => {
  const app = createBar();
  app.openBottle();
  app.state.pourLevel = 50;
  app.enterCheersStep();
  app.click('btn-assist');
  app.advance(400);
  app.click('btn-assist');
  app.advance(100);
  assert.ok(Math.abs(app.state.mugAngleDeg) > 8);
  assert.equal(volume(app), 175);
  assert.equal(app.state.sipFlowMl, 0);
  app.advance(1200);
  const earlierAngle = Math.abs(app.state.mugAngleDeg);
  const earlierVolume = volume(app);
  app.advance(1000);
  assert.ok(volume(app) < earlierVolume);
  assert.ok(Math.abs(app.state.mugAngleDeg) > earlierAngle);
  app.click('btn-assist');
  const paused = volume(app);
  app.advance(1600);
  assert.equal(volume(app), paused);
  assert.equal(app.state.mugAngleDeg, 0);
  assert.equal(app.state.sipFlowMl, 0);
});
