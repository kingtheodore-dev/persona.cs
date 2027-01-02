import { ApiBackend } from "./services/api-backend.js";
import { state, setProfile } from "./state.js";
import { initRouter } from "./router.js";
import { createAsciiPortraitManager } from "./ascii-portraits.js";
import { applyTheme, themePalette } from "./themes.js";
import { renderProfile } from "./profile-view.js";
import { fillEditor, readEditor, addLink, renderEditorLinks, renderAsciiPreviews, syncMusicFields } from "./editor.js";

const $ = id => document.getElementById(id);
const backend = new ApiBackend({ baseUrl: "https://persona-cs.onrender.com" });
const asciiPortrait = createAsciiPortraitManager($("ascii-portrait"), { interval: 1400 });
const audio = new Audio();
audio.preload = "auto";
audio.autoplay = true;
let audioObjectUrl = "";
let audioSource = "";
let videoObjectUrl = "";
let toastTimer = 0;
let authenticated = false;
let myProfile = null;
let navigateTo = () => {};
let autoplayPending = false;
let autoplayUnlockBound = false;
let spotifyAutoplayPending = false;
let spotifyAutoplayUrl = "";

function toast(message) {
  const element = $("toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 3000);
}

function setMusicButton(active) {
  const button = $("music-toggle");
  button.classList.toggle("is-active", Boolean(active));
  button.setAttribute("aria-pressed", String(Boolean(active)));
  if (state.profile?.musicMode === "spotify") {
    button.setAttribute("aria-label", active ? "Close Spotify player" : "Open Spotify player");
    button.title = active ? "Close Spotify player" : "Open Spotify player";
  } else {
    button.setAttribute("aria-label", active ? "Pause profile music" : "Play profile music");
    button.title = active ? "Pause profile music" : "Play profile music";
  }
}

function stopUploadedAudio(reset = true) {
  autoplayPending = false;
  audio.pause();
  if (reset) audio.currentTime = 0;
  setMusicButton(false);
}

audio.addEventListener("ended", () => setMusicButton(false));
audio.addEventListener("pause", () => {
  if (state.profile?.musicMode === "upload") setMusicButton(false);
});

audio.addEventListener("play", () => setMusicButton(true));

function spotifyEmbedUrl(raw) {
  try {
    const url = new URL(raw);
    if (url.hostname !== "open.spotify.com") return "";
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2 || !["track", "album", "playlist"].includes(parts[0])) return "";
    return `https://open.spotify.com/embed/${parts[0]}/${encodeURIComponent(parts[1])}?utm_source=generator&theme=0`;
  } catch { return ""; }
}

function toggleSpotifyPanel(open, autoplay = false) {
  const panel = $("music-popover");
  const host = $("spotify-player");
  const shouldOpen = typeof open === "boolean" ? open : panel.classList.contains("hidden");
  if (shouldOpen) {
    const embedUrl = spotifyEmbedUrl(state.profile?.musicUrl || "");
    if (!embedUrl) return toast("Add a valid Spotify track, album, or playlist URL in Settings.");
    host.replaceChildren();
    const frame = document.createElement("iframe");
    frame.src = autoplay ? `${embedUrl}&autoplay=1` : embedUrl;
    if (autoplay) {
      spotifyAutoplayPending = true;
      spotifyAutoplayUrl = `${embedUrl}&autoplay=1`;
      bindAutoplayUnlock();
    }
    frame.title = "Spotify music player";
    frame.loading = "lazy";
    frame.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    host.append(frame);
    panel.classList.remove("hidden");
    setMusicButton(true);
  } else {
    spotifyAutoplayPending = false;
    spotifyAutoplayUrl = "";
    panel.classList.add("hidden");
    host.replaceChildren();
    setMusicButton(false);
  }
}

