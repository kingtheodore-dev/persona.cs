export const THEME_PRESETS = Object.freeze({
  obsidian: { label: "Obsidian Black", colorScheme: "dark", palette: ["#f1f1f5", "#c9c9d2", "#ffffff"] },
  midnight: { label: "Midnight Blue", colorScheme: "dark", palette: ["#d8eaff", "#9bcaff", "#ffffff"] },
  paper: { label: "Paper White", colorScheme: "light", palette: ["#262626", "#555555", "#111111"] },
  "soft-strawberry": { label: "Soft Strawberry", colorScheme: "light", palette: ["#8e3655", "#d94f7c", "#542436"] },
  hacker: { label: "Hacker", colorScheme: "dark", palette: ["#c9ffdb", "#4dff8b", "#8affae"] },
  r6: { label: "R6", colorScheme: "dark", palette: ["#f8f5ff", "#c3a5ff", "#ffffff"] },
  spooky: { label: "Spooky", colorScheme: "dark", palette: ["#f5e9de", "#ff8a1f", "#ffc28e"] },
  "baby-whale": { label: "Baby Whale", colorScheme: "dark", palette: ["#ffd6f3", "#b99bff", "#ffffff"] },
  "aurora-dream": { label: "Aurora Dream", colorScheme: "dark", palette: ["#d8fff5", "#67e7d0", "#a9baff"] },
  "cherry-blossom": { label: "Cherry Blossom", colorScheme: "light", palette: ["#713b55", "#e98ab0", "#fff0f5"] },
  ari: { label: "ARI Theme", colorScheme: "dark", palette: ["#ffe9e7", "#ff4d57", "#ffffff"] }
});

const R6 = ["#ff6b81", "#ff9f45", "#ffe45c", "#6dff9c", "#4fd8ff", "#b58cff"];

// :where() keeps colour tokens weak, so your own stylesheet always wins.
const tokens = (theme, t) => `:where(:root[data-theme="${theme}"]){${t}}`;

