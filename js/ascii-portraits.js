import { createAsciiPortrait } from "./ascii.js";
import { themePalette } from "./themes.js";

export function createAsciiPortraitManager(canvas, { interval = 1400 } = {}) {
  const stage = canvas?.closest(".portrait-stage") || canvas?.parentElement;
  const renderer = createAsciiPortrait(canvas);
  let images = [], index = 0, timer = 0, transitionTimer = 0, destroyed = false, theme = "obsidian";
  const safeInterval = Math.max(1000, Math.min(1500, Number(interval) || 1400));
  function show(nextIndex, animate = true) {
    if (destroyed || !images.length) return;
    index = (nextIndex + images.length) % images.length;
    if (!animate || !stage) { renderer.setImage(images[index]); return; }
    stage.classList.remove("portrait-flip");
    void stage.offsetWidth;
    stage.classList.add("portrait-flip");
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => renderer.setImage(images[index]), 2000);
    stage.addEventListener("animationend", () => stage.classList.remove("portrait-flip"), { once: true });
  }
  function rotate() {
    clearInterval(timer);
    if (images.length > 1) timer = setInterval(() => show(index + 1, true), safeInterval);
  }
  return {
    setImages(sources) {
      images = [...new Set((Array.isArray(sources) ? sources : [sources]).filter(v => typeof v === "string" && v.trim()))].slice(0, 3);
      index = 0;
      clearInterval(timer); clearTimeout(transitionTimer);
      if (images.length) show(0, false); else renderer.setImage("");
      rotate();
    },
    addImage(source) { if (images.length >= 3) return false; this.setImages([...images, source]); return true; },
    removeImage(at) { if (at < 0 || at >= images.length) return; images.splice(at, 1); index = Math.min(index, Math.max(0, images.length - 1)); this.setImages(images); },
    moveImage(from, to) { if (from < 0 || from >= images.length || to < 0 || to >= images.length) return; const [item] = images.splice(from, 1); images.splice(to, 0, item); this.setImages(images); },
    getImages() { return [...images]; },
    setTheme(value) { theme = value; renderer.setPalette(themePalette(theme)); },
    setRippleEnabled(value) { renderer.setRippleEnabled(value); },
    destroy() { destroyed = true; clearInterval(timer); clearTimeout(transitionTimer); renderer.destroy(); }
  };
}
