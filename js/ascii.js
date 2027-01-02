const DENSITY = " .'`^,:;Il!i~+_-?][}{1)(|\\/*tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const ASSEMBLY_MS = 680;
const TRANSITION_MS = 2280;
const MIN_COLUMNS = 200;
const MAX_COLUMNS = 2000;

export function createAsciiPortrait(canvas, onComplete = () => {}) {
  const context = canvas?.getContext("2d", { alpha: true });
  if (!canvas || !context) return { setImage() {}, destroy() {} };

  let image = null, cells = [], columns = 0, rows = 0, frame = 0, raf = 0;
  let visible = true, startedAt = 0, lastPaint = 0, dpr = 1, completed = false;
  let ripples = [], rippleEnabled = true, transitionStartedAt = 0;
  let palette = ["#f1f1f5", "#c9c9d2", "#ffffff"];
  const transitionCanvas = document.createElement("canvas");
  const transitionContext = transitionCanvas.getContext("2d");
  let transitionActive = false;
  const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = reducedMotionQuery.matches;
  const sample = document.createElement("canvas");
  const sampleContext = sample.getContext("2d", { willReadFrequently: true });
  const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    visible = Boolean(entries[0]?.isIntersecting);
    if (visible) start(); else stop();
  }, { rootMargin: "180px" }) : null;
  observer?.observe(canvas);

  const random01 = index => {
    const value = Math.sin((index + 1) * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const clamp = value => Math.max(0, Math.min(1, value));
  function mixColor(a, b, amount) {
    const parse = value => value.match(/[\da-f]{2}/gi)?.map(part => parseInt(part, 16)) || [255, 255, 255];
    const first = parse(a), second = parse(b), t = clamp(amount);
    return `rgb(${first.map((value, i) => Math.round(value + (second[i] - value) * t)).join(" ")})`;
  }
  function colorFor(darkness) {
    const stops = palette.length >= 3 ? palette : [palette[0] || "#eeeeee", palette[0] || "#eeeeee", palette[palette.length - 1] || "#ffffff"];
    return darkness < .5
      ? mixColor(stops[2], stops[1], darkness * 2)
      : mixColor(stops[1], stops[0], (darkness - .5) * 2);
  }

  function prepare() {
    if (!image?.naturalWidth) return;
    const cssWidth = Math.max(280, canvas.clientWidth || 360);
    const cssHeight = cssWidth * 2.2;
    dpr = Math.min(window.devicePixelRatio || 1, 1.65);
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    columns = Math.max(MIN_COLUMNS, Math.min(MAX_COLUMNS, Math.round(cssWidth / 2.95)));
    rows = Math.round(columns * 2.2);
    sample.width = columns;
    sample.height = rows;

    const sourceRatio = image.naturalWidth / image.naturalHeight;
    const targetRatio = 1 / 2.2;
    let sx = 0, sy = 0, sw = image.naturalWidth, sh = image.naturalHeight;
    if (sourceRatio > targetRatio) {
      sw = image.naturalHeight * targetRatio;
      sx = (image.naturalWidth - sw) / 2;
    } else {
      sh = image.naturalWidth / targetRatio;
      sy = (image.naturalHeight - sh) / 2;
    }
    sampleContext.clearRect(0, 0, columns, rows);
    sampleContext.drawImage(image, sx, sy, sw, sh, 0, 0, columns, rows);
    const rgba = sampleContext.getImageData(0, 0, columns, rows).data;
    cells = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const index = y * columns + x;
        const offset = index * 4;
        const alpha = rgba[offset + 3] / 255;
        if (alpha < .035) continue;
        const luminance = (rgba[offset] * .2126 + rgba[offset + 1] * .7152 + rgba[offset + 2] * .0722) / 255;
        const darkness = clamp(Math.pow(1 - luminance, .88));
        const level = Math.round(darkness * (DENSITY.length - 1));
        cells.push({
          x, y, darkness, level,
          seed: Math.floor(random01(index + 17) * 5),
          delay: random01(index + 701) * 300,
          fromX: random01(index + 1301) * columns,
          fromY: random01(index + 1901) * rows,
          drift: random01(index + 2701) * 1000
        });
      }
    }
    if (transitionActive) transitionStartedAt = performance.now();
    startedAt = 0;
    completed = false;
    frame = 0;
    lastPaint = 0;
    if (reducedMotion) {
      paint(ASSEMBLY_MS + 1, 0);
      completed = true;
      transitionActive = false;
      onComplete();
    } else start();
  }

  function paint(elapsed = ASSEMBLY_MS + 1, timestamp = performance.now()) {
    if (!cells.length) return;
    const width = canvas.width, height = canvas.height;
    context.fillStyle = "#020202";
    context.fillRect(0, 0, width, height);
    const cellWidth = width / columns, cellHeight = height / rows;
    const fontSize = cellHeight * 1.58;
    context.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    context.textBaseline = "middle";
    context.textAlign = "left";

    const assembling = elapsed < ASSEMBLY_MS;
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const local = reducedMotion ? 1 : clamp((elapsed - cell.delay) / (ASSEMBLY_MS - cell.delay * .25));
      const eased = 1 - Math.pow(1 - local, 3.2);
      let x = cell.fromX + (cell.x - cell.fromX) * eased;
      let y = cell.fromY + (cell.y - cell.fromY) * eased;
      let offsetX = 0, offsetY = 0, brightnessBoost = 0;
      if (completed && rippleEnabled && ripples.length) {
        const px = (cell.x + .5) * cellWidth, py = (cell.y + .5) * cellHeight;
        for (const wave of ripples) {
          const dx = px - wave.x, dy = py - wave.y;
          const distance = Math.hypot(dx, dy) || .001;
          const front = distance - wave.age * 330;
          const envelope = Math.exp(-Math.pow(front / 78, 2)) * Math.exp(-wave.age * 1.45);
          const amount = Math.sin(front * .075) * envelope * 4.2;
          offsetX += (dx / distance) * amount / cellWidth;
          offsetY += (dy / distance) * amount / cellHeight;
          brightnessBoost = Math.max(brightnessBoost, envelope * 22);
        }
      }
      x += offsetX;
      y += offsetY;
      const driftIndex = reducedMotion ? 0 : Math.floor((frame * .2 + cell.drift) / 10) % 5;
      const glyphIndex = Math.max(0, Math.min(DENSITY.length - 1, cell.level + (driftIndex - 2)));
      const glyph = DENSITY[glyphIndex];
      const alpha = (assembling ? .18 + .82 * eased : .88 + .08 * Math.sin((frame * .045) + cell.drift)) * Math.min(.99, .52 + cell.darkness * .42);
      context.globalAlpha = Math.min(1, alpha + brightnessBoost / 255);
      context.fillStyle = colorFor(clamp(cell.darkness - brightnessBoost / 510));
      context.fillText(glyph, x * cellWidth, y * cellHeight + cellHeight * .54);
    }
    context.globalAlpha = 1;

    if (transitionActive) {
      const progress = clamp((timestamp - transitionStartedAt) / TRANSITION_MS);
      if (progress >= 1) {
        transitionActive = false;
        transitionContext.clearRect(0, 0, transitionCanvas.width, transitionCanvas.height);
      } else {
        transitionContext.globalCompositeOperation = "source-over";
        transitionContext.clearRect(0, 0, transitionCanvas.width, transitionCanvas.height);
        transitionContext.drawImage(transitionCanvas._snapshot, 0, 0, width, height);
        const maxRadius = Math.hypot(width, height) * .72;
        const front = progress * maxRadius + Math.sin(progress * Math.PI * 3) * 15 * dpr;
        const gradient = transitionContext.createRadialGradient(width / 2, height / 2, Math.max(0, front - 34 * dpr), width / 2, height / 2, front + 34 * dpr);
        gradient.addColorStop(0, "rgba(0,0,0,1)");
        gradient.addColorStop(.72, "rgba(0,0,0,.98)");
        gradient.addColorStop(1, "rgba(0,0,0,0)");
        transitionContext.globalCompositeOperation = "destination-out";
        transitionContext.fillStyle = gradient;
        transitionContext.fillRect(0, 0, width, height);
        transitionContext.globalCompositeOperation = "source-over";
        context.drawImage(transitionCanvas, 0, 0);
      }
    }
  }

  function animate(timestamp) {
    if (!visible || !cells.length) { raf = 0; return; }
    if (!startedAt) startedAt = timestamp;
    if (timestamp - lastPaint >= 32) {
      frame++;
      lastPaint = timestamp;
      const elapsed = timestamp - startedAt;
      paint(elapsed, timestamp);
      if (!completed && elapsed >= ASSEMBLY_MS) { completed = true; onComplete(); }
      if (completed && ripples.length) {
        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].age += .032;
          if (ripples[i].age > 2.15) ripples.splice(i, 1);
        }
      }
    }
    if (!reducedMotion) raf = requestAnimationFrame(animate);
  }
  function start() {
    if (!cells.length || !visible || raf || reducedMotion) return;
    raf = requestAnimationFrame(animate);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; startedAt = 0; }

  function onPortraitPointer(event) {
    if (!completed || !rippleEnabled) return;
    const rect = canvas.getBoundingClientRect();
    ripples.push({ x: (event.clientX - rect.left) * dpr, y: (event.clientY - rect.top) * dpr, age: 0 });
    if (ripples.length > 3) ripples.shift();
    start();
  }

  function setImage(source) {
    const hasCurrentPortrait = Boolean(cells.length && completed && canvas.width && canvas.height);
    if (hasCurrentPortrait && !reducedMotion) {
      const snapshot = document.createElement("canvas");
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext("2d").drawImage(canvas, 0, 0);
      transitionCanvas.width = canvas.width;
      transitionCanvas.height = canvas.height;
      transitionCanvas._snapshot = snapshot;
      transitionStartedAt = performance.now();
      transitionActive = true;
    } else {
      transitionActive = false;
      transitionCanvas._snapshot = null;
    }
    stop();
    image = null;
    cells = [];
    completed = false;
    ripples = [];
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!source) return;
    const next = new Image();
    next.crossOrigin = "anonymous";
    next.onload = () => { image = next; prepare(); };
    next.onerror = () => { image = null; cells = []; transitionActive = false; };
    next.src = source;
  }

  function onMotionPreferenceChange(event) {
    reducedMotion = event.matches;
    if (reducedMotion) {
      stop();
      transitionActive = false;
      paint(ASSEMBLY_MS + 1, performance.now());
      if (!completed && cells.length) { completed = true; onComplete(); }
    } else { startedAt = 0; start(); }
  }
  reducedMotionQuery.addEventListener?.("change", onMotionPreferenceChange);
  canvas.addEventListener("pointerdown", onPortraitPointer, { passive: true });
  window.addEventListener("resize", prepare, { passive: true });
  return {
    setImage,
    setRippleEnabled(value) { rippleEnabled = Boolean(value); if (!rippleEnabled) ripples = []; },
    setPalette(value) { if (Array.isArray(value) && value.length) palette = value.slice(0, 3); },
    destroy() {
      stop(); observer?.disconnect();
      window.removeEventListener("resize", prepare);
      canvas.removeEventListener("pointerdown", onPortraitPointer);
      reducedMotionQuery.removeEventListener?.("change", onMotionPreferenceChange);
      transitionCanvas._snapshot = null;
    }
  };
}
