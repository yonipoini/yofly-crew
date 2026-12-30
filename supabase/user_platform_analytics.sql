-- ============================================================================
-- YoFly Crew: User Platform (iOS / Android), Active Sessions & Source Analytics
-- ============================================================================
-- 1. Adds platform, active-session, version, and source columns to public.profiles.
-- 2. Creates public.store_click_events to track website -> App Store / Google Play
--    click-throughs and referrers (e.g. Facebook, Instagram, direct).
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS signup_platform TEXT,
  ADD COLUMN IF NOT EXISTS last_platform TEXT,
  ADD COLUMN IF NOT EXISTS app_version TEXT,
  ADD COLUMN IF NOT EXISTS signup_source TEXT,
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_last_seen_at ON public.profiles (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_last_platform ON public.profiles (last_platform);

CREATE TABLE IF NOT EXISTS public.store_click_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  platform TEXT NOT NULL, -- 'ios' | 'android'
  source TEXT,            -- utm_source, referrer domain, or 'direct'
  referrer TEXT,
  page_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_click_events_created_at ON public.store_click_events (created_at DESC);

ALTER TABLE public.store_click_events ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'store_click_events'
      AND policyname = 'Allow public insert store click events'
  ) THEN
    CREATE POLICY "Allow public insert store click events"
    ON public.store_click_events
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (platform IN ('ios', 'android'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'store_click_events'
      AND policyname = 'Allow public read store click events'
  ) THEN
    CREATE POLICY "Allow public read store click events"
    ON public.store_click_events
    FOR SELECT
    TO anon, authenticated
    USING (true);
  END IF;
END $$;

-- Automatically copy signup_platform & signup_source from auth.users metadata on profile insert
-- so even unconfirmed brand-new signups immediately show Apple (iOS) vs Android on /admin.
CREATE OR REPLACE FUNCTION public.populate_profile_signup_platform()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_meta JSONB;
BEGIN
  IF NEW.signup_platform IS NULL OR NEW.signup_source IS NULL THEN
    SELECT raw_user_meta_data INTO v_meta FROM auth.users WHERE id = NEW.id;
    IF v_meta IS NOT NULL THEN
      NEW.signup_platform := COALESCE(NEW.signup_platform, NULLIF(lower(v_meta->>'signup_platform'), ''));
      NEW.last_platform := COALESCE(NEW.last_platform, NEW.signup_platform);
      NEW.signup_source := COALESCE(NEW.signup_source, NULLIF(lower(v_meta->>'signup_source'), ''));
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS populate_profile_signup_platform_trigger ON public.profiles;
CREATE TRIGGER populate_profile_signup_platform_trigger
BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.populate_profile_signup_platform();
