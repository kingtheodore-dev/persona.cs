import { ApiBackend } from "./services/api-backend.js";
import { state, setProfile } from "./state.js";
import { initRouter } from "./router.js";
import { createAsciiPortrait } from "./ascii.js";
import { renderProfile } from "./profile-view.js";
import { fillEditor, readEditor, addLink, renderEditorLinks, syncMusicFields } from "./editor.js";

const $ = id => document.getElementById(id);
<<<<<<< HEAD
const backend = new ApiBackend({ // Same origin when Express serves the page; the Render API when on GitHub Pages.
  baseUrl: location.hostname.endsWith("github.io") ? "https://persona-cs.onrender.com" : "" });
=======
const backend = new ApiBackend({ baseUrl: "https://persona-cs.onrender.com" });
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
const asciiPortrait = createAsciiPortrait($("ascii-portrait"));
const audio = new Audio();
audio.preload = "none";
let audioObjectUrl = "";
let audioSource = "";
let videoObjectUrl = "";
let toastTimer = 0;
let autoFlowStopped = false;
const autoFlowTimers = [];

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

function toggleSpotifyPanel(open) {
  const panel = $("music-popover");
  const host = $("spotify-player");
  const shouldOpen = typeof open === "boolean" ? open : panel.classList.contains("hidden");
  if (shouldOpen) {
    const embedUrl = spotifyEmbedUrl(state.profile?.musicUrl || "");
    if (!embedUrl) return toast("Add a valid Spotify track, album, or playlist URL in Settings.");
    host.replaceChildren();
    const frame = document.createElement("iframe");
    frame.src = embedUrl;
    frame.title = "Spotify music player";
    frame.loading = "lazy";
    frame.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    host.append(frame);
    panel.classList.remove("hidden");
    setMusicButton(true);
  } else {
    panel.classList.add("hidden");
    host.replaceChildren();
    setMusicButton(false);
  }
}