const CSS = `
@property --r6-color{syntax:"<color>";inherits:true;initial-value:${R6[0]}}
:root[data-theme="r6"]:root{--accent:var(--r6-color);--accentText:#0b0b12;
  --line:color-mix(in srgb,var(--r6-color) 45%,transparent);
  --glow:color-mix(in srgb,var(--r6-color) 38%,transparent);animation:r6-cycle 12s linear infinite}
@keyframes r6-cycle{${R6.map((c, i) => `${(i * 100 / 6).toFixed(2)}%{--r6-color:${c}}`).join("")}100%{--r6-color:${R6[0]}}}
${tokens("spooky", "--bg:#0a0706;--card:rgba(24,16,12,.94);--raised:#2c1c11;--line:rgba(255,138,31,.28);--text:#f5e9de;--muted:#b99b89;--accent:#ff8a1f;--accentText:#160b02;--glow:rgba(255,122,20,.2)")}
${tokens("baby-whale", "--bg:#120a2b;--card:rgba(29,18,62,.88);--raised:#31205e;--line:rgba(232,167,255,.25);--text:#fbefff;--muted:#c4b0e6;--accent:#ff9be2;--accentText:#23103a;--glow:rgba(255,92,205,.22)")}
${tokens("cherry-blossom", "--bg:#fff3f7;--card:rgba(255,251,253,.92);--raised:#ffe3ed;--line:rgba(190,90,135,.18);--text:#4f2a3d;--muted:#8d5f76;--accent:#c94f7f;--accentText:#fff;--glow:rgba(233,138,176,.2)")}
${tokens("ari", "--bg:#080304;--card:rgba(22,8,10,.93);--raised:#2b0f13;--line:rgba(255,64,78,.26);--text:#ffeeec;--muted:#bf9a9b;--accent:#ff4d57;--accentText:#170204;--glow:rgba(225,20,45,.26)")}

.theme-atmosphere{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.theme-atmosphere>*{position:absolute;left:var(--x);top:var(--y);width:var(--size);animation-delay:var(--delay)}
.theme-atmosphere svg{display:block;height:auto}

.r6-orb{height:var(--size);border-radius:50%;background:radial-gradient(circle,var(--c),transparent 68%);opacity:.3;mix-blend-mode:screen;animation:atmo-float 9s ease-in-out infinite alternate}
.r6-spark{height:var(--size);border-radius:50%;background:var(--r6-color);box-shadow:0 0 12px 2px var(--r6-color);animation:atmo-rise 6s linear infinite}

.spooky-pumpkin{opacity:.42;filter:drop-shadow(0 0 14px #ff7a14);animation:pumpkin-glow 3s ease-in-out infinite alternate}
.spooky-skull{opacity:.16;animation:atmo-float 8s ease-in-out infinite alternate}
.spooky-spider{opacity:.55;color:#ff8a1f;animation:spider-drop 7s ease-in-out infinite alternate}
.spooky-ghost{opacity:0;animation:ghost-fly 18s linear infinite}

.whale-nebula{height:var(--size);border-radius:50%;background:radial-gradient(ellipse,var(--c),transparent 68%);opacity:.34;filter:blur(24px);animation:nebula-swirl 22s ease-in-out infinite alternate}
.whale-star{height:var(--size);border-radius:50%;background:#fff;box-shadow:0 0 8px 1px #ffb8ec;animation:atmo-twinkle 3s ease-in-out infinite}
.theme-atmosphere>.dipper-art{left:auto;right:12px;top:84px;width:min(38vw,230px);color:#dcecff;opacity:.7;filter:drop-shadow(0 0 6px #8bdcff)}
.baby-whale-art{position:fixed;left:8px;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:clamp(96px,22vw,210px);z-index:2;opacity:.82;pointer-events:none;color:#b99bff;filter:drop-shadow(0 0 14px #ff75d299);animation:whale-swim 6s ease-in-out infinite alternate}

.blossom-petal{height:calc(var(--size)*.75);border-radius:100% 0 100% 40%;background:linear-gradient(135deg,#fff,#f59ac0);opacity:.8;animation:atmo-fall 11s linear infinite}
.blossom-strawberry,.blossom-cupcake{opacity:.62;animation:atmo-fall 17s linear infinite}

.ari-ring{height:var(--size);border:1px solid #ff3344;border-radius:50%;opacity:0;animation:ari-ring 10s ease-out infinite}
.theme-atmosphere>.ari-wave{left:0;top:auto;bottom:0;width:200%;height:26vh;opacity:.35;animation:ari-wave 16s linear infinite}
.ari-ember{height:var(--size);border-radius:50%;background:#ff5a62;box-shadow:0 0 10px 2px #d6122c;animation:atmo-rise 9s linear infinite}

@keyframes atmo-float{to{transform:translate(18px,-26px) rotate(7deg)}}
@keyframes atmo-rise{from{transform:translateY(20vh);opacity:0}20%{opacity:.8}to{transform:translateY(-60vh);opacity:0}}
@keyframes atmo-fall{from{transform:translate(0,calc(-1 * var(--y) - 60px)) rotate(0)}to{transform:translate(50px,calc(110vh - var(--y))) rotate(320deg)}}
@keyframes atmo-twinkle{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1.3)}}
@keyframes pumpkin-glow{to{opacity:.65;filter:drop-shadow(0 0 24px #ff9a2e)}}
@keyframes spider-drop{to{transform:translateY(70px)}}
@keyframes ghost-fly{0%{transform:translate(-30vw,0);opacity:0}15%,85%{opacity:.34}50%{transform:translate(45vw,-40px)}100%{transform:translate(120vw,10px);opacity:0}}
@keyframes nebula-swirl{to{transform:translate(12vw,-6vh) rotate(140deg) scale(1.35);filter:blur(30px) hue-rotate(55deg)}}
@keyframes whale-swim{to{transform:translate(12px,-18px) rotate(-5deg)}}
@keyframes ari-ring{0%{transform:scale(.3);opacity:0}20%{opacity:.35}100%{transform:scale(1.7);opacity:0}}
@keyframes ari-wave{to{transform:translateX(-50%)}}

@media (prefers-reduced-motion:reduce){
  :root[data-theme="r6"]:root,.theme-atmosphere>*,.baby-whale-art{animation:none!important}
  .r6-spark,.spooky-ghost,.blossom-petal,.ari-ember{display:none}
}`;

