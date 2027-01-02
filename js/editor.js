const $ = id => document.getElementById(id);

export function fillEditor(profile) {
  $("name-input").value = profile.name || "";
  $("handle-input").value = profile.handle || "";
  $("bio-input").value = profile.bio || "";
  $("description-input").value = profile.featureDescription || "";
  $("status-input").value = profile.status || "Available";
  $("theme-input").value = profile.theme || "obsidian";
  $("contact-enabled").checked = Boolean(profile.contact?.enabled);
  $("contact-type").value = profile.contact?.type || "instagram";
  $("contact-value").value = profile.contact?.value || "";
  $("music-mode").value = profile.musicMode || "upload";
  $("music-visual-style").value = profile.musicVisualStyle || "vinyl";
  $("music-url-input").value = profile.musicUrl || "";
  $("video-url-input").value = profile.videoUrl || "";
  $("avatar-preview").src = profile.avatarUrl || "";
  $("avatar-preview").classList.toggle("hidden", !profile.avatarUrl);
  $("remove-avatar-btn").classList.toggle("hidden", !profile.avatarUrl);
  renderAsciiPreviews(profile.asciiPortraits || (profile.asciiPortraitUrl ? [profile.asciiPortraitUrl] : []));
  $("audio-status").textContent = (profile.audioBlob || profile.audioUrl) ? "Audio is attached. The music button is available beside your name." : "Upload a short audio file. Visitors can play and pause it with the music icon beside your name.";
  $("remove-audio-btn").classList.toggle("hidden", !(profile.audioBlob || profile.audioUrl));
  $("video-status").textContent = (profile.videoBlob || profile.videoUrl) ? "A video is attached and will appear after the ASCII portrait." : "Optional. Add a video link or upload a short MP4/WebM clip. The video appears after the ASCII portrait.";
  $("remove-video-btn").classList.toggle("hidden", !(profile.videoBlob || profile.videoUrl));
  syncMusicFields();
  renderEditorLinks(profile.links || []);
}


export function renderAsciiPreviews(sources) {
  const host = $("ascii-previews");
  if (!host) return;
  host.replaceChildren();
  const items = (Array.isArray(sources) ? sources : []).slice(0, 3);
  $("ascii-count").textContent = `${items.length} of 3 portraits added. Add, replace, remove, or reorder portraits.`;
  items.forEach((src, index) => {
    const row = document.createElement("div"); row.className = "ascii-preview-item";
    const image = document.createElement("img"); image.className = "media-preview portrait-preview"; image.src = src; image.alt = `ASCII portrait ${index + 1}`;
    const controls = document.createElement("div"); controls.className = "ascii-preview-controls";
    const up = document.createElement("button"); up.type = "button"; up.textContent = "↑"; up.dataset.asciiMove = `${index}:up`; up.disabled = index === 0; up.setAttribute("aria-label", `Move portrait ${index + 1} up`);
    const down = document.createElement("button"); down.type = "button"; down.textContent = "↓"; down.dataset.asciiMove = `${index}:down`; down.disabled = index === items.length - 1; down.setAttribute("aria-label", `Move portrait ${index + 1} down`);
    const replace = document.createElement("button"); replace.type = "button"; replace.textContent = "Replace"; replace.dataset.asciiReplace = String(index);
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Remove"; remove.dataset.asciiRemove = String(index);
    controls.append(replace, up, down, remove); row.append(image, controls); host.append(row);
  });
}

export function syncMusicFields() {
  const mode = $("music-mode").value;
  $("audio-upload-fields").classList.toggle("hidden", mode !== "upload");
  $("spotify-fields").classList.toggle("hidden", mode !== "spotify");
}

export function readEditor(profile) {
  const handle = $("handle-input").value.trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9_-]{2,24}$/.test(handle)) throw new Error("Username must be 2–24 characters: letters, numbers, _ or -.");
  const mode = $("music-mode").value;
  const musicUrl = $("music-url-input").value.trim();
  if (mode === "spotify" && !isSpotifyUrl(musicUrl)) throw new Error("Enter a valid Spotify track, album, or playlist URL. YouTube links are not supported for music.");
  const videoUrl = $("video-url-input").value.trim();
  if (videoUrl && !safeVideoUrl(videoUrl)) throw new Error("Use a YouTube, Vimeo, MP4, or WebM video link.");
  return {
    ...profile,
    name: $("name-input").value.trim() || "Persona Space",
    handle,
    bio: $("bio-input").value.trim(),
    featureDescription: $("description-input").value.trim(),
    status: $("status-input").value.trim() || "Available",
    theme: $("theme-input").value,
    contact: {
      enabled: $("contact-enabled").checked,
      type: $("contact-type").value,
      value: $("contact-value").value.trim()
    },
    musicMode: mode,
    musicVisualStyle: $("music-visual-style").value,
    musicUrl: mode === "spotify" ? musicUrl : "",
    audioBlob: mode === "upload" ? profile.audioBlob : null,
    audioUrl: mode === "upload" ? (profile.audioUrl || "") : "",
    videoUrl,
    videoBlob: videoUrl ? null : profile.videoBlob
  };
}

export function addLink(profile) {
  const title = $("link-title-input").value.trim();
  const url = safeUrl($("link-url-input").value.trim());
  if (!title || !url) throw new Error("Enter a title and a valid http(s) URL.");
  const next = { ...profile, links: [...profile.links, { id: crypto.randomUUID?.() || String(Date.now()), title, url }] };
  $("link-title-input").value = "";
  $("link-url-input").value = "";
  renderEditorLinks(next.links);
  return next;
}

export function renderEditorLinks(links) {
  const host = $("editor-links");
  host.replaceChildren();
  links.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "editor-item";
    const label = document.createElement("span");
    label.textContent = `${item.title} · ${item.url}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.dataset.removeLink = String(index);
    remove.setAttribute("aria-label", `Remove ${item.title}`);
    row.append(label, remove);
    host.append(row);
  });
}

function safeUrl(raw) {
  try { const url = new URL(raw); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; }
  catch { return ""; }
}

function isSpotifyUrl(raw) {
  try {
    const url = new URL(raw);
    return url.hostname === "open.spotify.com" && /\/(track|album|playlist)\/[A-Za-z0-9]+/.test(url.pathname);
  } catch { return false; }
}

function safeVideoUrl(raw) {
  try {
    const url = new URL(raw);
    if (!["http:", "https:"].includes(url.protocol)) return false;
    return url.hostname === "youtube.com" || url.hostname.endsWith(".youtube.com") || url.hostname === "youtu.be" || url.hostname === "vimeo.com" || url.hostname.endsWith(".vimeo.com") || /\.(mp4|webm)(\?.*)?$/i.test(url.pathname + url.search);
  } catch { return false; }
}
