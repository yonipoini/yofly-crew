import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from '../lib/supabase';

export type TrackedPlatform = 'ios' | 'android' | 'web';

const HEARTBEAT_THROTTLE_MS = 5 * 60 * 1000;
let lastTrackedUserId: string | null = null;
let lastTrackedAt = 0;

export function getCurrentPlatform(): TrackedPlatform {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return 'web';
}

export function getDefaultSignupSource(): string {
  if (Platform.OS === 'ios') return 'app_store';
  if (Platform.OS === 'android') return 'google_play';
  return 'website';
}

export function getCurrentAppVersion(): string {
  return String(Constants.expoConfig?.version || '1.4.0');
}

export const PlatformAnalyticsService = {
  async recordSessionHeartbeat(userId?: string | null, force = false): Promise<void> {
    if (!userId) return;

    const now = Date.now();
    if (!force && lastTrackedUserId === userId && now - lastTrackedAt < HEARTBEAT_THROTTLE_MS) {
      return;
    }

    lastTrackedUserId = userId;
    lastTrackedAt = now;

    const platform = getCurrentPlatform();
    const appVersion = getCurrentAppVersion();
    const defaultSource = getDefaultSignupSource();
    const nowIso = new Date(now).toISOString();

    try {
      // Read existing signup_platform so we preserve original platform and only backfill if missing
      const { data: existing, error: readErr } = await supabase
        .from('profiles')
        .select('signup_platform, signup_source')
        .eq('id', userId)
        .maybeSingle();

      if (readErr) {
        // Gracefully skip if analytics columns have not been migrated yet
        return;
      }

      const updatePayload: Record<string, unknown> = {
        last_platform: platform,
        app_version: appVersion,
        last_seen_at: nowIso,
      };

      if (!existing?.signup_platform) {
        updatePayload.signup_platform = platform;
      }
      if (!existing?.signup_source) {
        updatePayload.signup_source = defaultSource;
      }

      await supabase.from('profiles').update(updatePayload).eq('id', userId);
    } catch {
      // Never block app startup on analytics errors
    }
  },
};