const ART = {
  pumpkin: '<svg viewBox="0 0 64 56"><path d="M29 12q0-9 9-10l2 4q-5 1-5 6Z" fill="#5c7a2a"/><ellipse cx="32" cy="33" rx="30" ry="21" fill="#f5790f"/><path d="M22 14q-12 19 0 38M42 14q12 19 0 38" fill="none" stroke="#b94f05" stroke-width="2"/><path d="m15 29 7-9 6 10Zm21 1 6-10 7 9ZM14 38q18 7 36 0-6 13-18 13T14 38Z" fill="#ffd45a"/></svg>',
  skull: '<svg viewBox="0 0 48 52"><path d="M24 2C11 2 3 11 3 23q0 9 8 13v10h26V36q8-4 8-13C45 11 37 2 24 2Z" fill="#f5e9de"/><g fill="#0a0706"><circle cx="15" cy="24" r="6"/><circle cx="33" cy="24" r="6"/><path d="m24 29-4 7h8ZM18 40h2v6h-2Zm10 0h2v6h-2Z"/></g></svg>',
  spider: '<svg viewBox="0 0 40 90"><path d="M20 0v62" stroke="currentColor" opacity=".5"/><path d="M20 68 6 56 2 66M20 70 4 72 2 84M20 72 8 82v8M20 68l14-12 4 10M20 70l16 2 2 12M20 72l12 10v8" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="20" cy="70" rx="8" ry="10" fill="currentColor"/></svg>',
  ghost: '<svg viewBox="0 0 48 60"><path d="M4 56V24C4 10 13 2 24 2s20 8 20 22v32l-7-6-6 8-7-8-7 8-6-8Z" fill="#fff6ec"/><g fill="#0a0706"><ellipse cx="17" cy="24" rx="3" ry="5"/><ellipse cx="31" cy="24" rx="3" ry="5"/><ellipse cx="24" cy="37" rx="4" ry="5"/></g></svg>',
  strawberry: '<svg viewBox="0 0 40 46"><path d="M20 45C7 37 1 27 3 17q4-9 17-6 13-3 17 6 2 10-17 28Z" fill="#e8476b"/><path d="m20 15-12-7 9 1 3-8 3 8 9-1Z" fill="#6da55a"/><path d="M11 21h2m6 4h2m7-5h2m-14 12h2m8-1h2" stroke="#ffe3a8" stroke-width="2.5" stroke-linecap="round"/></svg>',
  cupcake: '<svg viewBox="0 0 44 48"><path d="m8 27 5 19h18l5-19Z" fill="#b9789a"/><path d="M6 29q-6-9 6-12 0-11 10-11t10 11q12 3 6 12Z" fill="#ffb7d2"/><circle cx="22" cy="6" r="5" fill="#d93662"/></svg>'
};

function add(layer, className, x, y, size, delay = 0, html = "") {
  const node = document.createElement("div");
  node.className = className;
  node.style.setProperty("--x", `${x}%`);
  node.style.setProperty("--y", `${y}%`);
  node.style.setProperty("--size", `${size}px`);
  node.style.setProperty("--delay", `${delay}s`);
  node.innerHTML = html;
  layer.append(node);
  return node;
}

// Even, repeatable scatter.
function scatter(layer, count, className, size, cycle, html) {
  return Array.from({ length: count }, (_, i) =>
    add(layer, className, (i * 37 + 9) % 97, (i * 53 + 7) % 95, size + (i % 3) * size * .3, -(i * cycle / count), html));
}

function svg(className, viewBox, html) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  node.setAttribute("viewBox", viewBox);
  node.setAttribute("class", className);
  node.setAttribute("aria-hidden", "true");
  node.innerHTML = html;
  return node;
}

function buildR6(layer) {
  R6.forEach((color, i) => add(layer, "r6-orb", [-12, 62, 20, 70, -8, 35][i], [4, 10, 38, 60, 72, 82][i], 300, -i * 1.5)
    .style.setProperty("--c", color));
  scatter(layer, 18, "r6-spark", 3, 6);
}

function buildSpooky(layer) {
  [[2, 78, 92], [78, 86, 68], [84, 46, 44]].forEach(([x, y, s], i) => add(layer, "spooky-pumpkin", x, y, s, -i, ART.pumpkin));
  [[4, 24, 46], [86, 66, 36], [12, 56, 28]].forEach(([x, y, s], i) => add(layer, "spooky-skull", x, y, s, -i * 2, ART.skull));
  [[7, 0, 30], [88, 3, 38]].forEach(([x, y, s], i) => add(layer, "spooky-spider", x, y, s, -i * 3, ART.spider));
  [[0, 18, 52], [0, 48, 38], [0, 70, 44]].forEach(([x, y, s], i) => add(layer, "spooky-ghost", x, y, s, -i * 6, ART.ghost));
}

