-- ============================================================================
-- YoFly Crew: Pro Subscriptions & Founding Crew Lifetime Pro Migration
-- ============================================================================
-- 1. Adds Pro entitlement columns to public.profiles (default FREE for new users).
-- 2. Grandfathers ALL existing users created on or before 2026-12-28 23:59:59 UTC
--    as LIFETIME Pro members (Pro Elite badge + all Pro features unlocked).
-- 3. New signups after that cutoff start as FREE (no Pro badge; Emergency Beacon
--    SOS and Marketplace listing creation require YoFly Pro).
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_pro BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pro_plan TEXT NOT NULL DEFAULT 'FREE',
  ADD COLUMN IF NOT EXISTS pro_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS pro_updated_at TIMESTAMPTZ;

-- Grandfather all existing users as of 2026-12-28 into Lifetime Pro
UPDATE public.profiles
SET
  is_pro = true,
  pro_plan = 'LIFETIME',
  pro_expires_at = NULL,
  pro_updated_at = NOW()
WHERE created_at <= '2026-12-28T23:59:59Z'::timestamptz
  AND pro_plan = 'FREE';

-- Verify counts after running:
-- SELECT pro_plan, is_pro, COUNT(*) FROM public.profiles GROUP BY pro_plan, is_pro;
