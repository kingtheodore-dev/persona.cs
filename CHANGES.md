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


## Public browsing, Baby Whale, and portrait rendering
- Public Home and Explore views now load published profiles without opening the authentication dialog.
- Added direct `#profile/<username>` routing for shareable public profile pages.
- Settings now contains the sign-in/sign-up gate; profile editing and media upload remain behind authenticated API routes. Privacy copy now clearly distinguishes public profile reads from authenticated write actions.
- Added the animated Baby Whale theme with a shifting pink/magenta/purple/blue background, floating whale silhouette, Dipper constellation, and twinkling stars.
- Refined ASCII portrait sampling with higher-resolution responsive sampling, high-quality image smoothing, contrast and edge detail enhancement, and CORS-aware image loading.

## Complete portrait rotation update
- Added support for up to three ASCII portrait source images per profile, with the legacy single-portrait field retained for backward compatibility.
- Portraits rotate automatically every 1.4 seconds using a full 3D Y-axis flip transition; portrait changes do not reload the page.
- Re-enabled interactive water-ripple distortion on the ASCII characters for pointer/touch interaction.
- Removed the automatic Home-page scroll sequence so the page no longer moves on a timer while visitors are browsing.
