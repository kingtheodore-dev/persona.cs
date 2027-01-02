// ASCII portrait: assemble -> hold (alive) -> ripple -> morph to next.
// Same public API as before, plus optional setImages([a, b, c]).
const FORM_MS = 2200, HOLD_MS = 6000, RIPPLE_MS = 1300, TOUCH_GRACE_MS = 2000;
const CELL_CSS = 4.3, ASPECT = 2.2, LEVELS = 40;
const RAMP = " .`':-,;~+=*ir!lxsvczjtuneoaXYZUJCLQ0OmwqpdbkhAGKHM#W8&%B@";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);

export function createAsciiPortrait(canvas, onComplete = () => {}) {
  const ctx = canvas?.getContext("2d", { alpha: false });
  if (!ctx) return { setImage() {}, setImages() {}, setRippleEnabled() {}, setPalette() {}, destroy() {} };

  const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const atlas = document.createElement("canvas");
  const toneCanvas = document.createElement("canvas");
  const images = new Map();

  let cols = 0, rows = 0, cw = 0, ch = 0, sw = 0, sh = 0, dpr = 1, width = 0;
  let from, to, now, noise, current = null, upcoming = null, pending = null;
  let playlist = [], phase = "idle", t = 0, clock = 0, lastTouch = -1e9;
  let waves = [], raf = 0, last = 0, lastPaint = 0, visible = true, rippleOn = true, token = 0, dead = false;

  function load(src) {
    if (!images.has(src)) {
      images.set(src, new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = () => { images.delete(src); reject(); };
        img.src = src;
      }));
    }
    return images.get(src);
  }

  // Turn a photo into a 0..1 brightness grid with a full black-to-white range.
  function toTones(img) {
    const c = document.createElement("canvas");
    c.width = cols; c.height = rows;
    const g = c.getContext("2d", { willReadFrequently: true });
    const W = cols * cw, H = rows * ch, iw = img.naturalWidth, ih = img.naturalHeight;
    // Fill the frame, but never crop more than a modest amount.
    const s = Math.min(Math.max(W / iw, H / ih), Math.min(W / iw, H / ih) * 1.4);
    const dw = iw * s / cw, dh = ih * s / ch;
    g.drawImage(img, (cols - dw) / 2, (rows - dh) * 0.45, dw, dh);
    const d = g.getImageData(0, 0, cols, rows).data, n = cols * rows;
    const lum = new Float32Array(n), bg = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      lum[i] = (d[i*4] * .2126 + d[i*4+1] * .7152 + d[i*4+2] * .0722) / 255 * (d[i*4+3] / 255);
    }

    // Remove a plain studio/white backdrop by flooding in from the photo's edges.
    const x0 = Math.max(0, Math.ceil((cols - dw) / 2)), x1 = Math.min(cols - 1, Math.floor((cols + dw) / 2) - 1);
    const y0 = Math.max(0, Math.ceil((rows - dh) * .45)), y1 = Math.min(rows - 1, Math.floor((rows - dh) * .45 + dh) - 1);
    const edge = [];
    for (let x = x0; x <= x1; x++) edge.push(y0 * cols + x);
    for (let y = y0; y <= y1; y++) edge.push(y * cols + x0, y * cols + x1);
    const mean = edge.reduce((a, i) => a + lum[i], 0) / edge.length;
    const dev = Math.sqrt(edge.reduce((a, i) => a + (lum[i] - mean) ** 2, 0) / edge.length);
    if (dev < .08 && mean > .2) {
      const stack = edge.slice();
      while (stack.length) {
        const i = stack.pop();
        if (bg[i] || Math.abs(lum[i] - mean) > .11) continue;
        bg[i] = 1;
        const x = i % cols;
        if (x > x0) stack.push(i - 1);
        if (x < x1) stack.push(i + 1);
        if (i - cols >= y0 * cols) stack.push(i - cols);
        if (i + cols < (y1 + 1) * cols) stack.push(i + cols);
      }
    }

    const sorted = [];
    for (let i = 0; i < n; i++) if (!bg[i] && d[i*4+3] > 20) sorted.push(lum[i]);
    sorted.sort((a, b) => a - b);
    const lo = sorted[Math.floor(sorted.length * .02)] || 0;
    const hi = sorted[Math.floor(sorted.length * .98)] || 1;
    const norm = lum.map((v, i) => bg[i] ? 0 : clamp((v - lo) / Math.max(.12, hi - lo)));

    const out = new Float32Array(n);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (bg[i] || d[i*4+3] < 20) continue;
      let sum = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
        sum += norm[clamp(y + b, 0, rows - 1) * cols + clamp(x + a, 0, cols - 1)];
      }
      const sharp = clamp(norm[i] + (norm[i] - sum / 25) * .9); // local contrast
      const fade = clamp(Math.min(x, cols - 1 - x, y, rows - 1 - y) / (cols * .07));
      out[i] = Math.pow(sharp, 1.25) * fade;
    }
    return out;
  }

  // Pre-draw every glyph once; copying sprites is far faster than fillText.
  function buildAtlas() {
    sw = Math.ceil(cw * 1.5); sh = Math.ceil(ch * 1.3);
    atlas.width = sw * LEVELS; atlas.height = sh * 3;
    const g = atlas.getContext("2d");
    g.font = `700 ${ch * 1.15}px ui-monospace, Menlo, Consolas, monospace`;
    g.textAlign = "center"; g.textBaseline = "middle";
    for (let l = 1; l < LEVELS; l++) {
      const k = l / (LEVELS - 1), gray = Math.round(38 + 217 * k);
      g.fillStyle = `rgb(${gray},${gray},${gray})`;
      for (let v = 0; v < 3; v++) {
        const at = clamp(Math.round(k * (RAMP.length - 1)) + (v - 1) * 2, 1, RAMP.length - 1);
        g.fillText(RAMP[at], l * sw + sw / 2, v * sh + sh / 2);
      }
    }
  }

  function resize() {
    const w = canvas.clientWidth || 360;
    if (Math.abs(w - width) < 3) return false; // ignores mobile toolbar resizes
    width = w;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(w * ASPECT * dpr);
    cols = Math.round(clamp(w / CELL_CSS, 78, 118));
    cw = canvas.width / cols;
    rows = Math.round(canvas.height / (cw * 1.5));
    ch = canvas.height / rows;
    toneCanvas.width = cols; toneCanvas.height = rows;
    const n = cols * rows;
    from = new Float32Array(n); to = new Float32Array(n); now = new Float32Array(n);
    noise = Float32Array.from({ length: n }, Math.random);
    buildAtlas();
    return true;
  }

  async function show(src) {
    const mine = ++token;
    try {
      const img = await load(src);
      if (mine !== token || dead) return;
      const tones = toTones(img);
      from.set(now); to.set(tones);
      current = src; upcoming = null; waves = [];
      phase = motion?.matches ? "hold" : "form";
      t = 0;
      if (motion?.matches) { now.set(to); paint(); onComplete(); }
      start();
    } catch {
      playlist = playlist.filter(s => s !== src);
      if (phase === "ripple") { phase = "hold"; t = 0; }
      upcoming = null;
    }
  }

  function nextSource() {
    if (pending) return pending;
    if (playlist.length > 1) return playlist[(playlist.indexOf(current) + 1) % playlist.length];
    return current;
  }

  function update(dt) {
    clock += dt; t += dt;
    waves = waves.filter(w => clock - w.born < 2600);
    if (phase === "form") {
      const p = t / FORM_MS;
      for (let i = 0; i < now.length; i++) {
        const k = ease(clamp((p - noise[i] * .18 - delay(i) * .42) / .4));
        now[i] = from[i] + (to[i] - from[i]) * k;
      }
      if (p >= 1) { now.set(to); phase = "hold"; t = 0; onComplete(); }
    } else if (phase === "hold" && t > HOLD_MS && clock - lastTouch > TOUCH_GRACE_MS) {
      upcoming = nextSource();
      if (upcoming === current && (motion?.matches || !rippleOn)) { t = 0; return; }
      pending = null;
      load(upcoming).catch(() => {});
      if (motion?.matches || !rippleOn) { phase = "loading"; show(upcoming); return; }
      addWave(canvas.width / 2, canvas.height * .42, 1.5);
      phase = "ripple"; t = 0;
    } else if (phase === "ripple" && t > RIPPLE_MS) {
      phase = "loading";
      show(upcoming);
    }
  }

  // 0 at the centre of the face, 1 at the far corners: morphs travel outward.
  function delay(i) {
    const x = (i % cols + .5) * cw - canvas.width / 2;
    const y = (Math.floor(i / cols) + .5) * ch - canvas.height * .42;
    return Math.hypot(x, y) / Math.hypot(canvas.width / 2, canvas.height * .58);
  }

  function paint() {
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Soft tonal layer under the glyphs gives real gradients and volume.
    const tg = toneCanvas.getContext("2d");
    const pixels = tg.createImageData(cols, rows);
    for (let i = 0; i < now.length; i++) {
      pixels.data.set([255, 255, 255, now[i] * now[i] * 255], i * 4);
    }
    tg.putImageData(pixels, 0, 0);
    ctx.globalAlpha = .2;
    ctx.drawImage(toneCanvas, 0, 0, canvas.width, canvas.height);

    const still = motion?.matches;
    const morph = phase === "form" ? t / FORM_MS : -1;
    const breath = still ? 1 : .96 + .04 * Math.sin(clock / 900);
    const sweep = (clock % 4200) / 4200 * 1.4 - .2;

    for (let i = 0; i < now.length; i++) {
      const x = i % cols, y = (i / cols) | 0;
      let px = (x + .5) * cw, py = (y + .5) * ch, v = now[i] * breath, variant = 1;

      if (!still) {
        // A few characters keep changing, and a faint light passes over.
        const tick = Math.floor(clock / 160 + noise[i] * 40);
        if ((tick + i * 7) % 23 === 0) variant = (tick % 2) * 2;
        v += Math.max(0, 1 - Math.abs(y / rows - sweep) * 14) * v * .18;

        if (morph >= 0) {
          const q = clamp((morph - noise[i] * .18 - delay(i) * .42) / .4);
          const swirl = Math.sin(q * Math.PI);
          px += Math.cos(noise[i] * 6.283 + q * 3) * swirl * cw * 5;
          py += Math.sin(noise[i] * 6.283 + q * 3) * swirl * ch * 3;
          if (swirl > .2) variant = tick % 3;
          v += swirl * Math.max(from[i], to[i]) * .25;
        }

        for (const w of waves) {
          const age = (clock - w.born) / 1000;
          const dx = px - w.x, dy = py - w.y, dist = Math.hypot(dx, dy) || 1;
          const front = (dist - age * 420 * dpr) / (34 * dpr);
          if (front < -3 || front > 3) continue;
          const amp = Math.exp(-front * front * .6) * Math.exp(-age * 1.1) * w.power;
          const push = Math.sin(front * 2.2) * amp * 9 * dpr;
          px += dx / dist * push; py += dy / dist * push;
          v += amp * (v * .7 + .16);
        }
      }

      const level = Math.round(clamp(v) * (LEVELS - 1));
      if (level < 2) continue;
      ctx.globalAlpha = 1;
      ctx.drawImage(atlas, level * sw, variant * sh, sw, sh, px - sw / 2, py - sh / 2, sw, sh);
    }
  }

  function frame(time) {
    raf = 0;
    if (!visible || dead || phase === "idle") return;
    const dt = last ? Math.min(50, time - last) : 16;
    last = time;
    update(dt);
    const busy = phase === "form" || phase === "ripple" || waves.length;
    if (!motion?.matches && (busy || time - lastPaint > 40)) { lastPaint = time; paint(); }
    start();
  }

  function start() { if (!raf && visible && !dead && phase !== "idle") raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }

  function addWave(x, y, power) {
    waves.push({ x, y, power, born: clock });
    if (waves.length > 5) waves.shift();
  }

  let lastDrag = 0;
  function onPointer(event) {
    if (!rippleOn || motion?.matches || phase === "idle") return;
    if (event.type === "pointermove" && clock - lastDrag < 110) return;
    lastDrag = lastTouch = clock;
    const r = canvas.getBoundingClientRect();
    addWave((event.clientX - r.left) * canvas.width / r.width,
      (event.clientY - r.top) * canvas.height / r.height,
      event.type === "pointerdown" ? 1.2 : .6);
  }

  function setImages(list) {
    playlist = [...new Set((list || []).filter(Boolean))].slice(0, 3);
    playlist.forEach(src => load(src).catch(() => {}));
    if (!playlist.length) {
      token++; stop(); phase = "idle"; current = pending = upcoming = null;
      now.fill(0); paint();
    } else if (!current) {
      show(playlist[0]);
    } else if (!playlist.includes(current)) {
      pending = playlist[0];
    }
  }

  const onResize = () => {
    const old = current;
    if (!resize() || !old) return;
    phase = "loading";
    show(old);
  };

  resize();
  paint();
  const io = "IntersectionObserver" in window && new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible ? start() : stop();
  });
  io && io.observe(canvas);
  const ro = "ResizeObserver" in window && new ResizeObserver(onResize);
  ro && ro.observe(canvas);
  canvas.addEventListener("pointerdown", onPointer, { passive: true });
  canvas.addEventListener("pointermove", onPointer, { passive: true });

  return {
    setImage(source) {
      if (!source || Array.isArray(source)) return setImages(source || []);
      if (playlist.includes(source) && playlist.length > 1) return;
      playlist = [source];
      if (!current) return void show(source);
      pending = source === current ? null : source;
      load(source).catch(() => {});
    },
    setImages,
    setRippleEnabled(value) { rippleOn = Boolean(value); if (!rippleOn) waves = []; },
    setPalette() {}, // kept so existing calls work; the portrait is always white on black
    destroy() {
      dead = true; stop();
      io && io.disconnect(); ro && ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointer);
      canvas.removeEventListener("pointermove", onPointer);
    }
  };
}
