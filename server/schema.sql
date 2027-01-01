CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  handle text NOT NULL,
  handle_normalized text GENERATED ALWAYS AS (lower(handle)) STORED UNIQUE,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
<<<<<<< HEAD
  CONSTRAINT profiles_handle_format CHECK (handle ~ '^[a-z0-9_-]{2,24}$')
=======
  CONSTRAINT profiles_handle_format CHECK (handle ~ '^[A-Za-z0-9_-]{2,24}$')
>>>>>>> 89029d05fc0044b10d852fd88e4ee6420af603e1
);
CREATE INDEX IF NOT EXISTS profiles_data_gin_idx ON profiles USING gin (data);

CREATE TABLE IF NOT EXISTS media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('avatar','ascii','audio','video')),
  storage_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS media_assets_user_created_idx ON media_assets(user_id, created_at DESC);
