const DENSITY = " .,:;irsXA253hMHGS#9B&@";
const ASSEMBLY_MS = 620;
const TRANSITION_MS = 1850;
const MIN_COLUMNS = 132;
const MAX_COLUMNS = 176;
const BLACK = "#000000";

export function createAsciiPortrait(canvas, onComplete = () => {}) {
  const context = canvas?.getContext("2d", { alpha: false });
  if (!canvas || !context) return { setImage() {}, destroy() {} };

  let image = null;
  let cells = [];
  let columns = 0;
  let rows = 0;
  let raf = 0;
  let visible = true;
  let startedAt = 0;
  let elapsedBeforePause = 0;
  let lastPaint = 0;
  let dpr = 1;
  let completed = false;
  let ripples = [];
  let rippleEnabled = true;
  let transitionStartedAt = 0;
  let transitionActive = false;
  let palette = ["#f1f1f5", "#c9c9d2", "#ffffff"];
  let previousFrame = null;

  const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let reducedMotion = Boolean(reducedMotionQuery?.matches);
  const sample = document.createElement("canvas");
  const sampleContext = sample.getContext("2d", { willReadFrequently: true });
  const transitionCanvas = document.createElement("canvas");
  const transitionContext = transitionCanvas.getContext("2d");

  // Establish black before an image is selected or decoded. alpha:false also
  // prevents the page behind the canvas from flashing through during resize.
  canvas.style.backgroundColor = BLACK;
  context.fillStyle = BLACK;
  context.fillRect(0, 0, canvas.width || 1, canvas.height || 1);

  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (visible) start();
        else stop();
      }, { rootMargin: "180px" })
    : null;
  observer?.observe(canvas);

  const clamp = value => Math.max(0, Math.min(1, value));
  const smoothstep = (edge0, edge1, value) => {
    const t = clamp((value - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  };

  function parseColor(value) {
    const hex = String(value || "#ffffff").replace("#", "");
    const normalized = hex.length === 3 ? hex.split("").map(char => char + char).join("") : hex;
    return [0, 2, 4].map(index => parseInt(normalized.slice(index, index + 2), 16) || 0);
  }

  function mixColor(first, second, amount) {
    const t = clamp(amount);
    const a = parseColor(first);
    const b = parseColor(second);
    return `rgb(${a.map((value, index) => Math.round(value + (b[index] - value) * t)).join(" ")})`;
  }

  // Palette order is shadow -> midtone -> highlight.
  function colorFor(luminance) {
    const stops = palette.length >= 3
      ? palette
      : [palette[0] || "#eeeeee", palette[1] || palette[0] || "#eeeeee", palette[2] || palette[palette.length - 1] || "#ffffff"];
    if (luminance < 0.52) return mixColor(stops[0], stops[1], smoothstep(0.035, 0.52, luminance));
    return mixColor(stops[1], stops[2], smoothstep(0.52, 0.98, luminance));
  }

  function clearBlack() {
    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
    context.fillStyle = BLACK;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  function prepare() {
    if (!image?.naturalWidth) return;
    const cssWidth = Math.max(280, canvas.clientWidth || 360);
    const cssHeight = cssWidth * 2.2;
    dpr = Math.min(window.devicePixelRatio || 1, 1.65);
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    canvas.style.backgroundColor = BLACK;

    columns = Math.max(MIN_COLUMNS, Math.min(MAX_COLUMNS, Math.round(cssWidth / 3.35)));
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
        const offset = (y * columns + x) * 4;
        const alpha = rgba[offset + 3] / 255;
        if (alpha < 0.035) continue;

        const rawLuminance = (rgba[offset] * 0.2126 + rgba[offset + 1] * 0.7152 + rgba[offset + 2] * 0.0722) / 255;
        // Preserve black as empty space; lift shadow detail gently and leave
        // more tonal room in the midrange where facial features live.
        const luminance = clamp((rawLuminance - 0.025) / 0.94);
        const tonal = Math.pow(luminance, 0.82);
        if (tonal < 0.035) continue;

        const level = Math.max(1, Math.min(DENSITY.length - 1, Math.round(tonal * (DENSITY.length - 1))));
        cells.push({ x, y, luminance, tonal, level });
      }
    }

    transitionCanvas.width = canvas.width;
    transitionCanvas.height = canvas.height;
    startedAt = 0;
    elapsedBeforePause = 0;
    lastPaint = 0;
    completed = false;
    ripples = [];
    if (reducedMotion) {
      transitionActive = false;
      paint(ASSEMBLY_MS + 1, performance.now());
      completed = true;
      onComplete();
    } else {
      start();
    }
  }

  function paint(elapsed = ASSEMBLY_MS + 1, timestamp = performance.now()) {
    if (!cells.length) {
      clearBlack();
      return;
    }

    clearBlack();
    const width = canvas.width;
    const height = canvas.height;
    const cellWidth = width / columns;
    const cellHeight = height / rows;
    const fontSize = cellHeight * 1.42;
    context.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    context.textBaseline = "middle";
    context.textAlign = "center";

    const assembling = elapsed < ASSEMBLY_MS;
    for (const cell of cells) {
      const reveal = reducedMotion ? 1 : smoothstep(0, ASSEMBLY_MS, elapsed);
      const centerX = (cell.x + 0.5) * cellWidth;
      const centerY = (cell.y + 0.5) * cellHeight;
      let rippleTone = 0;

      // Ripple only modulates tone/opacity in a narrow, damped wavefront.
      // It never moves cells or changes their underlying glyph index.
      if (!reducedMotion && completed && rippleEnabled && ripples.length) {
        for (const wave of ripples) {
          const distance = Math.hypot(centerX - wave.x, centerY - wave.y);
          const front = distance - wave.age * 285;
          const envelope = Math.exp(-Math.pow(front / 54, 2)) * Math.exp(-wave.age * 1.65);
          rippleTone = Math.max(rippleTone, envelope * 0.12);
        }
      }

      const glyph = DENSITY[cell.level];
      const assembleAlpha = assembling ? reveal : 1;
      const alpha = clamp((0.68 + cell.tonal * 0.28 + rippleTone) * assembleAlpha);
      context.globalAlpha = alpha;
      context.fillStyle = colorFor(clamp(cell.luminance + rippleTone * 0.22));
      context.fillText(glyph, centerX, centerY);
    }
    context.globalAlpha = 1;

    // Reveal the next portrait beneath the previous one with a soft circular
    // waterline. The old frame fades away; neither portrait is displaced.
    if (transitionActive && previousFrame) {
      const progress = clamp((timestamp - transitionStartedAt) / TRANSITION_MS);
      if (progress >= 1) {
        transitionActive = false;
        previousFrame = null;
      } else {
        transitionContext.globalCompositeOperation = "source-over";
        transitionContext.clearRect(0, 0, width, height);
        transitionContext.drawImage(previousFrame, 0, 0, width, height);

        const maxRadius = Math.hypot(width, height) * 0.62;
        const radius = progress * maxRadius;
        const feather = 38 * dpr;
        const mask = transitionContext.createRadialGradient(
          width / 2, height / 2, Math.max(0, radius - feather),
          width / 2, height / 2, radius + feather
        );
        mask.addColorStop(0, "rgba(0,0,0,1)");
        mask.addColorStop(0.78, "rgba(0,0,0,.96)");
        mask.addColorStop(1, "rgba(0,0,0,0)");
        transitionContext.globalCompositeOperation = "destination-out";
        transitionContext.fillStyle = mask;
        transitionContext.fillRect(0, 0, width, height);
        transitionContext.globalCompositeOperation = "source-over";
        context.drawImage(transitionCanvas, 0, 0);
      }
    }
  }

  function animate(timestamp) {
    if (!visible || !cells.length) {
      raf = 0;
      return;
    }
    if (!startedAt) startedAt = timestamp - elapsedBeforePause;
    if (timestamp - lastPaint >= 32) {
      lastPaint = timestamp;
      const elapsed = timestamp - startedAt;
      paint(elapsed, timestamp);
      if (!completed && elapsed >= ASSEMBLY_MS) {
        completed = true;
        onComplete();
      }
      if (ripples.length) {
        for (let index = ripples.length - 1; index >= 0; index--) {
          ripples[index].age += 0.032;
          if (ripples[index].age > 1.9) ripples.splice(index, 1);
        }
      }
      if (transitionActive && timestamp - transitionStartedAt >= TRANSITION_MS) {
        transitionActive = false;
        previousFrame = null;
      }
    }
    if (!reducedMotion && (!completed || transitionActive || ripples.length)) {
      raf = requestAnimationFrame(animate);
    } else {
      raf = 0;
    }
  }

  function start() {
    if (!cells.length || !visible || raf || reducedMotion) return;
    raf = requestAnimationFrame(animate);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    // Preserve elapsed reveal time while offscreen; resume without restarting.
    if (startedAt) {
      elapsedBeforePause += performance.now() - startedAt;
      startedAt = 0;
    }
  }

  function onPortraitPointer(event) {
    if (!completed || !rippleEnabled || reducedMotion) return;
    const rect = canvas.getBoundingClientRect();
    ripples.push({
      x: (event.clientX - rect.left) * dpr,
      y: (event.clientY - rect.top) * dpr,
      age: 0
    });
    if (ripples.length > 2) ripples.shift();
    start();
  }

  function setImage(source) {
    const hasCurrentPortrait = Boolean(cells.length && completed && canvas.width && canvas.height);
    if (hasCurrentPortrait && !reducedMotion) {
      previousFrame = document.createElement("canvas");
      previousFrame.width = canvas.width;
      previousFrame.height = canvas.height;
      previousFrame.getContext("2d").drawImage(canvas, 0, 0);
      transitionStartedAt = performance.now();
      transitionActive = true;
    } else {
      previousFrame = null;
      transitionActive = false;
    }

    stop();
    elapsedBeforePause = 0;
    image = null;
    cells = [];
    completed = false;
    ripples = [];
    clearBlack();
    if (previousFrame) context.drawImage(previousFrame, 0, 0, canvas.width, canvas.height);
    if (!source) {
      previousFrame = null;
      transitionActive = false;
      return;
    }

    const next = new Image();
    next.crossOrigin = "anonymous";
    next.onload = () => {
      image = next;
      prepare();
    };
    next.onerror = () => {
      image = null;
      cells = [];
      previousFrame = null;
      transitionActive = false;
      clearBlack();
    };
    next.src = source;
  }

  function onMotionPreferenceChange(event) {
    reducedMotion = event.matches;
    ripples = [];
    if (reducedMotion) {
      stop();
      transitionActive = false;
      previousFrame = null;
      if (cells.length) {
        paint(ASSEMBLY_MS + 1, performance.now());
        completed = true;
        onComplete();
      } else {
        clearBlack();
      }
    } else {
      startedAt = 0;
      start();
    }
  }

  reducedMotionQuery?.addEventListener?.("change", onMotionPreferenceChange);
  canvas.addEventListener("pointerdown", onPortraitPointer, { passive: true });
  window.addEventListener("resize", prepare, { passive: true });

  return {
    setImage,
    setRippleEnabled(value) {
      rippleEnabled = Boolean(value);
      if (!rippleEnabled) ripples = [];
    },
    setPalette(value) {
      if (Array.isArray(value) && value.length) palette = value.slice(0, 3);
    },
    destroy() {
      stop();
      observer?.disconnect();
      window.removeEventListener("resize", prepare);
      canvas.removeEventListener("pointerdown", onPortraitPointer);
      reducedMotionQuery?.removeEventListener?.("change", onMotionPreferenceChange);
      previousFrame = null;
    }
  };
}