async function toggleMusic() {
  autoplayPending = false;
  const profile = state.profile;
  if (!profile) return;
  if (profile.musicMode === "spotify") {
    toggleSpotifyPanel();
    if (!$("music-popover").classList.contains("hidden")) toast("Spotify player opened. Press play inside the player to start music.");
    return;
  }
  if (!profile.audioBlob && !profile.audioUrl) return toast("Add an audio file in Settings first.");
  if (!audio.paused) {
    stopUploadedAudio(true);
    return;
  }
  if (!audioSource) audioSource = profile.audioBlob ? (audioObjectUrl || (audioObjectUrl = URL.createObjectURL(profile.audioBlob))) : profile.audioUrl;
  if (audio.ended || (Number.isFinite(audio.duration) && audio.currentTime >= audio.duration)) audio.currentTime = 0;
  if (audio.src !== audioSource) audio.src = audioSource;
  try {
    await audio.play();
  } catch {
    setMusicButton(false);
    toast("Playback was blocked by the browser. Tap the music button again.");
  }
}

function applyProfileTheme(profile) {
  // A public profile always owns its theme; the visitor's local setting is never consulted.
  const theme = applyTheme(profile?.theme || "obsidian", { ownerProfile: true });
  asciiPortrait.setTheme(theme);
  return theme;
}

async function renderLoadedProfile(profile, { edit = false } = {}) {
  setProfile(profile);
  applyProfileTheme(profile);
  audio.pause();
  if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
  if (videoObjectUrl) URL.revokeObjectURL(videoObjectUrl);
  audioObjectUrl = profile.audioBlob ? URL.createObjectURL(profile.audioBlob) : "";
  audioSource = audioObjectUrl || profile.audioUrl || "";
  videoObjectUrl = profile.videoBlob ? URL.createObjectURL(profile.videoBlob) : "";
  if (audioSource && audio.src !== audioSource) audio.src = audioSource;
  else if (!audioSource) { audio.removeAttribute("src"); audio.load(); }
  toggleSpotifyPanel(false);
  renderProfile(profile, { videoUrl: videoObjectUrl });
  if (edit) fillEditor(profile);
  asciiPortrait.setRippleEnabled(true);
  const portraitUrls = Array.isArray(profile.asciiPortraits) && profile.asciiPortraits.length
    ? profile.asciiPortraits.slice(0, 3)
    : (profile.asciiPortraitUrl ? [profile.asciiPortraitUrl] : []);
  asciiPortrait.setImages(portraitUrls);
  if (edit) renderAsciiPreviews(portraitUrls);
  attemptProfileAutoplay(profile);
  $("profile-start").classList.remove("is-entering");
  requestAnimationFrame(() => $("profile-start").classList.add("is-entering"));
}

async function refresh() {
  const profile = await backend.getProfile();
  authenticated = true;
  myProfile = profile;
  $("settings-gate").classList.add("hidden");
  $("profile-form").classList.remove("hidden");
  await renderLoadedProfile(profile, { edit: true });
  return profile;
}

async function showPublicProfile(handle) {
  const profile = await backend.getProfile(handle);
  await renderLoadedProfile(profile);
  return profile;
}

async function showHome() {
  if (myProfile) return renderLoadedProfile(myProfile);
  const profiles = await backend.searchProfiles("");
  if (profiles.length) return showPublicProfile(profiles[0].handle);
  await renderLoadedProfile({ name: "Persona CS", handle: "discover", bio: "A space for identity, portraits, links, and the things that make you you.", status: "Open to discovery", theme: "obsidian", links: [], contact: { enabled: false } });
}

function renderSearchResults(profiles) {
  const host = $("search-results");
  host.replaceChildren();
  if (!profiles.length) {
    const empty = document.createElement("p");
    empty.className = "muted small";
    empty.textContent = "No public profiles found yet.";
    host.append(empty);
    return;
  }
  for (const profile of profiles) {
    const link = document.createElement("a");
    link.className = "link-card";
    link.href = `#profile/${encodeURIComponent(profile.handle)}`;
    const name = document.createElement("strong");
    name.textContent = profile.name || "Persona Space";
    const handle = document.createElement("span");
    handle.textContent = ` · @${profile.handle}`;
    link.append(name, handle);
    host.append(link);
  }
}

