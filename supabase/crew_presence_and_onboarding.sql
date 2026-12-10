-- ============================================================================
-- YoFly Crew: Opt-In Public Crew Map Presence, Storage Media, Admin Bypass &
-- Expanded Airline Verification Domains
-- ============================================================================

-- 1. Expand approved airline_domains with additional major, regional & cargo carriers
INSERT INTO public.airline_domains (airline_name, domain, accepted_roles, is_active)
VALUES
  ('Southwest Airlines', 'wnco.com', ARRAY['PILOT', 'FA'], true),
  ('Delta Air Lines', 'delta.com', ARRAY['PILOT', 'FA'], true),
  ('American Airlines', 'aa.com', ARRAY['PILOT', 'FA'], true),
  ('United Airlines', 'united.com', ARRAY['PILOT', 'FA'], true),
  ('JetBlue Airways', 'jetblue.com', ARRAY['PILOT', 'FA'], true),
  ('Alaska Airlines', 'alaskaair.com', ARRAY['PILOT', 'FA'], true),
  ('Spirit Airlines', 'spirit.com', ARRAY['PILOT', 'FA'], true),
  ('Frontier Airlines', 'flyfrontier.com', ARRAY['PILOT', 'FA'], true),
  ('Allegiant Air', 'allegiantair.com', ARRAY['PILOT', 'FA'], true),
  ('Breeze Airways', 'breezeairways.com', ARRAY['PILOT', 'FA'], true),
  ('Avelo Airlines', 'aveloair.com', ARRAY['PILOT', 'FA'], true),
  ('Envoy Air', 'envoyair.com', ARRAY['PILOT', 'FA'], true),
  ('Republic Airways', 'rjet.com', ARRAY['PILOT', 'FA'], true),
  ('Republic Airways', 'republicairways.com', ARRAY['PILOT', 'FA'], true),
  ('Endeavor Air', 'endeavorair.com', ARRAY['PILOT', 'FA'], true),
  ('Piedmont Airlines', 'piedmont-airlines.com', ARRAY['PILOT', 'FA'], true),
  ('CommuteAir', 'commuteair.com', ARRAY['PILOT', 'FA'], true),
  ('Air Wisconsin', 'airwis.com', ARRAY['PILOT', 'FA'], true),
  ('Cape Air', 'capeair.com', ARRAY['PILOT', 'FA'], true),
  ('Silver Airways', 'silverairways.com', ARRAY['PILOT', 'FA'], true),
  ('Air Canada', 'aircanada.ca', ARRAY['PILOT', 'FA'], true),
  ('WestJet', 'westjet.com', ARRAY['PILOT', 'FA'], true),
  ('FedEx Express', 'fedex.com', ARRAY['PILOT', 'FA'], true),
  ('UPS Airlines', 'ups.com', ARRAY['PILOT', 'FA'], true),
  ('Atlas Air', 'atlasair.com', ARRAY['PILOT', 'FA'], true),
  ('Kalitta Air', 'kalittaair.com', ARRAY['PILOT', 'FA'], true),
  ('YoFly Crew', 'yoflycrew.com', ARRAY['PILOT', 'FA'], true)
ON CONFLICT (domain) DO UPDATE
SET
  airline_name = EXCLUDED.airline_name,
  accepted_roles = EXCLUDED.accepted_roles,
  is_active = true;

