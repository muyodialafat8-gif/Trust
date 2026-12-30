
-- TRUST database upgrade
-- Works with the existing TRUST profiles table.

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS username TEXT;

-- Prevent duplicate usernames, ignoring uppercase/lowercase.
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_unique
ON public.profiles (LOWER(username))
WHERE username IS NOT NULL;

-- Support quick username lookups.
CREATE INDEX IF NOT EXISTS profiles_username_lookup
ON public.profiles (username);

-- Ensure the supported account roles remain valid.
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check
CHECK (role IN ('member', 'admin', 'super_admin'));