async function handleRoute(route, handle = "") {
  state.route = route;
  if (route === "settings") {
    try { await refresh(); }
    catch (error) {
      authenticated = false;
      $("settings-gate").classList.remove("hidden");
      $("profile-form").classList.add("hidden");
    }
    return;
  }
  if (route === "profile") {
    try { await showPublicProfile(handle); }
    catch (error) {
      await renderLoadedProfile({ name: "Profile not found", handle: handle || "unknown", bio: "This public profile may have been moved or does not exist.", status: "Unavailable", theme: "obsidian", links: [], contact: { enabled: false } });
      toast(error.message || "Could not load this public profile.");
    }
    return;
  }
  if (route === "search") {
    try { renderSearchResults(await backend.searchProfiles($("search-input").value)); }
    catch (error) { toast(error.message || "Could not load public profiles."); }
    return;
  }
  try { await showHome(); }
  catch (error) {
    await renderLoadedProfile({ name: "Persona CS", handle: "discover", bio: "Public profiles are temporarily unavailable. Try Explore in a moment.", status: "Connecting", theme: "obsidian", links: [], contact: { enabled: false } });
    toast(error.message || "Could not load public profiles.");
  }
}

function bindAutoplayUnlock() {
  if (autoplayUnlockBound) return;
  autoplayUnlockBound = true;
  const unlock = () => {
    if (autoplayPending && audio.paused) {
      audio.play().then(() => { autoplayPending = false; setMusicButton(true); }).catch(() => setMusicButton(false));
    }
    if (spotifyAutoplayPending && spotifyAutoplayUrl && !$("music-popover").classList.contains("hidden")) {
      const frame = $("spotify-player").querySelector("iframe");
      if (frame) frame.src = spotifyAutoplayUrl;
      spotifyAutoplayPending = false;
    }
  };
  ["pointerdown", "touchstart", "keydown"].forEach(type => document.addEventListener(type, unlock, { passive: true }));
}

function attemptProfileAutoplay(profile) {
  autoplayPending = false;
  if (profile?.musicMode === "spotify") {
    if (profile.musicUrl) toggleSpotifyPanel(true, true);
    return;
  }
  if (!profile?.audioUrl && !profile?.audioBlob) return;
  if (!audioSource) return;
  if (audio.src !== audioSource) audio.src = audioSource;
  autoplayPending = true;
  audio.play().then(() => { autoplayPending = false; setMusicButton(true); }).catch(() => {
    // Autoplay is commonly blocked until a gesture. Retry once on the visitor's first gesture.
    setMusicButton(false);
    bindAutoplayUnlock();
  });
}


