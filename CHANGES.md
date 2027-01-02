# Persona CS v2 — targeted frontend and server update

## What changed

- Removed the entire ambient canvas layer and its animation module. The Home portrait now runs only `js/ascii.js`.
- Removed the complete Ink-Wash Atmosphere settings section and all dragon/smoke/creature/ripple settings state and rendering references.
- Replaced the four visible native file controls with themed custom media-picker triggers. The native file inputs remain present, keyboard accessible, and use image/audio/video `accept` filters without `capture`.
- Kept existing image previews and added persistent selected-filename labels for all four upload controls.
- Replaced the IndexedDB/localStorage preview adapter with an authenticated API adapter using HTTP-only session cookies.
- Added a Node/Express API, PostgreSQL schema, account sign-up/sign-in, profile read/update/clear/search endpoints, and server-side media upload storage.
- Added a simple account dialog and updated the storage/terms/privacy copy.
- Kept the existing themes, including Spooky, and the existing profile editor fields and media behavior.

## Why the snake/dragon remained

The old overlay lived in `js/ambient-effects.js`, on a separate `#ambient-canvas` above the ASCII canvas. The assembly animation called `drawIntro()`, which called `drawDragonAt()` directly. That intro drawing path did not check the `settings.dragon` flag; the flag was checked only by the later ambient `drawDragon()` loop. On top of that, the profile editor's save path wrote `dragon: true` unconditionally, and the app's refresh path defaulted the setting to enabled. Therefore toggling the control off could not reliably suppress the intro trail. The fix removes the overlay canvas and module entirely rather than merely changing the toggle.

## Server setup

1. Provision PostgreSQL.
2. Run `server/schema.sql`.
3. Copy `.env.example` to `.env` and configure `DATABASE_URL`, `JWT_SECRET`, and `PUBLIC_BASE_URL`.
4. Run `npm install` and `npm start`.
5. On Render, attach a persistent disk and set `MEDIA_DIR` to its mount path. PostgreSQL and the media volume must both be persistent.

## Important deployment note

This is a server-ready starter, not a fully hardened public service. Before launch, add file-content inspection/malware scanning, per-account upload quotas, media replacement cleanup, rate limits, password reset/email verification, account deletion, backups, and a reviewed privacy/terms policy. Do not use an ephemeral filesystem for uploaded media.


## Public profile theme consistency
- Public profile rendering now explicitly applies the theme stored on the profile returned by the API, with a safe fallback for unknown theme values.
- A visitor's own theme is never used to style another person's public profile. Opening Settings loads the signed-in owner's profile and theme separately.
- Added direct public `#profile/<handle>` routing and a Settings-only sign-in/sign-up gate while preserving the existing Express/PostgreSQL backend and authenticated write endpoints.
