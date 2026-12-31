import { BackendAdapter } from "./backend.js";

export class ApiBackend extends BackendAdapter {
  constructor({ baseUrl = "" } = {}) {
    super();
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async request(path, options = {}) {
    const isForm = options.body instanceof FormData;
    const response = await fetch(`${this.baseUrl}/api${path}`, {
      ...options,
      credentials: "include",
      headers: { ...(isForm ? {} : { "Content-Type": "application/json" }), ...(options.headers || {}) }
    });
    if (!response.ok) {
      let message = `API request failed (${response.status}).`;
      try { message = (await response.json()).message || message; } catch {}
      throw new Error(message);
    }
    return response.status === 204 ? null : response.json();
  }

  getProfile(handle) {
    return this.request(handle ? `/profiles/${encodeURIComponent(handle.replace(/^@/, ""))}` : "/me/profile");
  }
  saveProfile(profile) {
    return this.request("/me/profile", { method: "PUT", body: JSON.stringify(profile) });
  }
  async clearProfile() {
    await this.request("/me/profile", { method: "DELETE" });
    return this.getProfile();
  }
  searchProfiles(query) {
    return this.request(`/profiles?q=${encodeURIComponent(query || "")}`);
  }
  async uploadMedia(file, kind) {
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);
    const result = await this.request("/me/media", { method: "POST", body });
    return result.publicUrl;
  }
  signIn(credentials) {
    return this.request("/auth/sign-in", { method: "POST", body: JSON.stringify(credentials) });
  }
  signUp(credentials) {
    return this.request("/auth/sign-up", { method: "POST", body: JSON.stringify(credentials) });
  }
  signOut() {
    return this.request("/auth/sign-out", { method: "POST" });
  }
}