async function toggleMusic() {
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

async function refresh() {
  const profile = await backend.getProfile();
  setProfile(profile);
  audio.pause();
  if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
  if (videoObjectUrl) URL.revokeObjectURL(videoObjectUrl);
  audioObjectUrl = profile.audioBlob ? URL.createObjectURL(profile.audioBlob) : "";
  audioSource = audioObjectUrl || profile.audioUrl || "";
  videoObjectUrl = profile.videoBlob ? URL.createObjectURL(profile.videoBlob) : "";
  if (audioSource && audio.src !== audioSource) {
    audio.src = audioSource;
  } else if (!audioSource) {
    audio.removeAttribute("src");
    audio.load();
  }
  toggleSpotifyPanel(false);
  renderProfile(profile, { videoUrl: videoObjectUrl });
  fillEditor(profile);
  document.documentElement.dataset.theme = profile.theme || "obsidian";
  asciiPortrait.setRippleEnabled(false);
  const portraitUrl = profile.asciiPortraitUrl
    ? new URL(profile.asciiPortraitUrl, `${backend.baseUrl}/`).href
    : "";
  asciiPortrait.setImage(portraitUrl);
  $("profile-start").classList.remove("is-entering");
  requestAnimationFrame(() => $("profile-start").classList.add("is-entering"));
}

function stopAutoFlow() {
  autoFlowStopped = true;
  while (autoFlowTimers.length) clearTimeout(autoFlowTimers.pop());
}

function startAutoFlow() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const portrait = $("portrait-section");
  const video = $("video-section");
  if (portrait.classList.contains("hidden")) return;
  autoFlowStopped = false;
  autoFlowTimers.push(setTimeout(() => {
    if (!autoFlowStopped && document.visibilityState === "visible" && document.body.dataset.route === "home") {
      portrait.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, 2600));
  if (!video.classList.contains("hidden")) {
    autoFlowTimers.push(setTimeout(() => {
      if (!autoFlowStopped && document.visibilityState === "visible" && document.body.dataset.route === "home") {
        video.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 11200));
  }
}

function bindAutoFlowCancellation() {
  ["wheel", "touchstart", "pointerdown"].forEach(type => document.addEventListener(type, stopAutoFlow, { passive: true, once: true }));
  document.addEventListener("keydown", event => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) stopAutoFlow();
  });
}

function bind() {
  let authMode = "sign-in";
  $("auth-form").addEventListener("submit", async event => {
    event.preventDefault();
    const credentials = { email: $("auth-email").value.trim(), password: $("auth-password").value };
<<<<<<< HEAD
    const submit = event.submitter;
    if (submit) submit.disabled = true;
    $("auth-message").textContent = "Working…";
    try {
      if (authMode === "sign-up") await backend.signUp(credentials);
      else await backend.signIn(credentials);
    } catch (error) {
      $("auth-message").textContent = error.message;
      if (submit) submit.disabled = false;
      return;
    }
    try {
      await refresh();
      $("auth-dialog").close();
      $("auth-message").textContent = "";
      toast(authMode === "sign-up" ? "Account created." : "Signed in.");
    } catch (error) {
      $("auth-message").textContent = error.status === 401
        ? "Your password was accepted, but the browser did not keep the session cookie. Open https://persona-cs.onrender.com directly, or allow cross-site cookies."
        : `Signed in, but your profile could not load: ${error.message}`;
    } finally {
      if (submit) submit.disabled = false;
    }
=======
    try {
      if (authMode === "sign-up") await backend.signUp(credentials);
      else await backend.signIn(credentials);
      await refresh();
      $("auth-dialog").close();
      toast(authMode === "sign-up" ? "Account created." : "Signed in.");
    } catch (error) { $("auth-message").textContent = error.message; }
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
  });
  $("auth-create").addEventListener("click", () => {
    authMode = authMode === "sign-in" ? "sign-up" : "sign-in";
    $("auth-heading").textContent = authMode === "sign-up" ? "Create your Persona CS account" : "Sign in to Persona CS";
    $("auth-create").textContent = authMode === "sign-up" ? "Back to sign in" : "Create account";
    $("auth-password").autocomplete = authMode === "sign-up" ? "new-password" : "current-password";
    $("auth-message").textContent = "";
  });
<<<<<<< HEAD
  $("handle-input").addEventListener("input", event => {
    event.target.value = event.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "");
  });
=======
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
  initRouter(route => {
    state.route = route;
    if (route !== "home") stopAutoFlow();
  });
  bindAutoFlowCancellation();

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
    const file = event.target.files?.[0];
    if (!file) return;
    const nameLabel = $("ascii-file-name");
    if (nameLabel) nameLabel.textContent = file.name;
    try {
      const asciiPortraitUrl = await backend.uploadMedia(file, "ascii");
      await backend.saveProfile({ asciiPortraitUrl });
      await refresh();
      toast("ASCII portrait source updated.");
    } catch (error) { toast(error.message); }
    event.target.value = "";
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

  $("remove-ascii-btn").addEventListener("click", async () => {
    const saved = await backend.saveProfile({ asciiPortraitUrl: "" });
    setProfile(saved);
    await refresh();
    toast("ASCII portrait image removed.");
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
    const results = await backend.searchProfiles(event.target.value);
    const host = $("search-results");
    host.replaceChildren();
    for (const profile of results) {
      const element = document.createElement("div");
      element.className = "link-card";
      element.textContent = `${profile.name} · @${profile.handle}`;
      host.append(element);
    }
  });

  $("theme-input").addEventListener("change", event => { document.documentElement.dataset.theme = event.target.value; });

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
try {
  await refresh();
  if (state.route === "home") startAutoFlow();
} catch (error) {
<<<<<<< HEAD
  $("auth-message").textContent = error.status === 401 ? "" : error.message;
=======
  $("auth-message").textContent = error.message || "Sign in to load your profile.";
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
  if (!$("auth-dialog").open) $("auth-dialog").showModal();
}

window.addEventListener("pagehide", () => {
  stopUploadedAudio();
  if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
  if (videoObjectUrl) URL.revokeObjectURL(videoObjectUrl);
  asciiPortrait.destroy();
});
