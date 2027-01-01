import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import pg from "pg";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
<<<<<<< HEAD
=======
import { createClient } from "@supabase/supabase-js";
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const mediaRoot = path.resolve(process.env.MEDIA_DIR || path.join(root, "uploads"));
fs.mkdirSync(mediaRoot, { recursive: true });
<<<<<<< HEAD
=======
const supabase = createClient(
  process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY
);

>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PG_SSL === "true" ? { rejectUnauthorized: false } : undefined });
const app = express();
pool.on("error", error => console.error("Unexpected PostgreSQL pool error:", error));
const port = Number(process.env.PORT || 3000);
const jwtSecret = process.env.JWT_SECRET;
const frontendOrigin = process.env.FRONTEND_ORIGIN;

if (!process.env.DATABASE_URL || !jwtSecret || jwtSecret.length < 32) {
  throw new Error("Set DATABASE_URL and a JWT_SECRET of at least 32 characters in the server environment.");
}

app.disable("x-powered-by");
app.set("trust proxy", 1);
const allowedOrigins = frontendOrigin
  ? frontendOrigin.split(",").map(v => v.trim().replace(/\/$/, "")).filter(Boolean)
  : [];
if (!allowedOrigins.includes("https://kingtheodore-dev.github.io")) {
  console.warn("FRONTEND_ORIGIN does not include https://kingtheodore-dev.github.io; GitHub Pages browser requests will be blocked by CORS.");
}
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", "data:", "blob:", "https:"], mediaSrc: ["'self'", "blob:", "https:"],
    frameSrc: ["https://open.spotify.com", "https://www.youtube-nocookie.com", "https://player.vimeo.com"],
    connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'self'"]
  } }
}));
// GitHub Pages and Render are different sites. Allow the exact GitHub Pages
// origin and credentials so the browser can send/receive persona_session.
app.use(cors({
  origin(origin, callback) {
    // Same-origin/server-to-server requests may have no Origin header.
    if (!origin) return callback(null, true);
    return callback(null, allowedOrigins.includes(origin) ? origin : false);
  },
  credentials: true,
  methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
  optionsSuccessStatus: 204
}));
app.use((req, res, next) => {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method) || !req.path.startsWith("/api/")) return next();
  const origin = req.get("origin");
  if (origin) {
    const ownOrigin = `${req.protocol}://${req.get("host")}`;
    if (origin !== ownOrigin && !allowedOrigins.includes(origin)) return res.status(403).json({ message: "Request origin is not allowed." });
  }
  next();
});
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(mediaRoot, { fallthrough: false, maxAge: "7d", immutable: true }));
// Serve only the public frontend assets; never expose server/, .env, or database files.
app.get("/", (_req, res) => res.sendFile(path.join(root, "index.html")));
app.use("/js", express.static(path.join(root, "js"), { dotfiles: "deny" }));
app.get("/styles.css", (_req, res) => res.sendFile(path.join(root, "styles.css")));

// Configure this as Render's health-check path. It verifies PostgreSQL too.
app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "persona-cs-api", database: "connected" });
  } catch (error) {
    console.error("Health check database failure:", error);
    res.status(503).json({ ok: false, service: "persona-cs-api", database: "unavailable" });
  }
});

const isProduction = process.env.NODE_ENV === "production";
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  // GitHub Pages (github.io) and Render (onrender.com) are cross-site.
  // SameSite=None is required for credentialed fetch() cookies between them.
  sameSite: isProduction ? "none" : "lax",
  path: "/"
};
const defaults = {
  name: "Persona Space", handle: "persona", bio: "A small space for your identity, links, and interests.",
  status: "Available", theme: "obsidian", contact: { enabled: false, type: "instagram", value: "" },
  links: [], avatarUrl: "", asciiPortraitUrl: "", featureDescription: "", videoUrl: "",
  musicMode: "upload", musicVisualStyle: "vinyl", musicUrl: "", audioUrl: ""
};

<<<<<<< HEAD
const USERNAME_PATTERN = /^[a-z0-9_-]{2,24}$/;
const randomHandle = () => `user_${crypto.randomBytes(5).toString("hex")}`;

// Creates the user's profile with an unused random handle. Safe to call twice.
async function ensureProfile(db, userId) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const handle = randomHandle();
    await db.query(
      "INSERT INTO public.profiles(user_id,handle,data) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      [userId, handle, { ...defaults, handle }]
    );
    const row = (await db.query("SELECT handle,data,updated_at FROM public.profiles WHERE user_id=$1", [userId])).rows[0];
    if (row) return row;
  }
  throw new Error("Could not generate a unique username.");
}

