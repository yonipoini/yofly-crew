import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

const FOLLOWS_STORAGE_KEY_PREFIX = 'yofly_crew_follows:';

class CrewFollowServiceClass {
  private followingIds: Set<string> = new Set();
  private loadedUserId: string | null = null;

  private getStorageKey(userId: string) {
    return `${FOLLOWS_STORAGE_KEY_PREFIX}${userId}`;
  }

  async init(userId?: string | null): Promise<Set<string>> {
    if (!userId) {
      this.followingIds = new Set();
      this.loadedUserId = null;
      return this.followingIds;
    }

    try {
      const cached = await AsyncStorage.getItem(this.getStorageKey(userId));
      if (cached) {
        const ids: string[] = JSON.parse(cached);
        this.followingIds = new Set(ids);
      } else if (this.loadedUserId !== userId) {
        this.followingIds = new Set();
      }
      this.loadedUserId = userId;

      const { data, error } = await supabase
        .from('crew_follows')
        .select('following_id')
        .eq('follower_id', userId);

      if (!error && Array.isArray(data)) {
        const remoteIds = data.map((row: { following_id: string }) => String(row.following_id));
        this.followingIds = new Set(remoteIds);
        await AsyncStorage.setItem(this.getStorageKey(userId), JSON.stringify(remoteIds));
      }
    } catch {
      // Keep cached local follow list if DB table is not yet created
    }

    return new Set(this.followingIds);
  }

  isFollowingSync(targetUserId: string): boolean {
    return this.followingIds.has(targetUserId);
  }

  getFollowingIdsSync(): Set<string> {
    return new Set(this.followingIds);
  }

  async toggleFollow(targetUserId: string, currentUserId?: string | null): Promise<boolean> {
    let userId = currentUserId || null;
    if (!userId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id || null;
    }

    if (!userId) {
      throw new Error('Please sign in to follow crew members.');
    }

    if (userId === targetUserId) {
      return false;
    }

    const wasFollowing = this.followingIds.has(targetUserId);
    const nextFollowing = !wasFollowing;

    if (nextFollowing) {
      this.followingIds.add(targetUserId);
    } else {
      this.followingIds.delete(targetUserId);
    }

    await AsyncStorage.setItem(
      this.getStorageKey(userId),
      JSON.stringify(Array.from(this.followingIds))
    );

    try {
      if (nextFollowing) {
        await supabase.from('crew_follows').upsert(
          {
            follower_id: userId,
            following_id: targetUserId,
          },
          {
            onConflict: 'follower_id,following_id',
            ignoreDuplicates: true,
          }
        );
      } else {
        await supabase
          .from('crew_follows')
          .delete()
          .eq('follower_id', userId)
          .eq('following_id', targetUserId);
      }
    } catch {
      // Non-fatal if crew_follows migration hasn't been applied yet; local state persists
    }

    return nextFollowing;
  }
}

export const CrewFollowService = new CrewFollowServiceClass();
