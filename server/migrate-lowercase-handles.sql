BEGIN;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_handle_format;
UPDATE public.profiles
   SET handle = lower(handle),
       data = jsonb_set(data, '{handle}', to_jsonb(lower(handle)));
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_handle_format CHECK (handle ~ '^[a-z0-9_-]{2,24}$');
COMMIT;
