# Persona CS

## Run the server-backed application

1. Provision PostgreSQL and run `server/schema.sql`.
2. Copy `.env.example` to `.env` and configure the database, JWT secret, frontend origin, and public API URL.
3. Run `npm install`, then `npm start`.
4. Deploy this folder as a Node Web Service (`npm install` / `npm start`). The server serves the frontend and API from the same origin. Attach persistent storage for the `uploads/` directory.

The frontend now uses the server API. Profile data is stored in PostgreSQL; uploaded media is stored on persistent server disk. There is no localStorage or IndexedDB profile persistence.

See `docs/production-backend-plan.md` for deployment and hardening notes.