=======
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id, email: user.email }, jwtSecret, { expiresIn: "14d" });
  res.cookie("persona_session", token, { ...cookieOptions, maxAge: 14 * 24 * 60 * 60 * 1000 });
}
function auth(req, res, next) {
  try {
    const token = req.cookies.persona_session;
    if (!token) return res.status(401).json({ message: "Sign in to access your profile." });
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch { return res.status(401).json({ message: "Your session expired. Please sign in again." }); }
}
function publicProfile(row) {
  if (!row) return null;
  const { password_hash, ...safe } = row;
  return { ...defaults, ...(safe.data || {}), handle: safe.handle, updatedAt: safe.updated_at };
}
function cleanProfile(input, existing = {}) {
  const data = { ...defaults, ...existing, ...input };
  delete data.id; delete data.user_id; delete data.password_hash;
  delete data.audioBlob; delete data.videoBlob;
<<<<<<< HEAD
  data.handle = String(data.handle || "").replace(/^@/, "");
=======
  data.handle = String(data.handle || "").replace(/^@/, "").trim();
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
  data.name = String(data.name || "Persona Space").slice(0, 60);
  data.bio = String(data.bio || "").slice(0, 240);
  data.featureDescription = String(data.featureDescription || "").slice(0, 6000);
  data.status = String(data.status || "Available").slice(0, 40);
  data.links = Array.isArray(data.links) ? data.links.slice(0, 30).map(({ title, url, id }) => ({ id: String(id || crypto.randomUUID()), title: String(title || "").slice(0, 80), url: String(url || "") })) : [];
<<<<<<< HEAD
  if (!USERNAME_PATTERN.test(data.handle)) throw Object.assign(new Error("Username must be 2–24 lowercase letters, numbers, underscores, or hyphens, with no spaces."), { status: 400 });
=======
  if (!/^[A-Za-z0-9_-]{2,24}$/.test(data.handle)) throw Object.assign(new Error("Username must be 2–24 letters, numbers, underscores, or hyphens."), { status: 400 });
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
  if (!["obsidian","midnight","paper","soft-strawberry","hacker","r6","spooky"].includes(data.theme)) data.theme = "obsidian";
  return data;
}

app.post("/api/auth/sign-up", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return res.status(400).json({ message: "Enter a valid email and a password of at least 8 characters." });
    const hash = await bcrypt.hash(password, 12);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
<<<<<<< HEAD
      const user = (await client.query(
        "INSERT INTO public.users (email, password_hash) VALUES ($1, $2) RETURNING id, email",
        [email, hash]
      )).rows[0];
      await ensureProfile(client, user.id);
      await client.query("COMMIT");
      issueSession(res, user);
      res.status(201).json({ user: { id: user.id, email: user.email } });
    } catch (e) {
      await client.query("ROLLBACK");
      if (e.code === "23505" && e.table === "users" && e.constraint?.includes("email")) {
        return res.status(409).json({ message: "An account with this email already exists. Sign in instead." });
      }
      throw e; // anything else is a real fault: let the error handler log it
    }
=======
      const user = (
  await client.query(
    `INSERT INTO public.users (email, password_hash) VALUES ($1, $2) RETURNING id, email`,
    [email, hash]
  )
).rows[0];

      const baseHandle = email.split("@")[0].replace(/[^A-Za-z0-9_-]/g, "").slice(0, 14) || "persona";
      const profile = { ...defaults, handle: `${baseHandle}_${user.id.slice(0, 7)}` };await client.query("INSERT INTO public.profiles(user_id,handle,data) VALUES($1,$2,$3)", [user.id, profile.handle, profile]);await client.query("COMMIT");
       baseHandle = email.split("@")[0].replace(/[^A-Za-z0-9_-]/g, "").slice(0, 14) || "persona";
       profile = { ...defaults, handle: `${baseHandle}_${user.id.slice(0, 7)}` };
      await client.query("INSERT INTO public.profiles (user_id,handle,data) VALUES($1,$2,$3)", [user.id, profile.handle, profile]);
      await client.query("COMMIT"); issueSession(res, user);
      res.status(201).json({ user: { id: user.id, email: user.email } });
    } catch (e) { await client.query("ROLLBACK"); if (e.code === "23505") return res.status(409).json({ message: "That email or generated username is already registered. Contact support to choose a username after signing in." }); throw e; }
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
    finally { client.release(); }
  } catch (e) { next(e); }
});
app.post("/api/auth/sign-in", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
<<<<<<< HEAD
    const user = (await pool.query("SELECT id,email,password_hash FROM public.users WHERE lower(email)=$1", [email])).rows[0];
    if (!user?.password_hash || !await bcrypt.compare(String(req.body.password || ""), user.password_hash)) return res.status(401).json({ message: "Email or password is incorrect." });
=======
    const user = (await pool.query("SELECT id,email,password_hash FROM users WHERE email=$1", [email])).rows[0];
    if (!user || !await bcrypt.compare(String(req.body.password || ""), user.password_hash)) return res.status(401).json({ message: "Email or password is incorrect." });
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
    issueSession(res, user);
    res.json({ user: { id: user.id, email: user.email } });
  } catch (e) { next(e); }
});
app.post("/api/auth/sign-out", (_req, res) => { res.clearCookie("persona_session", cookieOptions); res.status(204).end(); });
app.get("/api/me/profile", auth, async (req, res, next) => {
  try {
    let row = (await pool.query("SELECT handle,data,updated_at FROM profiles WHERE user_id=$1", [req.user.sub])).rows[0];
<<<<<<< HEAD
    if (!row) row = await ensureProfile(pool, req.user.sub);
=======
    if (!row) {
      const profile = { ...defaults, handle: `user${req.user.sub.slice(0, 8)}` };
      row = (await pool.query("INSERT INTO profiles(user_id,handle,data) VALUES($1,$2,$3) RETURNING handle,data,updated_at", [req.user.sub, profile.handle, profile])).rows[0];
    }
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
    res.json(publicProfile(row));
  } catch (e) { next(e); }
});
app.put("/api/me/profile", auth, async (req, res, next) => {
  try {
    const current = (await pool.query("SELECT handle,data FROM profiles WHERE user_id=$1", [req.user.sub])).rows[0];
<<<<<<< HEAD
    const data = cleanProfile(req.body, { ...(current?.data || {}), handle: current?.handle });
=======
    const data = cleanProfile(req.body, current?.data || {});
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
    const result = await pool.query("UPDATE profiles SET handle=$2,data=$3,updated_at=now() WHERE user_id=$1 RETURNING handle,data,updated_at", [req.user.sub, data.handle, data]);
    res.json(publicProfile(result.rows[0]));
  } catch (e) { if (e.code === "23505") return res.status(409).json({ message: "That username is already taken." }); next(e); }
});
app.delete("/api/me/profile", auth, async (req, res, next) => {
  try {
<<<<<<< HEAD
    const profile = { ...defaults, handle: randomHandle() };
=======
    const profile = { ...defaults, handle: `user${req.user.sub.slice(0, 8)}` };
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
    await pool.query("UPDATE profiles SET handle=$2,data=$3,updated_at=now() WHERE user_id=$1", [req.user.sub, profile.handle, profile]);
    await pool.query("DELETE FROM media_assets WHERE user_id=$1", [req.user.sub]);
    const dir = path.join(mediaRoot, req.user.sub);
    fs.rmSync(dir, { recursive: true, force: true });
    res.json(profile);
  } catch (e) { next(e); }
});
app.get("/api/profiles", async (req, res, next) => {
  try {
    const q = `%${String(req.query.q || "").slice(0, 80).replace(/[\\%_]/g, "\\$&")}%`;
    const rows = (await pool.query("SELECT handle,data,updated_at FROM profiles WHERE handle ILIKE $1 OR data->>'name' ILIKE $1 OR data->>'bio' ILIKE $1 ORDER BY updated_at DESC LIMIT 40", [q])).rows;
    res.json(rows.map(publicProfile));
  } catch (e) { next(e); }
});
app.get("/api/profiles/:handle", async (req, res, next) => {
  try {
    const row = (await pool.query("SELECT handle,data,updated_at FROM profiles WHERE lower(handle)=lower($1)", [req.params.handle])).rows[0];
    if (!row) return res.status(404).json({ message: "Profile not found." });
    res.json(publicProfile(row));
  } catch (e) { next(e); }
});

