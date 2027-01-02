# Persona CS

## Run the server-backed application

1. Provision PostgreSQL and run `server/schema.sql`.
2. Copy `.env.example` to `.env` and configure `DATABASE_URL`, a random `JWT_SECRET` (at least 32 characters), `FRONTEND_ORIGIN=https://kingtheodore-dev.github.io`, and `PUBLIC_BASE_URL=https://persona-cs.onrender.com`. Production session cookies use `SameSite=None; Secure` so credentialed GitHub Pages-to-Render requests can carry the login session.
3. Run `npm install`, then `npm start`. The existing Render start command remains `node server/index.js` (also exposed as `npm start`).
4. Deploy this folder as a Node Web Service with build command `npm install` and start command `npm start`. Attach persistent storage for `uploads/` and set `MEDIA_DIR` to its mount path.

Profile data and theme selections are stored in PostgreSQL. Uploaded media is stored on the server filesystem. Public profiles and Explore remain readable without sign-in; sign-in is required only for profile management and media uploads.

## Frontend modules

- `js/themes.js` owns theme presets, profile-owner theme resolution/application, theme palette selection, and Baby Whale atmosphere decorations.
- `js/ascii-portraits.js` owns the multi-portrait collection, three-item cap, 1.4-second rotation, 3D transitions, and public portrait controls.
- `js/ascii.js` is the low-level ASCII character renderer, including per-theme palettes and pointer/touch ripple distortion.

Existing themes remain available. New choices are Baby Whale, Aurora Dream, and Cherry Blossom. Each public profile renders its own saved theme rather than the visitor's preferences. A profile can store up to three portrait image URLs; the legacy `asciiPortraitUrl` field remains supported.

## Music behavior

Uploaded profile audio attempts autoplay on profile load. If the browser blocks autoplay, the app retries on the visitor's first interaction. The visible music control pauses and resumes uploaded audio. Spotify profiles open an autoplay-enabled embedded player with Spotify's own playback controls; browser policy may still require a tap inside the embed.

See `docs/production-backend-plan.md` for deployment and hardening notes.
