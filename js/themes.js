export const THEME_PRESETS = Object.freeze({
  obsidian: { label: "Obsidian Black", colorScheme: "dark", palette: ["#f1f1f5", "#c9c9d2", "#ffffff"] },
  midnight: { label: "Midnight Blue", colorScheme: "dark", palette: ["#d8eaff", "#9bcaff", "#ffffff"] },
  paper: { label: "Paper White", colorScheme: "light", palette: ["#262626", "#555555", "#111111"] },
  "soft-strawberry": { label: "Soft Strawberry", colorScheme: "light", palette: ["#8e3655", "#d94f7c", "#542436"] },
  hacker: { label: "Hacker", colorScheme: "dark", palette: ["#c9ffdb", "#4dff8b", "#8affae"] },
  r6: { label: "R6", colorScheme: "dark", palette: ["#f8f5ff", "#c3a5ff", "#ffffff"] },
  spooky: { label: "Spooky", colorScheme: "dark", palette: ["#f5e9de", "#ef9a55", "#ffc28e"] },
  "baby-whale": { label: "Baby Whale", colorScheme: "dark", palette: ["#f7d7ff", "#8bdcff", "#ffffff"] },
  "aurora-dream": { label: "Aurora Dream", colorScheme: "dark", palette: ["#d8fff5", "#67e7d0", "#a9baff"] },
  "cherry-blossom": { label: "Cherry Blossom", colorScheme: "light", palette: ["#713b55", "#e98ab0", "#fff0f5"] }
});

let atmosphere;
export function resolveTheme(value) {
  const key = String(value || "obsidian").toLowerCase();
  return Object.hasOwn(THEME_PRESETS, key) ? key : "obsidian";
}
export function applyTheme(value, { ownerProfile = false } = {}) {
  const theme = resolveTheme(value);
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = THEME_PRESETS[theme].colorScheme;
  document.documentElement.dataset.themeOwner = ownerProfile ? "profile" : "default";
  mountAtmosphere(theme);
  return theme;
}
export function themePalette(value) { return THEME_PRESETS[resolveTheme(value)].palette; }
export function mountAtmosphere(theme) {
  if (!atmosphere) {
    atmosphere = document.createElement("div");
    atmosphere.className = "theme-atmosphere";
    atmosphere.setAttribute("aria-hidden", "true");
    document.body.append(atmosphere);
  }
  atmosphere.replaceChildren();
  atmosphere.className = `theme-atmosphere theme-atmosphere-${theme}`;
  if (theme !== "baby-whale") return;
  const whale = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  whale.setAttribute("viewBox", "0 0 240 130"); whale.setAttribute("class", "baby-whale-art");
  whale.innerHTML = '<path d="M28 72c13-31 49-47 91-39 24 5 39 20 52 20 12 0 21-8 36-17-4 17-12 28-25 35 11 7 21 8 31 4-11 17-31 25-53 20-14 20-35 26-56 18-18-7-30-22-40-26-11-4-23-2-36 6 4-8 8-15 16-21-8 1-13 1-16 0Z" fill="currentColor"/><circle cx="153" cy="58" r="3.5" fill="#1d1640"/><path d="M93 43c-8-15-6-25 2-35 8 15 8 26-2 35Z" fill="currentColor" opacity=".8"/>';
  const dipper = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  dipper.setAttribute("viewBox", "0 0 220 120"); dipper.setAttribute("class", "dipper-art");
  dipper.innerHTML = '<path d="M20 83 62 52 101 66 137 30 176 45 194 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 5"/><g fill="currentColor"><circle cx="20" cy="83" r="3"/><circle cx="62" cy="52" r="3"/><circle cx="101" cy="66" r="3"/><circle cx="137" cy="30" r="3"/><circle cx="176" cy="45" r="3"/><circle cx="194" cy="16" r="3"/></g>';
  atmosphere.append(whale, dipper);
  for (let i = 0; i < 24; i++) {
    const star = document.createElement("i"); star.className = "whale-star";
    star.style.setProperty("--x", `${(i * 37 + 9) % 100}%`);
    star.style.setProperty("--y", `${(i * 53 + 7) % 100}%`);
    star.style.setProperty("--delay", `${(i % 9) * -.43}s`);
    atmosphere.append(star);
  }
}
