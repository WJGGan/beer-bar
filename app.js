(() => {
  const BOTTLE_CAPACITY_ML = 500;
  const MUG_CAPACITY_ML = 350;
  const PHYSICS_STEP = 1 / 120;
  const GRAVITY = 1500;

  const BEERS = [
    {
      id: "goose-ipa",
      name: "鹅岛 IPA",
      brand: "GOOSE",
      style: "美式 IPA",
      abv: "5.9%",
      note: "明亮西柚与松针酒花香，苦甜平衡，适合配着思考慢慢喝。",
      swatch: "#d97706",
      bottle: ["#3b1f0b", "#713d17", "#261206"],
      cap: ["#16a34a", "#14532d"],
      labelBg: "linear-gradient(180deg, #ecfdf5, #d1fae5)",
      labelInk: "#064e3b",
      labelAccent: "#047857",
      liquid: ["#fbbf24", "#f59e0b", "#b45309"],
      foam: ["#fffdf7", "#fef3c7"],
      streamColor: "#f59e0b",
      drinkSpeed: 3.8,
      sipNote: "酒花香在嘴里散开，真解乏！",
    },
    {
      id: "guinness",
      name: "健力士黑啤",
      brand: "GUINNESS",
      style: "爱尔兰世涛",
      abv: "4.2%",
      note: "烘烤麦芽、黑咖啡与可可香气，泡沫像奶油一样绵密顺滑。",
      swatch: "#1c110a",
      bottle: ["#1c1917", "#312e2b", "#0c0a09"],
      cap: ["#eab308", "#854d0e"],
      labelBg: "linear-gradient(180deg, #fafaf9, #e7e5e4)",
      labelInk: "#1c1917",
      labelAccent: "#a16207",
      liquid: ["#291a12", "#140c08", "#070403"],
      foam: ["#f5ebd6", "#e6d5b8"],
      streamColor: "#2e1c13",
      drinkSpeed: 3.1,
      sipNote: "黑啤奶油泡沫太绵密了～",
    },
    {
      id: "hoegaarden",
      name: "福佳白啤",
      brand: "HOEGAARDEN",
      style: "比利时小麦",
      abv: "4.9%",
      note: "带着淡淡芫荽籽和橙皮清香，云雾感浅金酒体，清爽无负担。",
      swatch: "#fde047",
      bottle: ["#45260d", "#7c471b", "#2d1707"],
      cap: ["#60a5fa", "#1e40af"],
      labelBg: "linear-gradient(180deg, #eff6ff, #dbeafe)",
      labelInk: "#1e3a8a",
      labelAccent: "#b45309",
      liquid: ["#fef08a", "#fbbf24", "#d97706"],
      foam: ["#ffffff", "#fef9c3"],
      streamColor: "#fbbf24",
      drinkSpeed: 4.3,
      sipNote: "橙皮和小麦香，好清爽！",
    },
    {
      id: "chimay-blue",
      name: "智美蓝帽",
      brand: "CHIMAY",
      style: "修道院深色艾尔",
      abv: "9.0%",
      note: "焦糖、无花果干与深色果脯风味，酒精度高，越喝越暖。",
      swatch: "#7c2d12",
      bottle: ["#29150a", "#4a2511", "#180b04"],
      cap: ["#2563eb", "#1e3a8a"],
      labelBg: "linear-gradient(180deg, #1e3a8a, #172554)",
      labelInk: "#fef3c7",
      labelAccent: "#93c5fd",
      liquid: ["#9a3412", "#7c2d12", "#431407"],
      foam: ["#f3e8d2", "#e2ccb0"],
      streamColor: "#9a3412",
      drinkSpeed: 2.5,
      sipNote: "9.0% 修道院有点上头，慢慢品～",
    },
    {
      id: "1664-blanc",
      name: "1664 白啤",
      brand: "1664 BLANC",
      style: "法式小麦",
      abv: "5.0%",
      note: "标志性钴蓝瓶身，带着柑橘与白桃果香，微醺刚刚好。",
      swatch: "#2563eb",
      bottle: ["#1d4ed8", "#3b82f6", "#1e3a8a"],
      cap: ["#ef4444", "#991b1b"],
      labelBg: "linear-gradient(180deg, #ffffff, #eff6ff)",
      labelInk: "#1e3a8a",
      labelAccent: "#dc2626",
      liquid: ["#fef9c3", "#fde047", "#eab308"],
      foam: ["#ffffff", "#fefce8"],
      streamColor: "#fde047",
      drinkSpeed: 4.1,
      sipNote: "淡淡桃子果香，微醺刚好！",
    },
  ];

  const state = {
    selectedBeer: BEERS[0],
    step: 1, // 1: select & open, 2: pour, 3: cheers, 4: drink, 5: finished
    holdingOpener: false,
    bottleRemainingMl: BOTTLE_CAPACITY_ML,
    pourLevel: 0, // 0..100% of 350ml mug
    spillMl: 0,
    foamExtra: 0,
    drinksCount: 0,
    soundOn: true,
    audioCtx: null,
    draggingBottle: false,
    draggingMug: false,
    bottleOffset: { x: 0, y: 0 },
    bottleTiltDeg: 0,
    mugOffset: { x: 0, y: 0 },
    mugAngleDeg: 0,
    lastMugPointer: null,
    mugDockedAtMouth: false,
    isPouring: false,
    isDrinking: false,
    gulpElapsed: 0,
    sipFlowMl: 0,
    activePointerId: null,
    pourDirection: 1,
    assistedPour: false,
    autoTargetMl: 0,
    pourBufferMl: 0,
    drinkReady: false,
    transitionTimer: null,
    lastTime: null,
    accumulator: 0,
    particles: [],
    puddles: [],
    rafId: null,
    dpr: window.devicePixelRatio || 1,
  };

  const toasts = [
    "这一杯喝完了，敬忙碌的一天 🍻",
    "小伙伴很满意，下班快乐 ✨",
    "给今天留一点放松的时间。",
    "谢谢招待，休息一会儿吧！",
  ];

  const rootStyle = document.documentElement.style;
  const stage = document.getElementById("pov-stage");
  const beerMenu = document.getElementById("beer-menu");
  const beerMenuGrid = document.getElementById("beer-menu-grid");
  const openerTool = document.getElementById("opener-tool");
  const bottleWrap = document.getElementById("bottle-wrap");
  const bottleCap = document.getElementById("bottle-cap");
  const bottleMist = document.getElementById("bottle-mist");
  const capTarget = document.getElementById("cap-target");
  const pourCanvas = document.getElementById("pour-canvas");
  const ctx2d = pourCanvas.getContext("2d");
  const mugPlayer = document.getElementById("mug-player");
  const mugRimGuide = document.getElementById("mug-rim-guide");
  const playerGlass = document.getElementById("player-glass");
  const friendMug = document.getElementById("friend-mug");
  const friendGlass = document.getElementById("friend-glass");
  const cartoonDrinker = document.getElementById("cartoon-drinker");
  const drinkerBubble = document.getElementById("drinker-bubble");
  const mouthTarget = document.getElementById("mouth-target");
  const beerLiquid = document.getElementById("beer-liquid");
  const beerBubbles = document.getElementById("beer-bubbles");
  const cheersBurst = document.getElementById("cheers-burst");

  const labelBrand = document.getElementById("label-brand");
  const labelStyle = document.getElementById("label-style");
  const labelAbv = document.getElementById("label-abv");

  const statusText = document.getElementById("status-text");
  const bottleReadout = document.getElementById("bottle-readout");
  const bottlePercent = document.getElementById("bottle-percent");
  const pourReadout = document.getElementById("pour-readout");
  const spillReadout = document.getElementById("spill-readout");
  const spillCountEl = document.getElementById("spill-count");
  const readoutLabel = document.getElementById("readout-label");
  const pourPercent = document.getElementById("pour-percent");
  const cheersCountEl = document.getElementById("cheers-count");
  const btnToCheers = document.getElementById("btn-to-cheers");
  const btnReset = document.getElementById("btn-reset");
  const btnAssist = document.getElementById("btn-assist");
  const interactionHint = document.getElementById("interaction-hint");
  const soundToggle = document.getElementById("sound-toggle");
  const stepPills = document.querySelectorAll(".step-pill");

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    state.dpr = window.devicePixelRatio || 1;
    pourCanvas.width = Math.round(rect.width * state.dpr);
    pourCanvas.height = Math.round(rect.height * state.dpr);
    ctx2d.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function applyBeerTheme(beer, animateSwap = true) {
    state.selectedBeer = beer;
    rootStyle.setProperty("--bottle-light", beer.bottle[0]);
    rootStyle.setProperty("--bottle-mid", beer.bottle[1]);
    rootStyle.setProperty("--bottle-dark", beer.bottle[2]);
    rootStyle.setProperty("--cap-top", beer.cap[0]);
    rootStyle.setProperty("--cap-bottom", beer.cap[1]);
    rootStyle.setProperty("--label-bg", beer.labelBg);
    rootStyle.setProperty("--label-ink", beer.labelInk);
    rootStyle.setProperty("--label-accent", beer.labelAccent);
    rootStyle.setProperty("--beer-top", beer.liquid[0]);
    rootStyle.setProperty("--beer-mid", beer.liquid[1]);
    rootStyle.setProperty("--beer-bottom", beer.liquid[2]);
    rootStyle.setProperty("--foam-top", beer.foam[0]);
    rootStyle.setProperty("--foam-bottom", beer.foam[1]);

    labelBrand.textContent = beer.brand;
    labelStyle.textContent = beer.style;
    labelAbv.textContent = `${beer.abv} ABV`;
    statusText.textContent = state.holdingOpener
      ? `已选【${beer.name} · ${beer.abv}】，把开瓶器移到瓶盖上点击。`
      : `已选【${beer.name} · ${beer.abv}】。${beer.note}`;

    if (animateSwap) {
      bottleWrap.classList.remove("is-swapping");
      void bottleWrap.offsetWidth;
      bottleWrap.classList.add("is-swapping");
    }

    document.querySelectorAll(".beer-card").forEach((card) => {
      card.classList.toggle("is-selected", card.dataset.beerId === beer.id);
      card.setAttribute("aria-pressed", String(card.dataset.beerId === beer.id));
    });
  }

  function renderBeerMenu() {
    beerMenuGrid.innerHTML = "";
    BEERS.forEach((beer) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "beer-card";
      btn.dataset.beerId = beer.id;
      btn.innerHTML = `
        <div class="beer-card-top">
          <span class="beer-swatch" style="background:${beer.swatch}"></span>
          <span class="beer-abv">${beer.abv}</span>
        </div>
        <span class="beer-name">${beer.name}</span>
        <span class="beer-style">${beer.style}</span>
      `;
      btn.addEventListener("pointerdown", (e) => e.stopPropagation());
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.step === 1) applyBeerTheme(beer, true);
      });
      beerMenuGrid.appendChild(btn);
    });
  }

  function ensureAudio() {
    if (!state.soundOn) return null;
    if (!state.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) state.audioCtx = new Ctx();
    }
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }
    return state.audioCtx;
  }

  function playPopSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.08);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  function playClinkSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1380, 2080].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(idx === 0 ? 0.18 : 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    });
  }

  function playGulpSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function updateStepUI(activeStep) {
    stepPills.forEach((pill) => {
      const stepNum = Number(pill.dataset.step);
      pill.classList.remove("is-active", "is-done");
      if (stepNum < activeStep) pill.classList.add("is-done");
      else if (stepNum === activeStep) pill.classList.add("is-active");
      if (stepNum === activeStep) pill.setAttribute("aria-current", "step");
      else pill.removeAttribute("aria-current");
    });
    const hints = ["", "点击开瓶器，再点击瓶盖；也可以使用下方按钮。",
      "向上拖瓶开始倒酒，左右调整落点；松手即停。",
      "把酒杯拖向对面的杯子，轻碰一下。",
      "把杯口递到小伙伴嘴边，松手暂停，也可用按钮继续。",
      "这一杯完成了，休息一下，或重新挑选。"];
    interactionHint.textContent = hints[activeStep];
    bottleWrap.tabIndex = activeStep <= 2 ? 0 : -1;
    bottleWrap.setAttribute("aria-disabled", String(activeStep > 2));
    bottleWrap.setAttribute("aria-label", activeStep === 1 ? "啤酒瓶，按回车开瓶" : "啤酒瓶，可拖动倒酒，或使用自动倒酒按钮");
    openerTool.tabIndex = activeStep === 1 ? 0 : -1;
    openerTool.setAttribute("aria-hidden", String(activeStep !== 1));
    mugPlayer.tabIndex = activeStep === 3 || activeStep === 4 ? 0 : -1;
    mugPlayer.setAttribute("aria-disabled", String(activeStep !== 3 && activeStep !== 4));
    mugPlayer.setAttribute("aria-label", activeStep === 3 ? "酒杯，按回车碰杯" : "酒杯，按回车递到嘴边或暂停");
    btnAssist.hidden = activeStep === 5;
    btnReset.textContent = activeStep === 5 ? "再选一瓶" : "重新开始";
    updateActionButtons();
  }

  function pendingBeerMl() {
    return state.particles.reduce((sum, p) => sum + (p.ml || 0), 0);
  }

  function updateActionButtons() {
    const busy = state.isPouring || state.draggingBottle || pendingBeerMl() > 0;
    btnToCheers.hidden = state.step !== 2 || state.pourLevel <= 0;
    btnToCheers.disabled = busy;
    btnAssist.disabled = false;
    btnAssist.classList.toggle("is-primary", state.step !== 2);
    btnAssist.classList.toggle("is-ghost", state.step === 2);
    if (state.step === 1) btnAssist.textContent = "开瓶";
    if (state.step === 2) {
      btnAssist.textContent = state.assistedPour ? "停止倒酒" : "自动倒半杯";
      btnAssist.disabled = !state.assistedPour && (state.bottleRemainingMl <= 0 || state.pourLevel >= 100 || busy);
    }
    if (state.step === 3) btnAssist.textContent = "🍻 轻碰一下";
    if (state.step === 4) {
      btnAssist.textContent = state.isDrinking ? "暂停品尝" : "递到嘴边，慢慢喝";
      btnAssist.disabled = !state.drinkReady;
    }
  }

  function spawnBubble() {
    const dot = document.createElement("span");
    dot.className = "bubble-dot";
    dot.style.left = `${8 + Math.random() * 68}%`;
    const size = 3 + Math.random() * 4;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    beerBubbles.appendChild(dot);
    setTimeout(() => dot.remove(), 1500);
  }

  function rectsOverlap(a, b, pad = 0) {
    return !(
      a.right + pad < b.left ||
      a.left - pad > b.right ||
      a.bottom + pad < b.top ||
      a.top - pad > b.bottom
    );
  }

  function polygonArea(points) {
    return Math.abs(points.reduce((sum, p, i) => {
      const next = points[(i + 1) % points.length];
      return sum + p.x * next.y - next.x * p.y;
    }, 0)) / 2;
  }

  function clipLiquidPolygon(points, nx, ny, cut, keepBelow = true) {
    const result = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      const da = nx * a.x + ny * a.y - cut;
      const db = nx * b.x + ny * b.y - cut;
      const insideA = keepBelow ? da >= 0 : da <= 0;
      const insideB = keepBelow ? db >= 0 : db <= 0;
      if (insideA) result.push(a);
      if (insideA !== insideB) {
        const t = da / (da - db);
        result.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    return result;
  }

  // A rectangular glass cross-section, clipped by a level surface in world space.
  // Solve its area rather than rotating a smaller, rectangular block of beer.
  function getLiquidGeometry(width, height, fraction, angleDeg, foamThickness = 8) {
    const theta = angleDeg * Math.PI / 180;
    const nx = Math.sin(theta), ny = Math.cos(theta);
    const box = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
    const targetArea = width * height * clamp(fraction, 0, 1);
    const heights = box.map(p => nx * p.x + ny * p.y);
    let low = Math.min(...heights), high = Math.max(...heights);
    for (let i = 0; i < 26; i++) {
      const middle = (low + high) / 2;
      if (polygonArea(clipLiquidPolygon(box, nx, ny, middle)) > targetArea) low = middle;
      else high = middle;
    }
    const plane = (low + high) / 2;
    const polygon = clipLiquidPolygon(box, nx, ny, plane);
    return { polygon, foam: clipLiquidPolygon(polygon, nx, ny, plane + foamThickness, false), plane, nx, ny };
  }

  function getCupSize() {
    return { width: playerGlass.clientWidth, height: playerGlass.clientHeight };
  }

  function getRequiredDrinkAngle(level, width, height) {
    const fraction = clamp(level / 100 * 0.84, 0.000001, 0.84);
    const tangent = fraction >= 0.5 ? 2 * height * (1 - fraction) / width : height / (2 * width * fraction);
    return Math.atan(tangent) * 180 / Math.PI;
  }

  function getRimCapacityMl(angleDeg, width, height) {
    const tangent = Math.tan(Math.min(89.99, Math.abs(angleDeg)) * Math.PI / 180);
    const fraction = tangent <= height / width ? 1 - width * tangent / (2 * height) : height / (2 * width * tangent);
    return fraction / 0.84 * MUG_CAPACITY_ML;
  }

  function renderLiquidLevel() {
    const { width, height } = getCupSize();
    const geometry = getLiquidGeometry(width, height, state.pourLevel / 100 * 0.84, state.mugAngleDeg, clamp(7 + state.foamExtra * 0.3, 7, 13));
    const toClipPath = points => points.length >= 3 ? "polygon(" + points.map(p => p.x.toFixed(3) + "px " + p.y.toFixed(3) + "px").join(", ") + ")" : "polygon(0 0, 0 0, 0 0)";
    beerLiquid.style.height = "100%";
    beerLiquid.style.clipPath = toClipPath(geometry.polygon);
    const theta = state.mugAngleDeg * Math.PI / 180;
    beerLiquid.style.setProperty("--liquid-gradient-angle", (180 - state.mugAngleDeg) + "deg");
    beerLiquid.style.setProperty("--bubble-x", -Math.sin(theta) * 115 + "px");
    beerLiquid.style.setProperty("--bubble-y", -Math.cos(theta) * 115 + "px");
    document.getElementById("beer-foam").style.clipPath = toClipPath(geometry.foam);
    beerLiquid.classList.toggle("has-beer", state.pourLevel > 0);
    const ml = Math.round((state.pourLevel / 100) * MUG_CAPACITY_ML);
    pourPercent.textContent = `${ml} ml / ${MUG_CAPACITY_ML} ml`;
    bottlePercent.textContent = `${Math.max(0, Math.round(state.bottleRemainingMl))} ml`;
    const foamPx = clamp(14 + state.foamExtra, 14, 34);
    rootStyle.setProperty("--foam-height", `${foamPx}px`);
    spillCountEl.textContent = `${Math.round(state.spillMl)} ml`;
    updateActionButtons();
  }

  function setStatus(message) {
    if (statusText.textContent !== message) statusText.textContent = message;
  }

  function pickUpOpener(clientX, clientY) {
    if (state.step !== 1 || state.holdingOpener) return;
    state.holdingOpener = true;
    openerTool.classList.add("is-held");
    stage.classList.add("mode-opener");
    if (clientX !== undefined) moveOpener(clientX, clientY);
    setStatus("已拿起开瓶器，对准瓶盖点击。按 Esc 可以放下。");
  }

  function putDownOpener() {
    state.holdingOpener = false;
    stage.classList.remove("mode-opener");
    openerTool.classList.remove("is-held", "is-locked", "is-prying");
    openerTool.style.left = "";
    openerTool.style.top = "";
    capTarget.classList.remove("is-locked");
  }

  function moveOpener(clientX, clientY) {
    if (!state.holdingOpener) return false;
    const rect = stage.getBoundingClientRect();
    openerTool.style.left = clamp(clientX - rect.left, 20, rect.width - 20) + "px";
    openerTool.style.top = clamp(clientY - rect.top, 20, rect.height - 20) + "px";
    const locked = rectsOverlap(openerTool.querySelector(".opener-head").getBoundingClientRect(), capTarget.getBoundingClientRect(), 14);
    capTarget.classList.toggle("is-locked", locked);
    openerTool.classList.toggle("is-locked", locked);
    return locked;
  }

  function tryPopWithOpener(clientX, clientY) {
    if (state.step !== 1) return;
    if (!state.holdingOpener) {
      setStatus("先拿起左下角的开瓶器，或点击下方「开瓶」。");
      return;
    }
    if (moveOpener(clientX, clientY)) openBottle();
    else setStatus("把开瓶器头部移到瓶盖虚线环，再点击。");
  }

  function openBottle() {
    if (state.step !== 1) return;
    putDownOpener();
    state.step = 2;
    playPopSound();
    beerMenu.hidden = true;
    openerTool.classList.add("is-hidden");
    bottleCap.classList.add("is-popped");
    bottleMist.classList.add("is-active");
    bottleWrap.classList.remove("is-swapping");
    mugRimGuide.classList.add("is-visible");
    bottleWrap.style.cursor = "grab";
    readoutLabel.textContent = "酒杯容量";
    bottleReadout.hidden = pourReadout.hidden = spillReadout.hidden = false;
    updateStepUI(2);
    renderLiquidLevel();
    resizeCanvas();
    setStatus("开瓶成功！向上拖瓶并左右瞄准，松手停倒；也可以自动倒半杯。");
    if (document.activeElement === openerTool || document.activeElement === bottleWrap || beerMenu.contains(document.activeElement)) btnAssist.focus({ preventScroll: true });
  }

  function setBottleTransform(dx, dy, tiltDeg = 0) {
    bottleWrap.style.transform = "translate(" + dx + "px, " + dy + "px) rotate(" + tiltDeg + "deg)";
  }

  function getExactBottleSpout() {
    const rad = state.bottleTiltDeg * Math.PI / 180;
    const mouthY = -bottleWrap.offsetHeight * 0.45 + 6;
    return {
      x: bottleWrap.offsetLeft + bottleWrap.offsetWidth * 0.5 + state.bottleOffset.x - mouthY * Math.sin(rad),
      y: bottleWrap.offsetTop + bottleWrap.offsetHeight * 0.45 + state.bottleOffset.y + mouthY * Math.cos(rad),
    };
  }

  function getMugBounds() {
    const stageRect = stage.getBoundingClientRect();
    const rect = playerGlass.getBoundingClientRect();
    return {
      left: rect.left - stageRect.left + 8,
      right: rect.right - stageRect.left - 8,
      top: rect.top - stageRect.top + 8,
      tableY: stage.clientHeight - 46,
    };
  }

  function updateBottleDrag(clientX, clientY) {
    const width = stage.clientWidth;
    const dx = clamp(clientX - state.bottleDragStart.x, 12 - bottleWrap.offsetLeft, width - bottleWrap.offsetLeft - bottleWrap.offsetWidth - 12);
    const dy = clamp(clientY - state.bottleDragStart.y, -125, 0);
    const mag = clamp((-dy - 15) * 0.58, 0, 64);
    state.bottleOffset = { x: dx, y: dy };
    // Keep the direction fixed for this gesture; crossing the cup cannot flip the bottle.
    state.bottleTiltDeg = state.pourDirection * mag;
    state.isPouring = mag >= 24 && state.pourLevel < 100;
    setBottleTransform(dx, dy, state.bottleTiltDeg);
    startPhysicsLoop();
  }

  function getPourVector(bounds) {
    const spout = getExactBottleSpout();
    const speed = clamp((Math.abs(state.bottleTiltDeg) - 14) / 50, 0, 1);
    let vx = state.pourDirection * (66 + speed * 96);
    const vy = 15 + speed * 36;
    const height = bounds.top - spout.y;
    const time = height >= 0 ? (Math.sqrt(vy * vy + 2 * GRAVITY * height) - vy) / GRAVITY : 0;
    let landingX = spout.x + vx * time;
    // A small tolerance helps fingers align the stream without hiding a clear miss.
    if (time > 0 && landingX >= bounds.left - 12 && landingX <= bounds.right + 12) {
      landingX = clamp(landingX, bounds.left + 6, bounds.right - 6);
      vx = (landingX - spout.x) / time;
    }
    return { spout, vx, vy, speed, time, landingX, onTarget: time > 0 && landingX >= bounds.left && landingX <= bounds.right };
  }

  function restBottle() {
    state.isPouring = false;
    state.pourBufferMl = 0;
    state.bottleTiltDeg = 0;
    state.bottleOffset.y = 0;
    setBottleTransform(state.bottleOffset.x, 0, 0);
  }

  function stopAssistedPour() {
    state.assistedPour = false;
    restBottle();
    updateActionButtons();
  }

  function startAssistedPour() {
    if (state.step !== 2 || state.draggingBottle || pendingBeerMl() > 0 || state.pourLevel >= 100 || state.bottleRemainingMl <= 0) return;
    state.assistedPour = true;
    state.autoTargetMl = Math.min(MUG_CAPACITY_ML, state.pourLevel * MUG_CAPACITY_ML / 100 + MUG_CAPACITY_ML / 2);
    state.pourDirection = 1;
    state.bottleTiltDeg = 46;
    state.bottleOffset = { x: 0, y: -100 };
    const bounds = getMugBounds();
    const vector = getPourVector(bounds);
    state.bottleOffset.x = (bounds.left + bounds.right) / 2 - (vector.spout.x + (66 + vector.speed * 96) * vector.time);
    setBottleTransform(state.bottleOffset.x, state.bottleOffset.y, state.bottleTiltDeg);
    state.isPouring = true;
    updateActionButtons();
    startPhysicsLoop();
  }

  function refreshPourStatus(bounds) {
    if (state.step !== 2) return;
    const amount = Math.round(state.pourLevel * MUG_CAPACITY_ML / 100);
    if (state.pourLevel >= 100 - 1e-7) setStatus("满杯了，已自动停倒。点击「就喝这杯，去碰杯」继续。");
    else if (state.assistedPour) setStatus("正在稳稳倒酒，到半杯自动停止。也可以点击「停止倒酒」。");
    else if (state.draggingBottle) {
      const vector = getPourVector(bounds);
      if (Math.abs(state.bottleTiltDeg) < 24) setStatus("继续向上抬瓶开始倒酒；虚线预览落点，松手即停。");
      else if (vector.onTarget) setStatus("已对准杯口，稳稳倒酒中。松手即可停倒，小杯也能继续。");
      else setStatus(vector.landingX < bounds.left ? "落点偏左，把瓶子向右移一点。松手即停。" : "落点偏右，把瓶子向左移一点。松手即停。");
    } else if (pendingBeerMl() > 0) setStatus("已停倒，等酒流落稳就能继续。");
    else if (state.bottleRemainingMl <= 0) setStatus(amount > 0 ? "瓶子倒空了，杯中还有 " + amount + " ml，可以继续碰杯。" : "这次没接到酒。点击「重新开始」再试一次。");
    else if (amount > 0) setStatus("杯中已有 " + amount + " ml，小杯也可以碰杯；还想添酒就再倒一点。");
  }

  function emitBeer(dt, bounds) {
    if (state.step !== 2 || !state.isPouring || state.bottleRemainingMl <= 0) return;
    const vector = getPourVector(bounds);
    const target = state.assistedPour ? state.autoTargetMl : MUG_CAPACITY_ML;
    let allowance = Math.max(0, target - state.pourLevel * MUG_CAPACITY_ML / 100 - pendingBeerMl());
    if (allowance < 1e-7) {
      if (state.assistedPour) stopAssistedPour();
      return;
    }
    state.pourBufferMl += (55 + 85 * vector.speed) * dt;
    while (allowance > 1e-7 && state.bottleRemainingMl > 1e-7) {
      const ml = Math.min(1.4, allowance, state.bottleRemainingMl);
      if (state.pourBufferMl + 1e-7 < ml) break;
      state.pourBufferMl -= ml;
      state.bottleRemainingMl = Math.max(0, state.bottleRemainingMl - ml);
      if (state.bottleRemainingMl < 1e-7) state.bottleRemainingMl = 0;
      allowance -= ml;
      state.particles.push({ x: vector.spout.x, y: vector.spout.y, vx: vector.vx, vy: vector.vy,
        r: 3 + vector.speed, ml, age: 0, isFoam: Math.random() > 0.8, fastPour: vector.speed > 0.7 });
    }
    if (state.assistedPour && (allowance < 1e-7 || state.bottleRemainingMl <= 1e-7)) stopAssistedPour();
  }

  function simulatePhysics(dt, bounds) {
    emitBeer(dt, bounds);
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      const oldX = p.x;
      const oldY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt + 0.5 * GRAVITY * dt * dt;
      p.vy += GRAVITY * dt;
      p.age += dt;
      if (oldY <= bounds.top && p.y >= bounds.top && state.step === 2) {
        // Check where the segment crosses the rim, even if a frame skips past it.
        const hitX = oldX + (p.x - oldX) * (bounds.top - oldY) / (p.y - oldY);
        if (hitX >= bounds.left && hitX <= bounds.right) {
          const room = Math.max(0, MUG_CAPACITY_ML * (1 - state.pourLevel / 100));
          const received = Math.min(room, p.ml);
          state.pourLevel = room - received < 1e-7 ? 100 : state.pourLevel + received / MUG_CAPACITY_ML * 100;
          state.spillMl += p.ml - received;
          if (p.fastPour) state.foamExtra = Math.min(18, state.foamExtra + received * 0.02);
          if (Math.random() > 0.9) spawnBubble();
          state.particles.splice(i, 1);
          continue;
        }
      }
      if (p.y >= bounds.tableY || p.age >= 3) {
        state.spillMl += p.ml;
        if (state.puddles.length < 30) state.puddles.push({ x: clamp(p.x, 0, stage.clientWidth), y: bounds.tableY + 8, rx: 10 + Math.random() * 14, alpha: 1 });
        state.particles.splice(i, 1);
      }
    }
    for (let i = state.puddles.length - 1; i >= 0; i--) {
      state.puddles[i].alpha -= dt * 0.35;
      if (state.puddles[i].alpha <= 0) state.puddles.splice(i, 1);
    }
    state.sipFlowMl = 0;
    if (state.step === 4 && state.mugDockedAtMouth) {
      const { width, height } = getCupSize();
      const targetAngle = state.isDrinking ? -Math.min(89.95, getRequiredDrinkAngle(state.pourLevel, width, height) + 1.5) : 0;
      state.mugAngleDeg += (targetAngle - state.mugAngleDeg) * (1 - Math.exp(-8 * dt));
      if (Math.abs(state.mugAngleDeg - targetAngle) < 0.01) state.mugAngleDeg = targetAngle;
      if (state.isDrinking) {
        const volumeMl = state.pourLevel / 100 * MUG_CAPACITY_ML;
        const excessMl = Math.max(0, volumeMl - getRimCapacityMl(state.mugAngleDeg, width, height));
        // Beer can leave only after the gravity-level surface reaches the lower lip.
        const consumedMl = Math.min(excessMl, state.selectedBeer.drinkSpeed * 10.5 * dt);
        state.pourLevel = Math.max(0, (volumeMl - consumedMl) / MUG_CAPACITY_ML * 100);
        state.sipFlowMl = consumedMl / dt;
        if (consumedMl > 0) state.gulpElapsed += dt;
        if (state.gulpElapsed >= 0.35) { playGulpSound(); state.gulpElapsed %= 0.35; }
        if (volumeMl - consumedMl < 0.5 && Math.abs(state.mugAngleDeg) > 89) {
          state.pourLevel = 0;
          finishDrinking();
        }
      }
    }
  }

  function drawPhysics(bounds) {
    ctx2d.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
    if (state.step === 4 && state.mugDockedAtMouth) dockMug();
    pourCanvas.style.zIndex = state.sipFlowMl > 0 ? "11" : "6";
    if (state.step === 2 && (state.draggingBottle || state.assistedPour) && Math.abs(state.bottleTiltDeg) >= 10) {
      const v = getPourVector(bounds);
      ctx2d.save();
      ctx2d.setLineDash([4, 6]);
      ctx2d.strokeStyle = v.onTarget ? "#a7f3d0" : "#fbbf24";
      ctx2d.lineWidth = 1.5;
      ctx2d.beginPath();
      ctx2d.moveTo(v.spout.x, v.spout.y);
      const end = v.time || 0.6;
      for (let t = 0.02; t <= end + 0.02; t += 0.02) {
        const time = Math.min(t, end);
        ctx2d.lineTo(v.spout.x + v.vx * time, v.spout.y + v.vy * time + GRAVITY * time * time / 2);
      }
      ctx2d.stroke();
      ctx2d.setLineDash([]);
      if (v.time > 0) {
        ctx2d.beginPath();
        ctx2d.ellipse(v.landingX, bounds.top, 9, 4, 0, 0, Math.PI * 2);
        ctx2d.stroke();
      }
      ctx2d.restore();
      mugRimGuide.classList.toggle("is-hitting", v.onTarget);
    } else mugRimGuide.classList.remove("is-hitting");
    for (const p of state.puddles) {
      ctx2d.globalAlpha = p.alpha * 0.65;
      ctx2d.fillStyle = state.selectedBeer.streamColor;
      ctx2d.beginPath();
      ctx2d.ellipse(p.x, p.y, p.rx, 4, 0, 0, Math.PI * 2);
      ctx2d.fill();
    }
    ctx2d.globalAlpha = 1;
    for (const p of state.particles) {
      ctx2d.fillStyle = p.isFoam ? state.selectedBeer.foam[0] : state.selectedBeer.streamColor;
      ctx2d.beginPath();
      ctx2d.ellipse(p.x, p.y, p.r * 0.9, p.r * 1.4, -Math.atan2(p.vx, p.vy), 0, Math.PI * 2);
      ctx2d.fill();
    }
    if (state.step === 4 && state.isDrinking && state.sipFlowMl > 0) {
      const mouth = mouthTarget.getBoundingClientRect();
      const rect = stage.getBoundingClientRect();
      const x = mouth.left - rect.left + mouth.width / 2;
      const y = mouth.top - rect.top + mouth.height / 2;
      ctx2d.strokeStyle = state.selectedBeer.streamColor;
      ctx2d.lineWidth = clamp(state.sipFlowMl / 12, 2, 4);
      ctx2d.lineCap = "round";
      ctx2d.beginPath();
      ctx2d.moveTo(x + 7, y);
      ctx2d.quadraticCurveTo(x + 3, y + 2, x, y + 2);
      ctx2d.stroke();
    }
  }

  function startPhysicsLoop() {
    if (state.rafId !== null) return;
    state.lastTime = null;
    resizeCanvas();
    const tick = (timestamp) => {
      if (state.lastTime === null) state.lastTime = timestamp;
      state.accumulator += clamp((timestamp - state.lastTime) / 1000, 0, 0.1);
      state.lastTime = timestamp;
      const bounds = getMugBounds();
      while (state.accumulator + 1e-9 >= PHYSICS_STEP) {
        simulatePhysics(PHYSICS_STEP, bounds);
        state.accumulator -= PHYSICS_STEP;
      }
      renderLiquidLevel();
      refreshPourStatus(bounds);
      drawPhysics(bounds);
      const settlingCup = state.step === 4 && state.mugDockedAtMouth && Math.abs(state.mugAngleDeg) > 0.01;
      if (state.draggingBottle || state.assistedPour || state.isDrinking || settlingCup || state.particles.length || state.puddles.length) state.rafId = requestAnimationFrame(tick);
      else { state.rafId = null; state.lastTime = null; state.accumulator = 0; }
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function enterCheersStep() {
    if (state.step !== 2 || state.pourLevel <= 0 || state.draggingBottle || state.isPouring || pendingBeerMl() > 0) return;
    stopAssistedPour();
    state.step = 3;
    mugRimGuide.classList.remove("is-visible", "is-hitting");
    bottleWrap.classList.add("is-dimmed");
    bottleWrap.classList.remove("is-grabbed");
    state.bottleOffset = { x: 0, y: 0 };
    setBottleTransform(0, 0);
    friendMug.classList.add("is-visible");
    mugPlayer.classList.add("is-liftable");
    updateStepUI(3);
    setStatus("把杯子拖向朋友的酒杯，轻碰一下；也可以点击下方按钮。");
    if (document.activeElement === btnToCheers) btnAssist.focus({ preventScroll: true });
  }

  function triggerCheers() {
    if (state.step !== 3) return;
    state.step = 4;
    state.drinkReady = false;
    // Keep the active pointer and mug origin: one gesture continues after the clink.
    playClinkSound();
    friendMug.classList.add("is-clinked");
    cheersBurst.classList.add("is-active");
    updateStepUI(4);
    setStatus("碰杯成功！等小伙伴出现，把杯口顺势递到嘴边。");
    state.transitionTimer = setTimeout(() => {
      state.transitionTimer = null;
      if (state.step !== 4) return;
      friendMug.classList.remove("is-visible", "is-clinked");
      cartoonDrinker.classList.add("is-visible");
      cartoonDrinker.setAttribute("aria-hidden", "false");
      drinkerBubble.textContent = "递过来，尝一口～";
      readoutLabel.textContent = "杯中剩余";
      state.drinkReady = true;
      updateActionButtons();
      setStatus("把杯口递到小伙伴嘴边，松手暂停；也可以使用下方按钮。");
      if (state.draggingMug && state.lastMugPointer) updateMugDrag(state.lastMugPointer.x, state.lastMugPointer.y);
    }, 360);
  }

  function startDrinkLoop() {
    if (state.isDrinking || state.step !== 4 || !state.drinkReady || state.pourLevel <= 0) return;
    state.isDrinking = true;
    state.gulpElapsed = 0;
    cartoonDrinker.classList.add("is-drinking");
    drinkerBubble.textContent = state.selectedBeer.sipNote;
    setStatus("小伙伴正在品尝「" + state.selectedBeer.name + "」。松手或点击「暂停品尝」可以歇一歇。");
    updateActionButtons();
    startPhysicsLoop();
  }

  function stopDrinkLoop() {
    const wasDrinking = state.isDrinking;
    state.isDrinking = false;
    state.sipFlowMl = 0;
    cartoonDrinker.classList.remove("is-drinking");
    if (wasDrinking && state.step === 4) setStatus("已暂停，杯中酒量保留。再次递杯或点击按钮继续。");
    updateActionButtons();
    if (wasDrinking && state.step === 4 && state.mugDockedAtMouth) startPhysicsLoop();
  }

  function dockMug() {
    const mouth = mouthTarget.getBoundingClientRect();
    const rect = stage.getBoundingClientRect();
    const theta = state.mugAngleDeg * Math.PI / 180;
    const scale = 0.92;
    const vx = 3 - mugPlayer.offsetWidth * 0.5;
    const vy = 2 - mugPlayer.offsetHeight * 0.85;
    const dx = mouth.left - rect.left + mouth.width / 2 + 7 - (stage.clientLeft || 0) - mugPlayer.offsetLeft - mugPlayer.offsetWidth * 0.5 - scale * (vx * Math.cos(theta) - vy * Math.sin(theta));
    const dy = mouth.top - rect.top + mouth.height / 2 - (stage.clientTop || 0) - mugPlayer.offsetTop - mugPlayer.offsetHeight * 0.85 - scale * (vx * Math.sin(theta) + vy * Math.cos(theta));
    state.mugOffset = { x: dx, y: dy };
    state.mugDockedAtMouth = true;
    mugPlayer.classList.add("is-physical");
    mugPlayer.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + scale + ") rotate(" + state.mugAngleDeg + "deg)";
  }

  function finishDrinking() {
    if (state.step !== 4) return;
    state.step = 5;
    stopDrinkLoop();
    endDrag();
    state.mugDockedAtMouth = false;
    state.mugOffset = { x: 0, y: 0 };
    state.mugAngleDeg = 0;
    mugPlayer.classList.remove("is-grabbed", "is-liftable", "is-physical");
    mugPlayer.style.transform = "";
    cartoonDrinker.classList.add("is-satisfied");
    drinkerBubble.textContent = "谢谢招待～";
    state.drinksCount += 1;
    cheersCountEl.textContent = String(state.drinksCount);
    updateStepUI(5);
    setStatus(toasts[(state.drinksCount - 1) % toasts.length] + "（" + state.selectedBeer.name + "）");
    if (document.activeElement === btnAssist || document.activeElement === mugPlayer) btnReset.focus({ preventScroll: true });
  }

  function updateMugDrag(clientX, clientY) {
    state.lastMugPointer = { x: clientX, y: clientY };
    const dx = clamp(clientX - state.mugDragStart.x, 8 - mugPlayer.offsetLeft, stage.clientWidth - mugPlayer.offsetLeft - mugPlayer.offsetWidth - 8);
    const dy = clamp(clientY - state.mugDragStart.y, 42 - mugPlayer.offsetTop, 0);
    if (state.mugDockedAtMouth && state.dockPointer && Math.hypot(clientX - state.dockPointer.x, clientY - state.dockPointer.y) < 56) {
      startDrinkLoop();
      return;
    }
    state.mugDockedAtMouth = false;
    mugPlayer.classList.remove("is-physical");
    state.mugOffset = { x: dx, y: dy };
    state.mugAngleDeg = dx * 0.03;
    const scale = 1 + Math.min(0.1, -dy / 1200);
    mugPlayer.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + scale + ") rotate(" + dx * 0.03 + "deg)";
    renderLiquidLevel();
    const myRect = playerGlass.getBoundingClientRect();
    if (state.step === 3) {
      if (rectsOverlap(myRect, friendGlass.getBoundingClientRect(), 4)) triggerCheers();
    } else if (state.step === 4 && state.drinkReady) {
      const mouth = mouthTarget.getBoundingClientRect();
      const nearMouth = Math.hypot(myRect.left + myRect.width / 2 - (mouth.left + mouth.width / 2), myRect.top + 5 - (mouth.top + mouth.height / 2)) < 50;
      if (nearMouth) {
        state.dockPointer = { x: clientX, y: clientY };
        dockMug();
        startDrinkLoop();
      } else stopDrinkLoop();
    }
  }

  function captureDrag(e) {
    state.activePointerId = e.pointerId;
    stage.setPointerCapture(e.pointerId);
  }

  function endDrag(e) {
    if (e && state.activePointerId !== null && e.pointerId !== state.activePointerId) return;
    const pointerId = state.activePointerId;
    state.activePointerId = null;
    if (pointerId !== null && stage.hasPointerCapture(pointerId)) stage.releasePointerCapture(pointerId);
    if (state.draggingBottle) {
      state.draggingBottle = false;
      bottleWrap.classList.remove("is-grabbed");
      restBottle();
      refreshPourStatus(getMugBounds());
    }
    if (state.draggingMug) {
      state.draggingMug = false;
      mugPlayer.classList.remove("is-grabbed");
      stopDrinkLoop();
      // Keep the mug where it was released instead of snapping back to the table.
    }
    updateActionButtons();
  }

  function stopInteractions() {
    endDrag();
    if (state.assistedPour) stopAssistedPour();
    stopDrinkLoop();
    if (state.holdingOpener) { putDownOpener(); applyBeerTheme(state.selectedBeer, false); }
    if (state.step === 2) refreshPourStatus(getMugBounds());
  }

  function resetBar() {
    stopInteractions();
    clearTimeout(state.transitionTimer);
    state.transitionTimer = null;
    if (state.rafId !== null) cancelAnimationFrame(state.rafId);
    Object.assign(state, { step: 1, bottleRemainingMl: BOTTLE_CAPACITY_ML, pourLevel: 0, spillMl: 0,
      foamExtra: 0, particles: [], puddles: [], bottleOffset: { x: 0, y: 0 }, bottleTiltDeg: 0,
      mugOffset: { x: 0, y: 0 }, mugAngleDeg: 0, sipFlowMl: 0, lastMugPointer: null, mugDockedAtMouth: false, dockPointer: null, drinkReady: false,
      isPouring: false, assistedPour: false, pourBufferMl: 0, rafId: null, lastTime: null, accumulator: 0 });
    putDownOpener();
    openerTool.classList.remove("is-hidden");
    beerMenu.hidden = false;
    bottleCap.classList.remove("is-popped");
    bottleMist.classList.remove("is-active");
    bottleWrap.classList.remove("is-grabbed", "is-dimmed", "is-swapping");
    bottleWrap.style.cursor = "";
    setBottleTransform(0, 0);
    mugRimGuide.classList.remove("is-visible", "is-hitting");
    beerBubbles.innerHTML = "";
    mugPlayer.classList.remove("is-grabbed", "is-liftable", "is-physical");
    mugPlayer.style.transform = "";
    friendMug.classList.remove("is-visible", "is-clinked");
    cartoonDrinker.classList.remove("is-visible", "is-drinking", "is-satisfied");
    cartoonDrinker.setAttribute("aria-hidden", "true");
    drinkerBubble.textContent = "来一口！";
    cheersBurst.classList.remove("is-active");
    readoutLabel.textContent = "酒杯容量";
    bottleReadout.hidden = pourReadout.hidden = spillReadout.hidden = true;
    updateStepUI(1);
    renderLiquidLevel();
    resizeCanvas();
    ctx2d.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
    applyBeerTheme(state.selectedBeer, false);
    btnAssist.focus({ preventScroll: true });
  }

  function runAssistedAction() {
    if (state.step === 1) openBottle();
    else if (state.step === 2) {
      if (state.assistedPour) stopAssistedPour();
      else startAssistedPour();
    } else if (state.step === 3) {
      // Aim at the settled cup, even if its entrance animation is still running.
      const friendScale = 0.86;
      state.mugOffset = { x: friendMug.offsetLeft - friendMug.offsetWidth * friendScale / 2 + friendGlass.offsetWidth * friendScale - 12 - mugPlayer.offsetLeft,
        y: friendMug.offsetTop + friendMug.offsetHeight * (1 - friendScale) / 2 - mugPlayer.offsetTop };
      state.mugAngleDeg = -8;
      mugPlayer.style.transform = "translate(" + state.mugOffset.x + "px, " + state.mugOffset.y + "px) rotate(-8deg)";
      renderLiquidLevel();
      triggerCheers();
    }
    else if (state.step === 4 && state.drinkReady) {
      if (state.isDrinking) stopDrinkLoop();
      else { state.dockPointer = null; dockMug(); startDrinkLoop(); }
    }
  }

  renderBeerMenu();
  applyBeerTheme(BEERS[0], false);
  updateStepUI(1);
  renderLiquidLevel();

  window.addEventListener("resize", () => {
    stopInteractions();
    state.bottleOffset.x = clamp(state.bottleOffset.x, 12 - bottleWrap.offsetLeft, stage.clientWidth - bottleWrap.offsetLeft - bottleWrap.offsetWidth - 12);
    setBottleTransform(state.bottleOffset.x, 0);
    if (state.mugDockedAtMouth && state.drinkReady) dockMug();
    else {
      state.mugAngleDeg = 0;
      state.mugOffset.x = clamp(state.mugOffset.x, 8 - mugPlayer.offsetLeft, stage.clientWidth - mugPlayer.offsetLeft - mugPlayer.offsetWidth - 8);
      mugPlayer.style.transform = "translate(" + state.mugOffset.x + "px, " + state.mugOffset.y + "px)";
    }
    resizeCanvas();
    renderLiquidLevel();
  });
  window.addEventListener("blur", stopInteractions);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopInteractions(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") stopInteractions(); });

  openerTool.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || state.step !== 1 || state.holdingOpener) return;
    e.preventDefault();
    e.stopPropagation();
    pickUpOpener(e.clientX, e.clientY);
  });
  openerTool.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickUpOpener(); }
  });
  stage.addEventListener("pointerdown", (e) => {
    if (e.button === 0 && e.isPrimary && state.step === 1) tryPopWithOpener(e.clientX, e.clientY);
  });
  stage.addEventListener("pointermove", (e) => {
    if (state.step === 1) { if (e.isPrimary) moveOpener(e.clientX, e.clientY); return; }
    if (e.pointerId !== state.activePointerId) return;
    if (state.draggingBottle) updateBottleDrag(e.clientX, e.clientY);
    else if (state.draggingMug) updateMugDrag(e.clientX, e.clientY);
  });
  bottleWrap.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || state.activePointerId !== null || state.step !== 2 || state.assistedPour || state.bottleRemainingMl <= 0) return;
    e.preventDefault();
    e.stopPropagation();
    state.draggingBottle = true;
    state.pourDirection = bottleWrap.offsetLeft + state.bottleOffset.x + bottleWrap.offsetWidth / 2 > mugPlayer.offsetLeft + playerGlass.offsetWidth / 2 ? -1 : 1;
    state.bottleDragStart = { x: e.clientX - state.bottleOffset.x, y: e.clientY - state.bottleOffset.y };
    bottleWrap.classList.add("is-grabbed");
    captureDrag(e);
    updateActionButtons();
  });
  bottleWrap.addEventListener("keydown", (e) => {
    if (state.step <= 2 && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (!e.repeat) runAssistedAction(); }
  });
  mugPlayer.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || state.activePointerId !== null || (state.step !== 3 && state.step !== 4)) return;
    e.preventDefault();
    e.stopPropagation();
    state.draggingMug = true;
    state.lastMugPointer = { x: e.clientX, y: e.clientY };
    state.mugDragStart = { x: e.clientX - state.mugOffset.x, y: e.clientY - state.mugOffset.y };
    if (state.mugDockedAtMouth) state.dockPointer = { x: e.clientX, y: e.clientY };
    mugPlayer.classList.add("is-grabbed");
    captureDrag(e);
    if (state.mugDockedAtMouth) startDrinkLoop();
  });
  mugPlayer.addEventListener("keydown", (e) => {
    if ((state.step === 3 || state.step === 4) && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (!e.repeat) runAssistedAction(); }
  });
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  stage.addEventListener("lostpointercapture", (e) => { if (e.pointerId === state.activePointerId) endDrag(e); });
  btnAssist.addEventListener("click", runAssistedAction);
  btnToCheers.addEventListener("click", enterCheersStep);
  btnReset.addEventListener("click", resetBar);
  soundToggle.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    soundToggle.setAttribute("aria-pressed", String(state.soundOn));
    soundToggle.textContent = state.soundOn ? "🔊 音效开" : "🔇 静音";
  });
})();