function bind() {
  let authMode = "sign-in";
  function openAuth(mode = "sign-in") {
    authMode = mode;
    $("auth-heading").textContent = mode === "sign-up" ? "Create your Persona CS account" : "Sign in to Persona CS";
    $("auth-create").textContent = mode === "sign-up" ? "Back to sign in" : "Create account";
    $("auth-password").autocomplete = mode === "sign-up" ? "new-password" : "current-password";
    $("auth-message").textContent = "";
    if (!$("auth-dialog").open) $("auth-dialog").showModal();
  }
  $("auth-form").addEventListener("submit", async event => {
    event.preventDefault();
    const credentials = { email: $("auth-email").value.trim(), password: $("auth-password").value };
    try {
      if (authMode === "sign-up") await backend.signUp(credentials);
      else await backend.signIn(credentials);
      $("auth-dialog").close();
      navigateTo("settings");
      toast(authMode === "sign-up" ? "Account created." : "Signed in.");
    } catch (error) { $("auth-message").textContent = error.message; }
  });
  $("auth-create").addEventListener("click", () => openAuth(authMode === "sign-in" ? "sign-up" : "sign-in"));
  $("settings-sign-in").addEventListener("click", () => openAuth("sign-in"));
  $("settings-sign-up").addEventListener("click", () => openAuth("sign-up"));
  $("sign-out-btn").addEventListener("click", async () => {
    try {
      await backend.signOut();
      authenticated = false;
      myProfile = null;
      $("profile-form").classList.add("hidden");
      $("settings-gate").classList.remove("hidden");
      toast("Signed out.");
    } catch (error) { toast(error.message || "Could not sign out."); }
  });
  navigateTo = initRouter(handleRoute);

  $("profile-form").addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const patch = readEditor(state.profile);
      const saved = await backend.saveProfile(patch);
      setProfile(saved);
      await refresh();
      toast("Profile saved to your account.");
    } catch (error) { toast(error.message || "Could not save the profile."); }
  });

  $("avatar-input").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const nameLabel = $("avatar-file-name");
    if (nameLabel) nameLabel.textContent = file.name;
    try {
      const avatarUrl = await backend.uploadMedia(file, "avatar");
      await backend.saveProfile({ avatarUrl });
      await refresh();
      toast("Profile picture updated.");
    } catch (error) { toast(error.message); }
    event.target.value = "";
  });

  $("ascii-input").addEventListener("change", async event => {
    const files = [...(event.target.files || [])];
    if (!files.length) return;
    const current = Array.isArray(state.profile.asciiPortraits) ? [...state.profile.asciiPortraits] : (state.profile.asciiPortraitUrl ? [state.profile.asciiPortraitUrl] : []);
    const room = Math.max(0, 3 - current.length);
    if (files.length > room) toast(`You can add ${room} more portrait${room === 1 ? "" : "s"}. The maximum is 3.`);
    try {
      for (const file of files.slice(0, room)) current.push(await backend.uploadMedia(file, "ascii"));
      const saved = await backend.saveProfile({ asciiPortraits: current.slice(0, 3), asciiPortraitUrl: current[0] || "" });
      setProfile(saved); await refresh();
      toast("ASCII portraits updated.");
    } catch (error) { toast(error.message || "Could not upload portraits."); }
    event.target.value = "";
  });

  $("ascii-previews").addEventListener("click", async event => {
    const move = event.target.closest("[data-ascii-move]");
    const remove = event.target.closest("[data-ascii-remove]");
    const replace = event.target.closest("[data-ascii-replace]");
    const portraits = Array.isArray(state.profile.asciiPortraits) ? [...state.profile.asciiPortraits] : (state.profile.asciiPortraitUrl ? [state.profile.asciiPortraitUrl] : []);
    try {
      if (move) {
        const [indexText, direction] = move.dataset.asciiMove.split(":");
        const from = Number(indexText), to = direction === "up" ? from - 1 : from + 1;
        if (to >= 0 && to < portraits.length) [portraits[from], portraits[to]] = [portraits[to], portraits[from]];
      } else if (remove) {
        portraits.splice(Number(remove.dataset.asciiRemove), 1);
      } else if (replace) {
        const index = Number(replace.dataset.asciiReplace);
        const picker = document.createElement("input"); picker.type = "file"; picker.accept = "image/png,image/jpeg,image/webp,image/gif";
        picker.addEventListener("change", async () => {
          const file = picker.files?.[0]; if (!file) return;
          try {
            portraits[index] = await backend.uploadMedia(file, "ascii");
            const saved = await backend.saveProfile({ asciiPortraits: portraits.slice(0, 3), asciiPortraitUrl: portraits[0] || "" });
            setProfile(saved); await refresh(); toast("Portrait replaced.");
          } catch (error) { toast(error.message || "Could not replace portrait."); }
        }, { once: true });
        picker.click(); return;
      } else return;
      const saved = await backend.saveProfile({ asciiPortraits: portraits.slice(0, 3), asciiPortraitUrl: portraits[0] || "" });
      setProfile(saved); await refresh();
      toast("Portrait collection updated.");
    } catch (error) { toast(error.message || "Could not update portraits."); }
  });

  $("audio-input").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const nameLabel = $("audio-file-name");
    if (nameLabel) nameLabel.textContent = file.name;
    try {
      const uploaded = await backend.uploadMedia(file, "audio");
      const mediaPatch = uploaded instanceof Blob ? { audioBlob: uploaded, audioUrl: "" } : { audioBlob: null, audioUrl: String(uploaded) };
      const saved = await backend.saveProfile({ ...mediaPatch, musicMode: "upload", musicUrl: "" });
      setProfile(saved);
      await refresh();
      toast("Audio added. Use the music icon beside your name to play it.");
    } catch (error) { toast(error.message); }
    event.target.value = "";
  });

  $("video-input").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const nameLabel = $("video-file-name");
    if (nameLabel) nameLabel.textContent = file.name;
    try {
      const uploaded = await backend.uploadMedia(file, "video");
      const mediaPatch = uploaded instanceof Blob ? { videoBlob: uploaded, videoUrl: "" } : { videoBlob: null, videoUrl: String(uploaded) };
      const saved = await backend.saveProfile(mediaPatch);
      setProfile(saved);
      await refresh();
      toast("Video added. Save the profile after setting any other details.");
    } catch (error) { toast(error.message); }
    event.target.value = "";
  });

  $("remove-avatar-btn").addEventListener("click", async () => {
    const saved = await backend.saveProfile({ avatarUrl: "" });
    setProfile(saved);
    await refresh();
    toast("Profile picture removed.");
  });

  $("remove-audio-btn").addEventListener("click", async () => {
    stopUploadedAudio();
    const saved = await backend.saveProfile({ audioBlob: null, audioUrl: "", musicMode: "upload" });
    setProfile(saved);
    await refresh();
    toast("Audio removed.");
  });

  $("remove-video-btn").addEventListener("click", async () => {
    const saved = await backend.saveProfile({ videoBlob: null, videoUrl: "" });
    setProfile(saved);
    await refresh();
    toast("Video removed.");
  });

  $("music-mode").addEventListener("change", syncMusicFields);
  $("music-toggle").addEventListener("click", toggleMusic);
  $("music-close").addEventListener("click", () => toggleSpotifyPanel(false));

  $("add-link-btn").addEventListener("click", async () => {
    try {
      const next = addLink(state.profile);
      const saved = await backend.saveProfile({ links: next.links });
      setProfile(saved);
      renderEditorLinks(saved.links);
      renderProfile(saved, { videoUrl: videoObjectUrl });
      toast("Link added.");
    } catch (error) { toast(error.message); }
  });

  $("editor-links").addEventListener("click", async event => {
    const button = event.target.closest("[data-remove-link]");
    if (!button) return;
    const links = state.profile.links.filter((_, index) => index !== Number(button.dataset.removeLink));
    const saved = await backend.saveProfile({ links });
    setProfile(saved);
    renderEditorLinks(saved.links);
    renderProfile(saved, { videoUrl: videoObjectUrl });
  });

  $("share-btn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(location.href.split("#")[0] + `#profile/${encodeURIComponent(state.profile.handle)}`);
      toast("Preview address copied.");
    } catch { toast("Clipboard access is unavailable in this browser."); }
  });

  $("search-input").addEventListener("input", async event => {
    try { renderSearchResults(await backend.searchProfiles(event.target.value)); }
    catch (error) { toast(error.message || "Could not search public profiles."); }
  });

  $("theme-input").addEventListener("change", event => { applyTheme(event.target.value, { ownerProfile: true }); asciiPortrait.setTheme(event.target.value); });

  $("clear-btn").addEventListener("click", async () => {
    if (!confirm("Clear your server-stored Persona CS profile and its uploaded media?")) return;
    stopUploadedAudio();
    const profile = await backend.clearProfile();
    setProfile(profile);
    await refresh();
    toast("Profile cleared.");
  });

  const legalDialog = $("legal-dialog");
  function openLegal(tab) {
    $("legal-terms").classList.toggle("hidden", tab !== "terms");
    $("legal-privacy").classList.toggle("hidden", tab !== "privacy");
    $("legal-title").textContent = tab === "terms" ? "Terms of service" : "Privacy policy";
    document.querySelectorAll("[data-legal-tab]").forEach(button => button.classList.toggle("active", button.dataset.legalTab === tab));
    if (!legalDialog.open) legalDialog.showModal();
  }
  document.querySelectorAll("[data-legal]").forEach(button => button.addEventListener("click", () => openLegal(button.dataset.legal)));
  document.querySelectorAll("[data-legal-tab]").forEach(button => button.addEventListener("click", () => openLegal(button.dataset.legalTab)));
  $("legal-close").addEventListener("click", () => legalDialog.close());
  legalDialog.addEventListener("click", event => {
    if (event.target === legalDialog) legalDialog.close();
  });
}

bind();

window.addEventListener("pagehide", () => {
  stopUploadedAudio();
  if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
  if (videoObjectUrl) URL.revokeObjectURL(videoObjectUrl);
  asciiPortrait.destroy();
});