function buildWhale(layer) {
  [[-25, 8, "#ff4fc3"], [45, 30, "#7b4dff"], [-10, 62, "#3f8cff"], [55, 75, "#c83dff"]]
    .forEach(([x, y, c], i) => add(layer, "whale-nebula", x, y, 420, -i * 5).style.setProperty("--c", c));
  scatter(layer, 54, "whale-star", 2, 3);

  const whale = svg("baby-whale-art", "0 0 240 130",
    '<defs><linearGradient id="whale-skin" x2="1" y2="1"><stop stop-color="#ff9be2"/><stop offset=".5" stop-color="#a98bff"/><stop offset="1" stop-color="#6fc8ff"/></linearGradient></defs><path d="M28 72c13-31 49-47 91-39 24 5 39 20 52 20 12 0 21-8 36-17-4 17-12 28-25 35 11 7 21 8 31 4-11 17-31 25-53 20-14 20-35 26-56 18-18-7-30-22-40-26-11-4-23-2-36 6 4-8 8-15 16-21-8 1-13 1-16 0Z" fill="url(#whale-skin)"/><path d="M76 82q38 22 78 2-22 31-56 20-14-7-22-22Z" fill="#fff" opacity=".35"/><circle cx="153" cy="58" r="4.5" fill="#1d1640"/><circle cx="154.5" cy="56.5" r="1.5" fill="#fff"/><path d="M93 43c-8-15-6-25 2-35 8 15 8 26-2 35Z" fill="currentColor" opacity=".8"/>');
  const points = [[12, 22], [52, 28], [84, 46], [118, 66], [124, 102], [176, 108], [192, 68]];
  const dipper = svg("dipper-art", "0 0 210 125",
    `<path d="M${points.join(" ")} 118,66" fill="none" stroke="currentColor" stroke-dasharray="3 5"/>` +
    points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="currentColor"/>`).join(""));

  layer.append(dipper);
  document.body.append(whale); // above the cards, so it stays visible while scrolling
  return () => whale.remove();
}

function buildCherry(layer) {
  scatter(layer, 20, "blossom-petal", 10, 11);
  scatter(layer, 4, "blossom-strawberry", 22, 17, ART.strawberry);
  scatter(layer, 4, "blossom-cupcake", 24, 17, ART.cupcake)
    .forEach((node, i) => node.style.setProperty("--x", `${18 + i * 23}%`));
}

function buildAri(layer) {
  for (let i = 0; i < 4; i++) add(layer, "ari-ring", 20, 12, 340, -i * 2.5);
  const wave = "M0 60Q150 0 300 60T600 60T900 60T1200 60";
  layer.append(svg("ari-wave", "0 0 1200 120",
    `<g fill="none" stroke="#e5243b"><path d="${wave}" stroke-width="2"/><path d="${wave}" transform="translate(0 22)" opacity=".6"/><path d="${wave}" transform="translate(0 44)" opacity=".3"/></g>`));
  layer.lastChild.setAttribute("preserveAspectRatio", "none");
  scatter(layer, 22, "ari-ember", 3, 9);
}

const BUILDERS = Object.freeze({
  r6: buildR6,
  spooky: buildSpooky,
  "baby-whale": buildWhale,
  "cherry-blossom": buildCherry,
  ari: buildAri
});

let atmosphere;
let cleanup;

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
  if (!document.getElementById("theme-atmosphere-css")) {
    const style = document.createElement("style");
    style.id = "theme-atmosphere-css";
    style.textContent = CSS;
    document.head.append(style);
  }
  if (!atmosphere) {
    atmosphere = document.createElement("div");
    atmosphere.className = "theme-atmosphere";
    atmosphere.setAttribute("aria-hidden", "true");
    document.body.append(atmosphere);
  }
  cleanup?.();
  atmosphere.replaceChildren();
  atmosphere.className = `theme-atmosphere theme-atmosphere-${theme}`;
  cleanup = Object.hasOwn(BUILDERS, theme) ? BUILDERS[theme](atmosphere) : undefined;
}
