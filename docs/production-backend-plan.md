# Persona CS server deployment

Persona CS now uses the authenticated API adapter (`js/services/api-backend.js`). Browser persistence is not used. Profile JSON is stored in PostgreSQL and uploaded media is stored on the server filesystem under `uploads/<user-id>/`.

## Requirements

- Node.js 20+
- PostgreSQL 14+
- A persistent disk/volume for the `uploads/` directory (ephemeral hosting filesystems will lose uploaded media on redeploy/restart)
- HTTPS in production

## Configure

1. Create a PostgreSQL database.
2. Run `server/schema.sql` against it.
3. Copy `.env.example` to `.env` and set `DATABASE_URL`, a random `JWT_SECRET` (at least 32 characters), `FRONTEND_ORIGIN`, and `PUBLIC_BASE_URL`.
4. Install dependencies with `npm install`.
5. Start with `npm start`.
6. The Node server serves `index.html`, `styles.css`, and `/js/*` as well as the API. On Render, create a Web Service with build command `npm install` and start command `npm start`; attach a persistent disk and set `MEDIA_DIR` to its mount path. Provision managed PostgreSQL and set `DATABASE_URL`. Keep the frontend and API on the same origin where possible.

## API

- `POST /api/auth/sign-up` and `/api/auth/sign-in` issue an HTTP-only session cookie.
- `POST /api/auth/sign-out` clears it.
- `GET /api/me/profile`, `PUT /api/me/profile`, `DELETE /api/me/profile`
- `GET /api/profiles/:handle`, `GET /api/profiles?q=...`
- `POST /api/me/media` accepts multipart `file` and `kind` (`avatar`, `ascii`, `audio`, `video`).

The included settings dialog supports sign-in and account creation. Session cookies are HTTP-only; no token is stored in localStorage/sessionStorage.

## Production hardening still required

- Put a reverse proxy/CDN in front of uploads and add file-content/MIME inspection, malware scanning, per-user quotas, rate limits, and media lifecycle cleanup.
- Configure backup/restore for PostgreSQL and persistent media storage.
- Add email verification, password reset, account deletion, CSRF protections appropriate to your deployment topology, and abuse reporting.
- If frontend and API are on different sites, configure cookie `SameSite=None; Secure` and a strict explicit CORS allowlist; use HTTPS.
- Public profile search currently returns profiles without a visibility setting. Add visibility controls and privacy policy before public launch.
- Add tests for auth, handle uniqueness, media validation, authorization, and backup recovery.

Do not put database passwords or JWT secrets in frontend JavaScript.