const upload = multer({
  storage: multer.diskStorage({
    destination(req, file, cb) {
      const dir = path.join(mediaRoot, req.user.sub);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename(req, file, cb) { cb(null, `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase().slice(0, 8)}`); }
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const kind = String(req.body.kind || "");
    const valid = kind === "avatar" || kind === "ascii" ? ["image/png","image/jpeg","image/webp","image/gif"].includes(file.mimetype) :
      kind === "audio" ? ["audio/mpeg","audio/mp4","audio/wav","audio/x-wav","audio/ogg","audio/webm","audio/aac"].includes(file.mimetype) :
      kind === "video" ? ["video/mp4","video/webm"].includes(file.mimetype) : false;
    cb(valid ? null : new Error("Unsupported file type for this media field."), valid);
  }
});
app.post("/api/me/media", auth, upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Choose a file first." });
    const limit = req.body.kind === "video" ? 40 * 1024 * 1024 : 20 * 1024 * 1024;
    if (req.file.size > limit) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(413).json({ message: `This ${req.body.kind} file exceeds the ${limit / 1024 / 1024} MB limit.` });
    }
    await pool.query(
      "INSERT INTO media_assets(user_id,kind,storage_name,mime_type,size_bytes) VALUES($1,$2,$3,$4,$5)",
      [req.user.sub, req.body.kind, req.file.filename, req.file.mimetype, req.file.size]
    );
    const publicUrl = `${process.env.PUBLIC_BASE_URL || ""}/uploads/${req.user.sub}/${encodeURIComponent(req.file.filename)}`;
    res.status(201).json({ publicUrl, kind: req.body.kind, size: req.file.size });
  } catch (e) { next(e); }
});

app.use("/api", (req, res) => {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, _next) => {
  console.error(err);
  const status = err.status || (err instanceof multer.MulterError ? 400 : 500);
  res.status(status).json({ message: status === 500 ? "The server could not complete that request." : err.message });
});
app.listen(port, () => console.log(`Persona CS API listening on ${port}`));
