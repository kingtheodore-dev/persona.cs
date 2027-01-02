# Persona CS

## Run locally

1. Install Node.js 20 or newer.
2. Create a PostgreSQL database and run `server/schema.sql`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL` and a random `JWT_SECRET`.
4. Run `npm install`.
5. Run `npm start`.
6. Open `http://localhost:3000`.

## Production deployment: GitHub Pages + Render

The frontend is published at:

- `https://kingtheodore-dev.github.io/persona.cs/`

The API is hosted at:

- `https://persona-cs.onrender.com`

The frontend's API base URL is configured in `js/app.js`. It currently points to the Render service, so authentication POST requests are not supposed to go to GitHub Pages.

### Render Web Service settings

In the Render service for `persona-cs`, verify:

- **Service type:** Web Service (not Static Site)
- **Repository:** `kingtheodore-dev/persona.cs`
- **Branch:** `main`
- **Root Directory:** leave blank (the GitHub repository has `package.json` and `server/` at its root)
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment:** `NODE_ENV=production`

Set these environment variables in Render:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | The PostgreSQL connection string from the Render database |
| `JWT_SECRET` | A unique random secret of at least 32 characters |
| `FRONTEND_ORIGIN` | `https://kingtheodore-dev.github.io` |
| `PUBLIC_BASE_URL` | `https://persona-cs.onrender.com` |
| `MEDIA_DIR` | The mount path of the persistent disk, if attached |
| `PG_SSL` | `true` if the selected PostgreSQL connection requires TLS; otherwise `false` |

**Important:** `FRONTEND_ORIGIN` is an origin, not a page URL. Do not add `/persona.cs/` to it. Browsers send the origin `https://kingtheodore-dev.github.io`.

Run `server/schema.sql` once against the production PostgreSQL database before testing sign-up. Do not put `DATABASE_URL` or `JWT_SECRET` in GitHub Pages, frontend JavaScript, or a committed file.

### Why the cookie settings matter

GitHub Pages (`github.io`) and Render (`onrender.com`) are different sites. The production `persona_session` cookie must therefore be `SameSite=None; Secure; HttpOnly`. The frontend request already uses `credentials: "include"`, and the server must return the exact allowed CORS origin together with `Access-Control-Allow-Credentials: true`.

Some browsers or privacy settings block third-party cookies regardless of these settings. If that occurs, the durable solution is to put the frontend and API behind the same custom site/domain (for example, proxy `/api` through a same-site host), rather than weakening cookie security.

## Verify the deployment

Open:

`https://persona-cs.onrender.com/api/health`

Expected response:

```json
{"ok":true,"service":"persona-cs-api","database":"connected"}
```

Then open the frontend, create an account with an email and password of at least 8 characters, and sign in.

If the browser still reports an error, inspect DevTools → Network:

- `POST https://persona-cs.onrender.com/api/auth/sign-in`
- `POST https://persona-cs.onrender.com/api/auth/sign-up`

The request must not target `kingtheodore-dev.github.io`. An HTTP 405 from a GitHub Pages URL means the request went to the wrong host or a stale frontend bundle is deployed. An HTTP 404 from Render usually means the running Render service does not contain the matching Express route or is using the wrong service/root directory. A 401 from `GET /api/me/profile` after sign-in usually indicates the browser did not retain/send the session cookie.

## Storage notes

Profile JSON is stored in PostgreSQL. Uploaded media is stored under `MEDIA_DIR`; use a persistent disk/volume for production because an ephemeral filesystem can lose uploads on restart or redeploy.

See `docs/production-backend-plan.md` for additional production hardening notes.


## Public browsing and themes

Home, Explore, and individual `#profile/<username>` pages use the public profile API and do not require an account. Authentication is requested only from Settings when a visitor chooses to create or manage their own profile. Profile writes and media uploads remain protected by the server session. The Baby Whale theme is available in Appearance and is accepted by the backend profile validator.

### ASCII portrait rotation
Profile settings accept up to three ASCII portrait images. When more than one is present, the portrait renderer rotates between them every 1.4 seconds with a 3D flip transition. Visitors can tap or click the portrait to create water-ripple distortions in the character field. This animation runs in the browser without reloading the page. The previous `asciiPortraitUrl` field remains supported for existing profiles.
