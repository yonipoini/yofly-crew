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
