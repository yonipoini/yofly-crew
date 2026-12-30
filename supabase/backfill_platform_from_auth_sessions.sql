-- ============================================================================
-- YoFly Crew: Backfill & Real-Time OS Detection from auth.sessions.user_agent
-- ============================================================================
-- 1. Helper classifies GoTrue/Supabase auth.sessions.user_agent into 'ios' / 'android' / 'web'.
-- 2. Backfills signup_platform, last_platform, signup_source, and last_seen_at for ALL
--    existing users (including all signups from today before the OTA!).
-- 3. Adds a trigger on auth.sessions so every future Launch #1 login/session immediately
--    records Apple (iOS) vs Android in public.profiles — even before an OTA reloads.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.detect_platform_from_user_agent(p_ua TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_ua TEXT := lower(COALESCE(p_ua, ''));
BEGIN
  IF v_ua = '' THEN
    RETURN NULL;
  END IF;

  -- React Native / Expo on iOS sends CFNetwork / Darwin / iPhone / iPad
  IF v_ua ~ '(cfnetwork|darwin|iphone|ipad|ipod|\bios\b|yoflycrew/.*ios)' THEN
    RETURN 'ios';
  END IF;

  -- React Native / Expo on Android sends okhttp / Dalvik / Android
  IF v_ua ~ '(android|okhttp|dalvik|yoflycrew/.*android)' THEN
    RETURN 'android';
  END IF;

  RETURN NULL;
END;
$$;

-- 1. Backfill ALL existing profiles from their latest auth.sessions user_agent
WITH latest_sessions AS (
  SELECT DISTINCT ON (user_id)
    user_id,
    public.detect_platform_from_user_agent(user_agent) AS detected_platform,
    GREATEST(created_at, updated_at) AS session_seen_at
  FROM auth.sessions
  WHERE user_agent IS NOT NULL
    AND public.detect_platform_from_user_agent(user_agent) IS NOT NULL
  ORDER BY user_id, GREATEST(created_at, updated_at) DESC
)
UPDATE public.profiles p
SET
  signup_platform = COALESCE(p.signup_platform, ls.detected_platform),
  last_platform   = COALESCE(p.last_platform, ls.detected_platform),
  signup_source   = COALESCE(
    p.signup_source,
    CASE
      WHEN ls.detected_platform = 'ios' THEN 'app_store'
      WHEN ls.detected_platform = 'android' THEN 'google_play'
      ELSE NULL
    END
  ),
  last_seen_at    = COALESCE(p.last_seen_at, ls.session_seen_at)
FROM latest_sessions ls
WHERE p.id = ls.user_id;

-- 2. Real-time trigger on auth.sessions so Launch #1 sign-ins auto-tag iOS / Android immediately
CREATE OR REPLACE FUNCTION public.sync_profile_platform_from_session()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_platform TEXT;
BEGIN
  v_platform := public.detect_platform_from_user_agent(NEW.user_agent);
  IF v_platform IS NOT NULL THEN
    UPDATE public.profiles
    SET
      signup_platform = COALESCE(signup_platform, v_platform),
      last_platform   = v_platform,
      signup_source   = COALESCE(
        signup_source,
        CASE
          WHEN v_platform = 'ios' THEN 'app_store'
          WHEN v_platform = 'android' THEN 'google_play'
          ELSE NULL
        END
      ),
      last_seen_at    = GREATEST(COALESCE(last_seen_at, NEW.created_at), COALESCE(NEW.updated_at, NEW.created_at, NOW()))
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_profile_platform_from_session_trigger ON auth.sessions;
CREATE TRIGGER sync_profile_platform_from_session_trigger
AFTER INSERT OR UPDATE OF user_agent, updated_at ON auth.sessions
FOR EACH ROW
EXECUTE FUNCTION public.sync_profile_platform_from_session();

-- 3. Quick verification summary
SELECT
  COALESCE(last_platform, 'unknown') AS platform,
  COUNT(*) AS users
FROM public.profiles
GROUP BY 1
ORDER BY 2 DESC;
