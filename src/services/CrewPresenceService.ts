import { supabase } from '../lib/supabase';
import { ProfileMediaService } from './ProfileMediaService';

export interface PublicCrewMember {
  userId: string;
  fullName: string;
  roleLabel: string;
  airline: string;
  baseAirport: string;
  avatarUri?: string;
  airportCode?: string;
  latitude: number;
  longitude: number;
  statusNote?: string;
  updatedAt: string;
}

type CrewPresenceRow = {
  user_id: string;
  full_name: string | null;
  role: string | null;
  airline: string | null;
  base_airport: string | null;
  avatar_url: string | null;
  airport_code: string | null;
  latitude: number;
  longitude: number;
  status_note: string | null;
  updated_at: string;
};

const FRESH_WINDOW_MS = 4 * 60 * 60 * 1000; // 4 hours

const mapRoleLabel = (role?: string | null): string => {
  if (!role) return 'Crew';
  const upper = role.trim().toUpperCase();
  if (upper === 'FA' || upper === 'FLIGHT_ATTENDANT' || upper === 'FLIGHT ATTENDANT') {
    return 'Flight Attendant';
  }
  if (upper === 'PILOT' || upper === 'CAPTAIN') {
    return 'Pilot';
  }
  return role;
};

const mapRowToMember = async (row: CrewPresenceRow): Promise<PublicCrewMember | null> => {
  if (typeof row.latitude !== 'number' || typeof row.longitude !== 'number') {
    return null;
  }

  let avatarUri: string | undefined;
  if (row.avatar_url) {
    avatarUri = /^https?:\/\//i.test(row.avatar_url)
      ? row.avatar_url
      : await ProfileMediaService.resolveAvatarUrl(row.avatar_url);
  }

  return {
    userId: row.user_id,
    fullName: (row.full_name || '').trim() || 'Crew Member',
    roleLabel: mapRoleLabel(row.role),
    airline: (row.airline || '').trim() || 'YoFly Crew',
    baseAirport: (row.base_airport || '').trim().toUpperCase() || 'HUB',
    avatarUri,
    airportCode: row.airport_code ? row.airport_code.toUpperCase() : undefined,
    latitude: row.latitude,
    longitude: row.longitude,
    statusNote: row.status_note || undefined,
    updatedAt: row.updated_at,
  };
};

export const CrewPresenceService = {
  async publishPresence(params: {
    userId: string;
    fullName: string;
    roleLabel: string;
    airline: string;
    baseAirport: string;
    avatarUri?: string;
    airportCode?: string;
    latitude: number;
    longitude: number;
    statusNote?: string;
  }): Promise<void> {
    if (!params.userId) return;
    if (!Number.isFinite(params.latitude) || !Number.isFinite(params.longitude)) return;

    // Never publish local file:// URIs to other users
    const safeAvatarUrl =
      params.avatarUri && !params.avatarUri.startsWith('file://') && !params.avatarUri.startsWith('content://')
        ? params.avatarUri
        : null;

    const { error } = await supabase.from('crew_map_presence').upsert(
      {
        user_id: params.userId,
        full_name: (params.fullName || '').trim() || 'Crew Member',
        role: params.roleLabel === 'Flight Attendant' ? 'FA' : 'PILOT',
        airline: (params.airline || '').trim() || 'YoFly Crew',
        base_airport: (params.baseAirport || '').trim().toUpperCase() || null,
        avatar_url: safeAvatarUrl,
        airport_code: params.airportCode ? params.airportCode.trim().toUpperCase() : null,
        latitude: params.latitude,
        longitude: params.longitude,
        status_note: params.statusNote || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      throw error;
    }
  },

  async clearPresence(userId?: string | null): Promise<void> {
    if (!userId) return;
    try {
      await supabase.from('crew_map_presence').delete().eq('user_id', userId);
    } catch (err) {
      console.warn('[CrewPresenceService] Failed to clear presence:', err);
    }
  },

  async fetchPublicCrew(options: {
    excludeUserId?: string | null;
    airportCode?: string;
    center?: { latitude: number; longitude: number };
    radiusDegrees?: number;
  } = {}): Promise<PublicCrewMember[]> {
    const cutoffIso = new Date(Date.now() - FRESH_WINDOW_MS).toISOString();

    let query = supabase
      .from('crew_map_presence')
      .select('user_id, full_name, role, airline, base_airport, avatar_url, airport_code, latitude, longitude, status_note, updated_at')
      .gte('updated_at', cutoffIso)
      .order('updated_at', { ascending: false })
      .limit(80);

    if (options.center) {
      const span = options.radiusDegrees ?? 1.2;
      query = query
        .gte('latitude', options.center.latitude - span)
        .lte('latitude', options.center.latitude + span)
        .gte('longitude', options.center.longitude - span)
        .lte('longitude', options.center.longitude + span);
    }

    const { data, error } = await query;

    if (error) {
      console.warn('[CrewPresenceService] Failed to fetch public crew:', error.message);
      return [];
    }

    const rows = ((data || []) as CrewPresenceRow[]).filter(
      (row) => !options.excludeUserId || row.user_id !== options.excludeUserId
    );

    const mapped = await Promise.all(rows.map(mapRowToMember));
    return mapped.filter((item): item is PublicCrewMember => Boolean(item));
  },

  async searchCrewDirectory(
    query: string,
    excludeUserId?: string
  ): Promise<PublicCrewMember[]> {
    const trimmed = query.trim();
    let req = supabase
      .from('profiles')
      .select('id, full_name, role, airline, base_airport, avatar_url, updated_at')
      .order('updated_at', { ascending: false })
      .limit(25);

    if (trimmed.length > 0) {
      const safe = trimmed.replace(/[%_,()]/g, ' ').trim();
      if (safe) {
        req = req.or(
          `full_name.ilike.%${safe}%,airline.ilike.%${safe}%,base_airport.ilike.%${safe}%`
        );
      }
    }

    const { data, error } = await req;
    if (error || !Array.isArray(data)) {
      if (error) {
        console.warn('[CrewPresenceService] Crew directory search failed:', error.message);
      }
      return [];
    }

    const filtered = (data as Array<{
      id: string;
      full_name?: string | null;
      role?: string | null;
      airline?: string | null;
      base_airport?: string | null;
      avatar_url?: string | null;
      updated_at?: string | null;
    }>).filter((row) => row.id && (!excludeUserId || row.id !== excludeUserId));

    return Promise.all(
      filtered.map(async (row) => {
        let avatarUri: string | undefined;
        if (row.avatar_url) {
          avatarUri = /^https?:\/\//i.test(row.avatar_url)
            ? row.avatar_url
            : await ProfileMediaService.resolveAvatarUrl(row.avatar_url);
        }
        return {
          userId: row.id,
          fullName: (row.full_name || '').trim() || 'Crew Member',
          roleLabel: mapRoleLabel(row.role),
          airline: (row.airline || '').trim() || 'YoFly Crew',
          baseAirport: (row.base_airport || '').trim().toUpperCase() || 'HUB',
          avatarUri,
          latitude: 0,
          longitude: 0,
          updatedAt: row.updated_at || new Date().toISOString(),
        };
      })
    );
  },

  subscribeToPresence(onChange: () => void): () => void {
    const channel = supabase
      .channel(`crew_map_presence_live_${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'crew_map_presence' },
        () => {
          onChange();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};