-- 2. Opt-in Public Crew Map Presence (ALWAYS PRIVATE BY DEFAULT — row only exists while opted in!)
CREATE TABLE IF NOT EXISTS public.crew_map_presence (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT,
  airline TEXT,
  base_airport TEXT,
  avatar_url TEXT,
  airport_code TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  status_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crew_map_presence_airport_updated
  ON public.crew_map_presence (airport_code, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_crew_map_presence_updated
  ON public.crew_map_presence (updated_at DESC);

ALTER TABLE public.crew_map_presence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read fresh public crew presence" ON public.crew_map_presence;
CREATE POLICY "Authenticated users can read fresh public crew presence"
  ON public.crew_map_presence
  FOR SELECT
  TO authenticated
  USING (updated_at > NOW() - INTERVAL '4 hours');

DROP POLICY IF EXISTS "Users can publish own public crew presence" ON public.crew_map_presence;
CREATE POLICY "Users can publish own public crew presence"
  ON public.crew_map_presence
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own public crew presence" ON public.crew_map_presence;
CREATE POLICY "Users can update own public crew presence"
  ON public.crew_map_presence
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own public crew presence" ON public.crew_map_presence;
CREATE POLICY "Users can delete own public crew presence"
  ON public.crew_map_presence
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'crew_map_presence'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.crew_map_presence;
  END IF;
END $$;

-- 3. Update storage bucket to support iPhone photos (HEIC/JPG/PNG/WebP) and 5-sec Vent videos
UPDATE storage.buckets
SET
  public = true,
  file_size_limit = 15728640,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'video/mp4',
    'video/quicktime',
    'video/webm'
  ]
WHERE id = 'listing-images';

-- 4. Update profile compatibility trigger:
--    - Default visibleOnCrewMap = false (PRIVATE by default)
--    - Keep admin_users automatically verified even without an airline domain email
CREATE OR REPLACE FUNCTION public.sync_profile_compatibility()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_is_admin BOOLEAN := false;
BEGIN
  NEW.role := COALESCE(public.normalize_crew_role(NEW.role), NEW.role);
  NEW.airline_email := NULLIF(lower(COALESCE(NEW.airline_email, '')), '');
  NEW.base_airport := COALESCE(NULLIF(upper(COALESCE(NEW.base_airport, '')), ''), 'JFK');
  NEW.preferences := COALESCE(
    NEW.preferences,
    '{"intelPush": true, "opsPush": true, "dailyDigest": true, "layoverChat": true, "dealsAndPerks": true, "visibleOnCrewMap": false, "opsContextMode": "BASE", "activeOpsAirport": "JFK", "layoverAirport": "", "tripAirport": "", "favoriteAirports": ["JFK"], "preferredAirlines": []}'::jsonb
  );

  -- Admin accounts (in admin_users) are always verified even without an airline email domain
  IF NEW.airline_email IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.admin_users WHERE lower(email) = lower(NEW.airline_email)
    ) INTO v_is_admin;
  END IF;

  IF NOT v_is_admin THEN
    SELECT EXISTS (
      SELECT 1
      FROM auth.users u
      JOIN public.admin_users a ON lower(a.email) = lower(u.email)
      WHERE u.id = NEW.id
    ) INTO v_is_admin;
  END IF;

  IF v_is_admin THEN
    NEW.verified_crew := true;
    NEW.verified_marketplace := true;
    NEW.is_verified := true;
    NEW.verification_status := 'VERIFIED_CREW';
    NEW.verification_method := COALESCE(NEW.verification_method, 'MANUAL_REVIEW');
  ELSE
    NEW.verified_crew := COALESCE(NEW.verified_crew, NEW.is_verified, false);
    NEW.verified_marketplace := COALESCE(NEW.verified_marketplace, NEW.is_verified, NEW.verified_crew, false);
    NEW.is_verified := COALESCE(NEW.is_verified, NEW.verified_crew, NEW.verified_marketplace, false);
    NEW.verification_status := COALESCE(
      NEW.verification_status,
      CASE
        WHEN COALESCE(NEW.verified_crew, false) THEN 'VERIFIED_CREW'
        ELSE 'UNVERIFIED'
      END
    );
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

-- 5. Ensure all existing profiles start Private until they explicitly opt into Public Map Sharing
UPDATE public.profiles
SET preferences = jsonb_set(COALESCE(preferences, '{}'::jsonb), '{visibleOnCrewMap}', 'false'::jsonb, true)
WHERE COALESCE((preferences->>'visibleOnCrewMap')::boolean, true) = true;
