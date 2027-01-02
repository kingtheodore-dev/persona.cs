function parseHash() {
  const raw = location.hash.replace(/^#/, "");
  if (raw.startsWith("profile/")) {
    let handle = raw.slice("profile/".length);
    try { handle = decodeURIComponent(handle); } catch {}
    return { name: "profile", handle };
  }
  return { name: ["home", "search", "settings"].includes(raw) ? raw : "home", handle: "" };
}

export function initRouter(onRoute) {
  const buttons = [...document.querySelectorAll("[data-route]")];
  function navigate(route, handle = "") {
    const parsed = typeof route === "object" ? route : { name: route, handle };
    const name = ["home", "search", "settings", "profile"].includes(parsed.name) ? parsed.name : "home";
    const section = name === "search" ? "search" : name === "settings" ? "settings" : "home";
    document.querySelectorAll(".route").forEach(element => element.classList.toggle("active", element.id === `route-${section}`));
    buttons.forEach(button => button.classList.toggle("active", button.dataset.route === section));
    document.body.dataset.route = name;
    const hash = name === "profile" ? `#profile/${encodeURIComponent(parsed.handle || "")}` : `#${name}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
    onRoute?.(name, parsed.handle || "");
    return { name, handle: parsed.handle || "" };
  }
  buttons.forEach(button => button.addEventListener("click", () => navigate(button.dataset.route)));
  window.addEventListener("hashchange", () => navigate(parseHash()));
  navigate(parseHash());
  return navigate;
}
