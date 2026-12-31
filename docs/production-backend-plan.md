# Production backend deployment

Persona CS is configured as a static GitHub Pages frontend calling a Node/Express API on Render. Email/password credentials are sent as JSON; the backend hashes passwords with bcrypt and issues the `persona_session` HTTP-only cookie.

## Exact deployment values

- GitHub repository: `kingtheodore-dev/persona.cs`
- Branch: `main`
- Frontend: `https://kingtheodore-dev.github.io/persona.cs/`
- Browser origin (CORS value): `https://kingtheodore-dev.github.io`
- Render API: `https://persona-cs.onrender.com`
- Render service type: Web Service
- Render root directory: blank (repo root)
- Build: `npm install`
- Start: `npm start`
- Health check: `/api/health`

Configure `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_ORIGIN`, `PUBLIC_BASE_URL`, `MEDIA_DIR`, and `PG_SSL` in Render's environment settings. Use the Render PostgreSQL connection string; select `PG_SSL=true` if that connection requires TLS.

## Authentication request contract

- `POST /api/auth/sign-up` with `{ "email": "...", "password": "..." }`
- `POST /api/auth/sign-in` with `{ "email": "...", "password": "..." }`
- `POST /api/auth/sign-out`

The frontend API adapter uses `credentials: "include"` and the absolute Render base URL. The Express routes read `req.body.email` and `req.body.password`.

## Cross-site cookie and CORS

The GitHub Pages and Render hostnames are cross-site. In production, `persona_session` is configured with `SameSite=None; Secure; HttpOnly`. CORS must allow exactly `https://kingtheodore-dev.github.io` and `credentials: true`. Do not include the `/persona.cs/` path in `FRONTEND_ORIGIN`, because an HTTP Origin header never contains a path.

If browser privacy controls block third-party cookies, use a same-site reverse proxy/custom domain for the API. `SameSite=None` is necessary for this split-host setup but cannot override browser-wide third-party-cookie blocking.

## Diagnosis of the original HTTP 405

The uploaded frontend already used `https://persona-cs.onrender.com` as its API base URL, and its POST paths and `{ email, password }` body matched the Express routes. Therefore, the ZIP does not establish that the frontend was sending the authentication request to GitHub Pages. A 405 can only be attributed conclusively by inspecting the failed request's **Request URL** and Render deployment/runtime configuration.

The Render health endpoint added in this revision (`GET /api/health`) checks database connectivity and is suitable for Render's health-check setting. The API adapter now includes the request method and full target URL in non-2xx errors, making a wrong host or stale service easier to identify.

## Remaining production work

This is not a complete security audit. Before broad public launch, add rate limiting, email verification, password reset, account deletion, CSRF review, file-content inspection, upload quotas, media cleanup, backups, privacy/visibility controls, and automated auth/media tests.
