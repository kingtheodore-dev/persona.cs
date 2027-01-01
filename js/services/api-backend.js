import { BackendAdapter } from "./backend.js";

export class ApiBackend extends BackendAdapter {
  constructor({ baseUrl = "" } = {}) {
    super();
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async request(path, options = {}) {
    const isForm = options.body instanceof FormData;
    const method = (options.method || "GET").toUpperCase();
    const url = `${this.baseUrl}/api${path}`;
    let response;
    try {
      response = await fetch(url, {
        ...options,
        credentials: "include",
        headers: {
          ...(isForm ? {} : { "Content-Type": "application/json" }),
          ...(options.headers || {})
        }
      });
    } catch (error) {
      throw new Error(
        `Could not reach Persona CS API at ${url}. Check the Render service, CORS allowlist, and network connection. ${error.message || ""}`.trim()
      );
    }

    if (!response.ok) {
      let detail = "";
      const contentType = response.headers.get("content-type") || "";
      try {
        if (contentType.includes("application/json")) {
          detail = (await response.json()).message || "";
        } else {
          detail = (await response.text()).replace(/\\s+/g, " ").slice(0, 180);
        }
      } catch {}
<<<<<<< HEAD
      console.error(`${method} ${url} -> ${response.status}`, detail);
      const error = new Error(detail || `Request failed (HTTP ${response.status}).`);
      error.status = response.status;
      throw error;
=======
      const suffix = detail ? ` ${detail}` : "";
      throw new Error(
        `Persona CS API returned HTTP ${response.status} for ${method} ${url}.${suffix}`
      );
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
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
