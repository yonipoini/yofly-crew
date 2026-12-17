import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  GestureResponderEvent,
  Image,
  Linking,
  PanResponder,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { AppTheme, useTheme } from '../../src/theme/theme';
import { useAuth } from '../../src/context/AuthContext';
import { useProfile } from '../../src/context/ProfileContext';
import { AppSyncService } from '../../src/services/AppSyncService';
import { CommunityService } from '../../src/services/CommunityService';
import { ChatMediaService } from '../../src/services/ChatMediaService';
import { VentFeedbackService } from '../../src/services/VentFeedbackService';
import { CrewLockBanner } from '../../src/components/CrewLockBanner';
import { CreatePostModal } from '../../src/components/CreatePostModal';
import { VentVideoPlayer } from '../../src/components/VentVideoPlayer';
import { Post, PostCategory } from '../../src/types/community';
import { ModerationService } from '../../src/services/ModerationService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const VENT_RED = '#FF2F3A';
const APP_STORE_URL = 'https://apps.apple.com/us/app/yofly-crew/id6783985686';

type VentFilterTab = 'LATEST' | 'HOT' | 'SAVED';

interface VentMoodTheme {
  id: string;
  label: string;
  emoji: string;
  accent: string;
  accentSoft: string;
  gradStart: string;
  gradEnd: string;
}

const VENT_MOODS: VentMoodTheme[] = [
  {
    id: 'meltdown',
    label: 'Pressure Valve',
    emoji: '🌋',
    accent: '#FF3B4E',
    accentSoft: 'rgba(255, 59, 78, 0.22)',
    gradStart: '#2A101B',
    gradEnd: '#14111E',
  },
  {
    id: 'chaos',
    label: 'Cabin Chaos',
    emoji: '⚡',
    accent: '#E040FB',
    accentSoft: 'rgba(224, 64, 251, 0.2)',
    gradStart: '#24112E',
    gradEnd: '#121220',
  },
  {
    id: 'sched',
    label: 'Crew Sched',
    emoji: '⏱️',
    accent: '#FF9F1C',
    accentSoft: 'rgba(255, 159, 28, 0.2)',
    gradStart: '#291C0E',
    gradEnd: '#14131E',
  },
  {
    id: 'layover',
    label: 'Layover Life',
    emoji: '🌙',
    accent: '#8B5CF6',
    accentSoft: 'rgba(139, 92, 246, 0.22)',
    gradStart: '#1A1332',
    gradEnd: '#111221',
  },
  {
    id: 'ramp',
    label: 'Ramp & Gate',
    emoji: '✈️',
    accent: '#06B6D4',
    accentSoft: 'rgba(6, 182, 212, 0.2)',
    gradStart: '#0D242E',
    gradEnd: '#101421',
  },
];

const getVentMood = (post: Post): VentMoodTheme => {
  const text = `${post.title} ${post.content} ${(post.topicTags || []).join(' ')}`.toLowerCase();
  if (/delay|cancel|timeout|time out|stuck|meltdown|late|maintenance/.test(text)) return VENT_MOODS[0];
  if (/pax|passenger|seat|call button|boarding|drunk|cabin|entitled|bag/.test(text)) return VENT_MOODS[1];
  if (/sched|reserve|open time|turn|4am|report|leg|trip|commut/.test(text)) return VENT_MOODS[2];
  if (/hotel|van|shuttle|layover|sleep|room|crash pad|catering/.test(text)) return VENT_MOODS[3];
  if (/gate|ramp|tarmac|jetbridge|apu|ac |heat|tsa|kcm/.test(text)) return VENT_MOODS[4];
  let hash = 0;
  for (let i = 0; i < post.id.length; i += 1) {
    hash = (hash * 31 + post.id.charCodeAt(i)) % VENT_MOODS.length;
  }
  return VENT_MOODS[Math.abs(hash) % VENT_MOODS.length];
};

const getHeatLevel = (upvotes: number): { label: string; pct: number; color: string } => {
  if (upvotes >= 20) return { label: 'On Fire', pct: 100, color: '#FF2F3A' };
  if (upvotes >= 10) return { label: 'Red Hot', pct: 76, color: '#FF6B35' };
  if (upvotes >= 4) return { label: 'Heating Up', pct: 48, color: '#FF9F1C' };
  if (upvotes >= 1) return { label: 'Felt by Crew', pct: 24, color: '#F472B6' };
  return { label: 'Fresh Steam', pct: 12, color: '#94A3B8' };
};

const formatCompactTime = (isoDate: string): string => {
  try {
    const raw = formatDistanceToNow(new Date(isoDate), { addSuffix: false });
    return raw
      .replace(/^about\s+/i, '')
      .replace(/^less than a minute$/i, 'now')
      .replace(/\s+minutes?$/i, 'm')
      .replace(/\s+hours?$/i, 'h')
      .replace(/\s+days?$/i, 'd')
      .replace(/\s+months?$/i, 'mo')
      .replace(/\s+years?$/i, 'y');
  } catch {
    return 'now';
  }
};

const extractTags = (post: Post): string[] => {
  const inlineTags = post.content.match(/#[A-Za-z0-9_]+/g) || [];
  const structured = [
    post.airportCode ? `#${post.airportCode}` : '',
    ...(post.topicTags || []).map((t) => `#${t.replace(/\s+/g, '')}`),
  ].filter(Boolean);
  return Array.from(new Set([...structured, ...inlineTags])).slice(0, 4);
};

const stripTrailingTagLine = (content: string): string => {
  const lines = content.trim().split('\n');
  if (lines.length > 1 && /^(#[A-Za-z0-9_]+\s*)+$/.test(lines[lines.length - 1].trim())) {
    return lines.slice(0, -1).join('\n').trim();
  }
  return content.trim();
};

interface BurstParticle {
  id: number;
  emoji: string;
  startX: number;
  driftX: number;
  anim: Animated.Value;
}

const SvgDefs = Defs as React.ComponentType<any>;

const CardMoodBackdrop: React.FC<{ mood: VentMoodTheme; isDark: boolean; idKey: string }> = React.memo(
  ({ mood, isDark, idKey }) => {
    const gradId = `g-${idKey.slice(0, 8)}`;
    const radId = `r-${idKey.slice(0, 8)}`;
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <SvgDefs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={isDark ? mood.gradStart : '#FFFFFF'} stopOpacity="1" />
              <Stop offset="100%" stopColor={isDark ? mood.gradEnd : '#F8FAFC'} stopOpacity="1" />
            </LinearGradient>
            <RadialGradient id={radId} cx="88%" cy="12%" rx="65%" ry="60%">
              <Stop offset="0%" stopColor={mood.accent} stopOpacity={isDark ? '0.26' : '0.16'} />
              <Stop offset="100%" stopColor={mood.accent} stopOpacity="0" />
            </RadialGradient>
          </SvgDefs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${radId})`} />
        </Svg>
      </View>
    );
  }
);

export default function VentRoomScreen() {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const { profile } = useProfile();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  const [posts, setPosts] = useState<Post[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<VentFilterTab>('LATEST');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [soundOn, setSoundOn] = useState(VentFeedbackService.isSoundEnabled());

  // Full-Screen Focus Spotlight State (in-tree animated overlay so Share & gestures work 100% on iOS)
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [bursts, setBursts] = useState<BurstParticle[]>([]);
  const burstCounter = useRef(0);
  const lastFocusTapRef = useRef(0);

  // Animations for Focus Overlay & Swipes
  const focusBackdropOpacity = useRef(new Animated.Value(0)).current;
  const focusScale = useRef(new Animated.Value(0.86)).current;
  const swipePan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const flamePulseScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    VentFeedbackService.preload();
  }, []);

  const loadPosts = useCallback(async () => {
    const data = await CommunityService.getPosts(PostCategory.VENT, user?.id);
    setPosts(
      data.filter(
        (post) =>
          post.category === PostCategory.VENT &&
          !ModerationService.isUserBlockedSync(post.authorId) &&
          !ModerationService.isPostHiddenSync(post.id)
      )
    );
  }, [user?.id]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await loadPosts();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadPosts]);

  useFocusEffect(
    useCallback(() => {
      void loadPosts();
    }, [loadPosts])
  );

  useEffect(() => {
    return AppSyncService.subscribe((event) => {
      if (event === 'community') {
        void loadPosts();
      }
    });
  }, [loadPosts]);

  const displayedPosts = useMemo(() => {
    let list = [...posts];
    if (activeTab === 'SAVED') {
      list = list.filter((p) => p.isSaved);
    } else if (activeTab === 'HOT') {
      list.sort(
        (a, b) =>
          b.upvotes - a.upvotes ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          (p.airportCode || '').toLowerCase().includes(q) ||
          (p.topicTags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    return list;
  }, [posts, activeTab, searchQuery]);

  const focusedPost =
    focusedIndex !== null && focusedIndex >= 0 && focusedIndex < displayedPosts.length
      ? displayedPosts[focusedIndex]
      : null;

  // Keep refs fresh for PanResponder callbacks
  const displayedPostsRef = useRef<Post[]>(displayedPosts);
  displayedPostsRef.current = displayedPosts;
  const focusedIndexRef = useRef<number | null>(focusedIndex);
  focusedIndexRef.current = focusedIndex;

  const spawnFlameBurst = useCallback(() => {
    const emojis = ['🔥', '🔥', '💨', '⚡', '🔥', '🙌'];
    const created: BurstParticle[] = emojis.map((emoji, idx) => {
      burstCounter.current += 1;
      return {
        id: burstCounter.current,
        emoji,
        startX: (idx - 2.5) * 26 + (Math.random() * 14 - 7),
        driftX: (idx - 2.5) * 42 + (Math.random() * 30 - 15),
        anim: new Animated.Value(0),
      };
    });

    setBursts((prev) => [...prev.slice(-12), ...created]);

    Animated.sequence([
      Animated.spring(flamePulseScale, {
        toValue: 1.24,
        friction: 4,
        tension: 260,
        useNativeDriver: true,
      }),
      Animated.spring(flamePulseScale, {
        toValue: 1,
        friction: 5,
        tension: 180,
        useNativeDriver: true,
      }),
    ]).start();

    created.forEach((p, idx) => {
      Animated.timing(p.anim, {
        toValue: 1,
        duration: 680 + idx * 45,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        setBursts((prev) => prev.filter((item) => item.id !== p.id));
      });
    });
  }, [flamePulseScale]);

  const openFocusCard = useCallback(
    (index: number) => {
      VentFeedbackService.onCardFocus();
      swipePan.setValue({ x: 0, y: 0 });
      focusScale.setValue(0.86);
      focusBackdropOpacity.setValue(0);
      setFocusedIndex(index);

      Animated.parallel([
        Animated.timing(focusBackdropOpacity, {
          toValue: 1,
          duration: 210,
          useNativeDriver: true,
        }),
        Animated.spring(focusScale, {
          toValue: 1,
          friction: 7,
          tension: 120,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [focusBackdropOpacity, focusScale, swipePan]
  );

  const closeFocusCard = useCallback(
    (playWhoosh = true) => {
      if (playWhoosh) VentFeedbackService.onSwipe();
      Animated.parallel([
        Animated.timing(focusBackdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(focusScale, {
          toValue: 0.88,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(swipePan, {
          toValue: { x: 0, y: 120 },
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setFocusedIndex(null);
        swipePan.setValue({ x: 0, y: 0 });
      });
    },
    [focusBackdropOpacity, focusScale, swipePan]
  );

  const stepFocusCard = useCallback(
    (direction: 'next' | 'prev') => {
      const list = displayedPostsRef.current;
      const curIdx = focusedIndexRef.current;
      if (curIdx === null || list.length <= 1) {
        Animated.spring(swipePan, {
          toValue: { x: 0, y: 0 },
          friction: 6,
          useNativeDriver: true,
        }).start();
        return;
      }

      VentFeedbackService.onSwipe();
      const exitX = direction === 'next' ? -SCREEN_WIDTH * 1.1 : SCREEN_WIDTH * 1.1;
      const nextIdx =
        direction === 'next'
          ? (curIdx + 1) % list.length
          : (curIdx - 1 + list.length) % list.length;

      Animated.timing(swipePan, {
        toValue: { x: exitX, y: 18 },
        duration: 175,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        setFocusedIndex(nextIdx);
        swipePan.setValue({ x: -exitX * 0.35, y: 0 });
        focusScale.setValue(0.94);
        Animated.parallel([
          Animated.spring(swipePan, {
            toValue: { x: 0, y: 0 },
            friction: 7,
            tension: 120,
            useNativeDriver: true,
          }),
          Animated.spring(focusScale, {
            toValue: 1,
            friction: 7,
            tension: 120,
            useNativeDriver: true,
          }),
        ]).start();
      });
    },
    [focusScale, swipePan]
  );

  const focusPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gs) =>
          Math.abs(gs.dx) > 12 || gs.dy > 14,
        onPanResponderMove: (_evt, gs) => {
          swipePan.setValue({
            x: gs.dx,
            y: Math.max(-28, gs.dy),
          });
        },
        onPanResponderRelease: (_evt, gs) => {
          // Pull down to swipe away & dismiss
          if (gs.dy > 110 || (gs.dy > 60 && gs.vy > 0.7)) {
            closeFocusCard(true);
            return;
          }
          // Swipe left -> next vent
          if (gs.dx < -95 || (gs.dx < -45 && gs.vx < -0.65)) {
            stepFocusCard('next');
            return;
          }
          // Swipe right -> previous vent
          if (gs.dx > 95 || (gs.dx > 45 && gs.vx > 0.65)) {
            stepFocusCard('prev');
            return;
          }
          // Snap smoothly back to center
          Animated.spring(swipePan, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            tension: 140,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(swipePan, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            useNativeDriver: true,
          }).start();
        },
      }),
    [closeFocusCard, stepFocusCard, swipePan]
  );

  const handleToggleUpvote = async (post: Post, e?: GestureResponderEvent) => {
    e?.stopPropagation?.();
    const currentUpvoteState = Boolean(post.isUpvoted);
    const nextUpvoted = !currentUpvoteState;
    const optimisticCount = Math.max(0, post.upvotes + (currentUpvoteState ? -1 : 1));

    VentFeedbackService.onUpvote(nextUpvoted);
    if (nextUpvoted) {
      spawnFlameBurst();
    }

    setPosts((prev) =>
      prev.map((item) =>
        item.id === post.id
          ? { ...item, isUpvoted: nextUpvoted, upvotes: optimisticCount }
          : item
      )
    );

    try {
      const result = await CommunityService.toggleUpvote(post.id, currentUpvoteState);
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? { ...item, isUpvoted: result.isUpvoted, upvotes: result.upvotes }
            : item
        )
      );
      AppSyncService.emit('community');
    } catch (error) {
      console.error('Failed to toggle vent upvote:', error);
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? { ...item, isUpvoted: currentUpvoteState, upvotes: post.upvotes }
            : item
        )
      );
      Alert.alert('Action Blocked', error instanceof Error ? error.message : 'Unable to complete action.');
    }
  };

  const handleToggleSave = async (post: Post, e?: GestureResponderEvent) => {
    e?.stopPropagation?.();
    VentFeedbackService.onCardFocus();
    const currentSavedState = Boolean(post.isSaved);

    setPosts((prev) =>
      prev.map((item) =>
        item.id === post.id ? { ...item, isSaved: !currentSavedState } : item
      )
    );

    try {
      const result = await CommunityService.toggleSaved(post.id, currentSavedState);
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id ? { ...item, isSaved: result.isSaved } : item
        )
      );
      AppSyncService.emit('community');
    } catch (error) {
      console.error('Failed to toggle saved vent:', error);
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id ? { ...item, isSaved: currentSavedState } : item
        )
      );
      Alert.alert('Action Blocked', error instanceof Error ? error.message : 'Unable to complete action.');
    }
  };

  const handleShareVent = async (post: Post, e?: GestureResponderEvent) => {
    e?.stopPropagation?.();
    VentFeedbackService.onShare();

    const cleanBody = stripTrailingTagLine(post.content);
    const shareMessage = `🔥 YoFly Crew Vent Room\n\n"${post.title}"\n\n${cleanBody}\n\n— Shared anonymously on YoFly Crew\n${APP_STORE_URL}`;

    try {
      await Share.share(
        Platform.OS === 'ios'
          ? { message: shareMessage, url: APP_STORE_URL }
          : { title: post.title, message: shareMessage }
      );
    } catch (error) {
      Alert.alert(
        'Share Unavailable',
        error instanceof Error ? error.message : 'Unable to open the share sheet right now.'
      );
    }
  };

  const handleCreateVent = async (
    title: string,
    content: string,
    _category: PostCategory,
    isAnonymous: boolean,
    airportCode?: string,
    topicTags?: string[],
    photoUri?: string | null,
    videoUri?: string | null,
    videoDurationSec?: number
  ) => {
    try {
      let finalPhotoPath = undefined;
      let finalVideoPath = undefined;

      if (photoUri && user?.id) {
        try {
          finalPhotoPath = await ChatMediaService.uploadAttachment(user.id, photoUri, 'image');
        } catch (uploadErr) {
          console.warn('Failed to upload photo attachment:', uploadErr);
        }
      }

      if (videoUri && user?.id) {
        try {
          finalVideoPath = await ChatMediaService.uploadAttachment(user.id, videoUri, 'video');
        } catch (uploadErr) {
          console.warn('Failed to upload 5s video attachment:', uploadErr);
          Alert.alert(
            'Video Upload Notice',
            'Your vent was posted! Note: enable video MIME types in Supabase Storage (vent_video_storage.sql) for 5s video uploads.'
          );
        }
      }

      const newPost = await CommunityService.createPost({
        title,
        content,
        category: PostCategory.VENT,
        isAnonymous,
        airportCode,
        topicTags,
        postScope: airportCode ? 'LOCAL' : 'GLOBAL',
        imageUrl: finalPhotoPath,
        videoUrl: finalVideoPath,
        videoDurationSec: finalVideoPath ? videoDurationSec : undefined,
      });
      setPosts((prev) => [newPost, ...prev]);
      setIsModalVisible(false);
      setActiveTab('LATEST');
      VentFeedbackService.onUpvote(true);
      AppSyncService.emit('community');
    } catch (error) {
      console.error('Failed to create vent:', error);
      Alert.alert('Post Failed', error instanceof Error ? error.message : 'Unable to post your vent right now.');
    }
  };

  const submitVentReport = async (vent: Post, reason: string) => {
    try {
      await ModerationService.reportContent('POST', vent.id, reason);
      await ModerationService.hidePost(vent.id);
      setPosts((prev) => prev.filter((p) => p.id !== vent.id));
      setFocusedIndex(null);
      Alert.alert(
        'Report Submitted & Vent Removed',
        'Thank you. This vent has been immediately removed from your feed.\n\nYoFly Crew acts on all reports within 24 hours. Offending content will be removed and abusive users permanently ejected.\n\nDirect developer contact: admin@yoflycrew.com'
      );
    } catch {
      Alert.alert('Error', 'Failed to submit report.');
    }
  };

  const handleVentOptions = (vent: Post, e?: GestureResponderEvent) => {
    e?.stopPropagation?.();
    const isOwn = Boolean(user?.id && vent.authorId === user.id);

    if (isOwn) {
      Alert.alert('Your Vent', 'Manage your vent:', [
        {
          text: 'Delete Vent',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Delete Vent', 'Permanently delete this vent?', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                  try {
                    await CommunityService.deletePost(vent.id);
                    setPosts((prev) => prev.filter((p) => p.id !== vent.id));
                    setFocusedIndex(null);
                    AppSyncService.emit('community');
                  } catch {
                    Alert.alert('Error', 'Unable to delete vent right now.');
                  }
                },
              },
            ]);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }

    Alert.alert(
      'Safety & Content Options',
      'YoFly Crew maintains a strict zero-tolerance policy against objectionable content. Reports are acted upon within 24 hours.',
      [
        {
          text: 'Hide This Vent',
          onPress: async () => {
            await ModerationService.hidePost(vent.id);
            setPosts((prev) => prev.filter((p) => p.id !== vent.id));
            setFocusedIndex(null);
          },
        },
        {
          text: 'Report Objectionable Content',
          onPress: () => {
            Alert.alert('Report Vent', 'Why are you reporting this vent?', [
              { text: 'Harassment / Abusive Behavior', onPress: () => submitVentReport(vent, 'Harassment / Abusive Behavior') },
              { text: 'Hate Speech / Discrimination', onPress: () => submitVentReport(vent, 'Hate Speech / Discrimination') },
              { text: 'Explicit / Sexual Content', onPress: () => submitVentReport(vent, 'Explicit / Sexual Content') },
              { text: 'Spam / Commercial', onPress: () => submitVentReport(vent, 'Spam / Commercial') },
              { text: 'Cancel', style: 'cancel' },
            ]);
          },
        },
        {
          text: 'Block Author',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Block Author',
              'Block this user? All of their vents will be permanently hidden from your view.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Block',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await ModerationService.blockUser(vent.authorId);
                      await ModerationService.hidePost(vent.id);
                      setPosts((prev) => prev.filter((p) => p.authorId !== vent.authorId));
                      setFocusedIndex(null);
                      Alert.alert('Author Blocked', 'Their content has been removed from your view.');
                    } catch {
                      Alert.alert('Error', 'Failed to block author.');
                    }
                  },
                },
              ]
            );
          },
        },
        {
          text: 'Contact Developer Safety Team',
          onPress: () => {
            Linking.openURL(
              `mailto:admin@yoflycrew.com?subject=Report%20Inappropriate%20Vent&body=Vent%20ID:%20${vent.id}`
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleFocusSurfaceTap = () => {
    if (!focusedPost) return;
    const now = Date.now();
    if (now - lastFocusTapRef.current < 320) {
      lastFocusTapRef.current = 0;
      if (!focusedPost.isUpvoted) {
        void handleToggleUpvote(focusedPost);
      } else {
        VentFeedbackService.onUpvote(true);
        spawnFlameBurst();
      }
    } else {
      lastFocusTapRef.current = now;
    }
  };

  const renderStyledBody = (text: string, accentColor: string) => {
    const cleanText = stripTrailingTagLine(text);
    const parts = cleanText.split(/(#[A-Za-z0-9_]+)/g);
    return parts.map((part, idx) =>
      part.startsWith('#') ? (
        <Text key={`${part}-${idx}`} style={{ color: accentColor, fontWeight: '800' }}>
          {part}
        </Text>
      ) : (
        <Text key={`${idx}`}>{part}</Text>
      )
    );
  };

  const focusRotate = swipePan.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  const focusDragScale = swipePan.y.interpolate({
    inputRange: [0, 260],
    outputRange: [1, 0.86],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Slim Liquid Glass Top Chrome */}
      <View style={styles.topBar}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={65} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}

        <View style={styles.topBarRow}>
          <View style={styles.titleCluster}>
            <View style={styles.flameDot}>
              <Ionicons name="flame" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.titleTextWrap}>
              <Text style={styles.title} numberOfLines={1}>
                Vent Room
              </Text>
              <View style={styles.anonChip}>
                <Text style={styles.anonChipText}>No Comments</Text>
              </View>
            </View>
          </View>

          <View style={styles.topBarRight}>
            <TouchableOpacity
              style={[styles.iconGlassBtn, soundOn && styles.iconGlassBtnSoundOn]}
              onPress={() => {
                const next = !soundOn;
                setSoundOn(next);
                VentFeedbackService.setSoundEnabled(next);
                if (next) VentFeedbackService.onCardFocus();
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name={soundOn ? 'volume-high' : 'volume-mute'}
                size={15}
                color={soundOn ? '#FF6B72' : theme.colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.iconGlassBtn, isSearchOpen && styles.iconGlassBtnActive]}
              onPress={() => {
                setIsSearchOpen((prev) => {
                  if (prev) setSearchQuery('');
                  return !prev;
                });
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isSearchOpen ? 'close' : 'search'}
                size={15}
                color={isSearchOpen ? '#FFFFFF' : theme.colors.text}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.postVentBtn, !profile.verifiedCrew && styles.disabled]}
              onPress={() => {
                if (profile.verifiedCrew) {
                  VentFeedbackService.onCardFocus();
                  setIsModalVisible(true);
                }
              }}
              disabled={!profile.verifiedCrew}
              activeOpacity={0.85}
            >
              <Ionicons name="flame" size={14} color="#FFFFFF" />
              <Text style={styles.postVentBtnText} numberOfLines={1}>
                Vent
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {isSearchOpen ? (
          <View style={styles.searchBarWrap}>
            <Ionicons name="search" size={15} color={theme.colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search vents, airports (#MCO), or topics..."
              placeholderTextColor={theme.colors.textMuted}
              autoFocus
              returnKeyType="search"
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={theme.colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {/* Crisp Filter Pills */}
        <View style={styles.filterStrip}>
          {(
            [
              { id: 'LATEST', label: 'Fresh', icon: 'sparkles-outline' },
              { id: 'HOT', label: 'On Fire', icon: 'flame-outline' },
              { id: 'SAVED', label: 'Saved', icon: 'bookmark-outline' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => {
                  VentFeedbackService.onCardFocus();
                  setActiveTab(tab.id);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={13}
                  color={active ? '#FFFFFF' : theme.colors.textMuted}
                />
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          {displayedPosts.length > 0 ? (
            <TouchableOpacity
              style={styles.spotlightLaunchPill}
              onPress={() => openFocusCard(0)}
              activeOpacity={0.82}
            >
              <Ionicons name="expand-outline" size={13} color="#FF6B72" />
              <Text style={styles.spotlightLaunchText}>Swipe Mode</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 30 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={VENT_RED}
          />
        }
      >
        {!profile.verifiedCrew ? (
          <CrewLockBanner message="Vent Room posting stays locked until your crew verification is approved." />
        ) : (
          <TouchableOpacity
            style={styles.quickComposer}
            activeOpacity={0.84}
            onPress={() => {
              VentFeedbackService.onCardFocus();
              setIsModalVisible(true);
            }}
          >
            <View style={styles.quickComposerAvatar}>
              <Text style={{ fontSize: 18 }}>🌋</Text>
            </View>
            <View style={styles.quickComposerCopy}>
              <Text style={styles.quickComposerPrompt}>Let off steam — zero comments, zero judgment</Text>
              <Text style={styles.quickComposerSub}>Tap to drop an anonymous vent · photo or 5s clip</Text>
            </View>
            <View style={styles.quickComposerIcons}>
              <View style={styles.quickComposerBtn}>
                <Ionicons name="image-outline" size={15} color="#38BDF8" />
              </View>
              <View style={[styles.quickComposerBtn, { backgroundColor: 'rgba(255, 47, 58, 0.16)' }]}>
                <Ionicons name="videocam-outline" size={15} color={VENT_RED} />
              </View>
            </View>
          </TouchableOpacity>
        )}

        {displayedPosts.length > 0 ? (
          <View style={styles.feedList}>
            {displayedPosts.map((post, index) => {
              const mood = getVentMood(post);
              const heat = getHeatLevel(post.upvotes);
              const tags = extractTags(post);
              const isAnon = post.isAnonymous !== false;

              return (
                <TouchableOpacity
                  key={post.id}
                  style={[
                    styles.storyCard,
                    { borderColor: isDark ? `${mood.accent}44` : `${mood.accent}35` },
                  ]}
                  activeOpacity={0.9}
                  onPress={() => openFocusCard(index)}
                >
                  <CardMoodBackdrop mood={mood} isDark={isDark} idKey={post.id} />
                  <View style={[styles.storyAccentBar, { backgroundColor: mood.accent }]} />

                  {/* Top Mood & Meta Row */}
                  <View style={styles.storyHeader}>
                    <View style={[styles.moodPill, { backgroundColor: mood.accentSoft, borderColor: `${mood.accent}55` }]}>
                      <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                      <Text style={[styles.moodPillText, { color: mood.accent }]}>{mood.label}</Text>
                    </View>

                    <View style={styles.storyHeaderRight}>
                      <Text style={styles.storyMetaText}>
                        {isAnon ? 'Anon Crew' : post.authorName} · {formatCompactTime(post.createdAt)}
                      </Text>
                      <TouchableOpacity
                        onPress={(e) => handleVentOptions(post, e)}
                        style={styles.moreBtn}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Ionicons name="ellipsis-horizontal" size={17} color={theme.colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Bold Editorial Vent Copy */}
                  <View style={styles.storyBody}>
                    <Text style={styles.storyTitle}>{post.title}</Text>
                    <Text style={styles.storyContent} numberOfLines={4}>
                      {renderStyledBody(post.content, mood.accent)}
                    </Text>
                  </View>

                  {/* Photo or 5s Video Clip */}
                  {post.videoUrl ? (
                    <View style={styles.mediaWrap}>
                      <VentVideoPlayer uri={post.videoUrl} durationSec={post.videoDurationSec} />
                    </View>
                  ) : post.imageUrl ? (
                    <View style={styles.mediaWrap}>
                      <Image source={{ uri: post.imageUrl }} style={styles.mediaImage} resizeMode="cover" />
                    </View>
                  ) : null}

                  {/* Airport & Topic Chips */}
                  {tags.length > 0 ? (
                    <View style={styles.tagRow}>
                      {tags.map((tag) => {
                        const isAirport = /^#[A-Z]{3}$/.test(tag);
                        return (
                          <TouchableOpacity
                            key={tag}
                            style={[
                              styles.tagChip,
                              isAirport && { backgroundColor: 'rgba(56, 189, 248, 0.14)', borderColor: 'rgba(56, 189, 248, 0.35)' },
                            ]}
                            onPress={(e) => {
                              e.stopPropagation();
                              setSearchQuery(tag.replace('#', ''));
                              setIsSearchOpen(true);
                            }}
                          >
                            <Text style={[styles.tagChipText, isAirport && { color: '#38BDF8' }]}>
                              {tag}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}

                  {/* Live Heat Bar */}
                  <View style={styles.heatRow}>
                    <View style={styles.heatTrack}>
                      <View
                        style={[
                          styles.heatFill,
                          { width: `${heat.pct}%`, backgroundColor: heat.color },
                        ]}
                      />
                    </View>
                    <Text style={[styles.heatLabel, { color: heat.color }]}>{heat.label}</Text>
                  </View>

                  {/* Upvote-Only Action Row (No Reply Button!) */}
                  <View style={styles.actionBar}>
                    <TouchableOpacity
                      style={[
                        styles.flameVoteBtn,
                        post.isUpvoted && {
                          backgroundColor: mood.accent,
                          borderColor: mood.accent,
                          shadowColor: mood.accent,
                          shadowOffset: { width: 0, height: 4 },
                          shadowOpacity: 0.45,
                          shadowRadius: 8,
                        },
                      ]}
                      onPress={(e) => void handleToggleUpvote(post, e)}
                      activeOpacity={0.78}
                    >
                      <Ionicons
                        name={post.isUpvoted ? 'flame' : 'flame-outline'}
                        size={17}
                        color={post.isUpvoted ? '#FFFFFF' : mood.accent}
                      />
                      <Text
                        style={[
                          styles.flameVoteText,
                          { color: post.isUpvoted ? '#FFFFFF' : theme.colors.text },
                        ]}
                      >
                        {post.upvotes > 0
                          ? `${post.upvotes} ${post.isUpvoted ? 'Felt!' : 'Feel this'}`
                          : 'Feel this'}
                      </Text>
                    </TouchableOpacity>

                    <View style={styles.actionRightCluster}>
                      <TouchableOpacity
                        style={styles.glassCircleBtn}
                        onPress={(e) => void handleShareVent(post, e)}
                        activeOpacity={0.75}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="share-outline" size={16} color={theme.colors.text} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.glassCircleBtn, post.isSaved && styles.glassCircleBtnSaved]}
                        onPress={(e) => void handleToggleSave(post, e)}
                        activeOpacity={0.75}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons
                          name={post.isSaved ? 'bookmark' : 'bookmark-outline'}
                          size={16}
                          color={post.isSaved ? theme.colors.accent : theme.colors.text}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <Text style={{ fontSize: 30 }}>🔥</Text>
            </View>
            <Text style={styles.emptyTitle}>
              {searchQuery
                ? 'No matching vents'
                : activeTab === 'SAVED'
                  ? 'No saved vents yet'
                  : 'The Vent Room is quiet'}
            </Text>
            <Text style={styles.emptyText}>
              {searchQuery
                ? 'Try clearing your search or checking another airport tag.'
                : activeTab === 'SAVED'
                  ? 'Bookmark any vent to keep it handy here.'
                  : 'Drop the first anonymous vent — no comments, just crew support.'}
            </Text>
            {searchQuery || activeTab !== 'LATEST' ? (
              <TouchableOpacity
                style={styles.resetButton}
                onPress={() => {
                  setSearchQuery('');
                  setActiveTab('LATEST');
                }}
              >
                <Text style={styles.resetButtonText}>Show All Vents</Text>
              </TouchableOpacity>
            ) : profile.verifiedCrew ? (
              <TouchableOpacity
                style={styles.resetButton}
                onPress={() => setIsModalVisible(true)}
              >
                <Text style={styles.resetButtonText}>Drop First Vent</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* FULL-SCREEN ANIMATED SWIPEABLE FOCUS SPOTLIGHT (In-Tree Overlay so iOS Share Works 100%!) */}
      {focusedPost ? (() => {
        const mood = getVentMood(focusedPost);
        const heat = getHeatLevel(focusedPost.upvotes);
        const tags = extractTags(focusedPost);
        const isAnon = focusedPost.isAnonymous !== false;

        return (
          <Animated.View
            style={[styles.focusOverlay, { opacity: focusBackdropOpacity }]}
          >
            {Platform.OS === 'ios' ? (
              <BlurView intensity={90} tint="dark" style={StyleSheet.absoluteFill} />
            ) : (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(6, 7, 13, 0.94)' }]} />
            )}

            {/* Top Spotlight Bar */}
            <View style={[styles.focusTopBar, { paddingTop: insets.top + 8 }]}>
              <View style={styles.focusProgressRow}>
                {displayedPosts.slice(0, Math.min(displayedPosts.length, 10)).map((p, idx) => (
                  <View
                    key={p.id}
                    style={[
                      styles.focusProgressSeg,
                      idx === focusedIndex && { backgroundColor: mood.accent },
                    ]}
                  />
                ))}
              </View>

              <View style={styles.focusHeaderControls}>
                <View style={[styles.moodPill, { backgroundColor: mood.accentSoft, borderColor: `${mood.accent}66` }]}>
                  <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                  <Text style={[styles.moodPillText, { color: mood.accent }]}>
                    {mood.label} · {(focusedIndex ?? 0) + 1}/{displayedPosts.length}
                  </Text>
                </View>

                <View style={styles.focusTopBtns}>
                  <TouchableOpacity
                    style={styles.focusTopCircle}
                    onPress={(e) => handleVentOptions(focusedPost, e)}
                  >
                    <Ionicons name="ellipsis-horizontal" size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.focusTopCircle}
                    onPress={() => closeFocusCard(true)}
                  >
                    <Ionicons name="close" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Swipeable Animated Hero Card */}
            <View style={styles.focusStage}>
              <Animated.View
                {...focusPanResponder.panHandlers}
                style={[
                  styles.focusCard,
                  {
                    borderColor: `${mood.accent}66`,
                    transform: [
                      { translateX: swipePan.x },
                      { translateY: swipePan.y },
                      { rotate: focusRotate },
                      { scale: Animated.multiply(focusScale, focusDragScale) },
                    ],
                  },
                ]}
              >
                <CardMoodBackdrop mood={mood} isDark={true} idKey={`focus-${focusedPost.id}`} />
                <View style={[styles.focusCardTopGlow, { backgroundColor: mood.accent }]} />

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.focusCardScroll}
                >
                  <TouchableOpacity activeOpacity={1} onPress={handleFocusSurfaceTap}>
                    <View style={styles.focusAuthorRow}>
                      <View style={[styles.focusAvatar, { backgroundColor: mood.accentSoft, borderColor: `${mood.accent}66` }]}>
                        <Ionicons name="flame" size={20} color={mood.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.focusAuthorName}>
                          {isAnon ? 'Anonymous Crew' : focusedPost.authorName}
                        </Text>
                        <Text style={styles.focusAuthorMeta}>
                          Verified Crew · {formatDistanceToNow(new Date(focusedPost.createdAt), { addSuffix: true })}
                        </Text>
                      </View>
                      <View style={[styles.heatBadgePill, { borderColor: `${heat.color}66`, backgroundColor: `${heat.color}22` }]}>
                        <Text style={[styles.heatBadgeText, { color: heat.color }]}>{heat.label}</Text>
                      </View>
                    </View>

                    <Text style={styles.focusTitle}>{focusedPost.title}</Text>
                    <Text style={styles.focusBody}>
                      {renderStyledBody(focusedPost.content, mood.accent)}
                    </Text>

                    {focusedPost.videoUrl ? (
                      <View style={styles.focusMediaWrap}>
                        <VentVideoPlayer
                          uri={focusedPost.videoUrl}
                          durationSec={focusedPost.videoDurationSec}
                          autoPlay
                          showNativeControls
                        />
                      </View>
                    ) : focusedPost.imageUrl ? (
                      <View style={styles.focusMediaWrap}>
                        <Image
                          source={{ uri: focusedPost.imageUrl }}
                          style={styles.focusMediaImage}
                          resizeMode="cover"
                        />
                      </View>
                    ) : null}

                    {tags.length > 0 ? (
                      <View style={styles.tagRow}>
                        {tags.map((tag) => (
                          <View
                            key={tag}
                            style={[
                              styles.tagChip,
                              /^#[A-Z]{3}$/.test(tag) && {
                                backgroundColor: 'rgba(56, 189, 248, 0.16)',
                                borderColor: 'rgba(56, 189, 248, 0.4)',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.tagChipText,
                                { color: /^#[A-Z]{3}$/.test(tag) ? '#38BDF8' : '#CBD5E1' },
                              ]}
                            >
                              {tag}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </TouchableOpacity>
                </ScrollView>

                {/* Floating Flame Burst Particles */}
                <View style={styles.burstLayer} pointerEvents="none">
                  {bursts.map((b) => (
                    <Animated.Text
                      key={b.id}
                      style={[
                        styles.burstEmoji,
                        {
                          opacity: b.anim.interpolate({
                            inputRange: [0, 0.2, 0.75, 1],
                            outputRange: [0, 1, 0.9, 0],
                          }),
                          transform: [
                            {
                              translateX: b.anim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [b.startX, b.driftX],
                              }),
                            },
                            {
                              translateY: b.anim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, -170],
                              }),
                            },
                            {
                              scale: b.anim.interpolate({
                                inputRange: [0, 0.3, 1],
                                outputRange: [0.5, 1.35, 0.85],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      {b.emoji}
                    </Animated.Text>
                  ))}
                </View>

                {/* Tactile Focus Action Footer (Upvote Only, Share, Save — NO COMMENTS!) */}
                <View style={styles.focusActionBar}>
                  <Animated.View style={{ flex: 1, transform: [{ scale: flamePulseScale }] }}>
                    <TouchableOpacity
                      style={[
                        styles.focusUpvoteBtn,
                        {
                          backgroundColor: focusedPost.isUpvoted ? mood.accent : 'rgba(255, 255, 255, 0.08)',
                          borderColor: focusedPost.isUpvoted ? mood.accent : `${mood.accent}77`,
                        },
                      ]}
                      activeOpacity={0.82}
                      onPress={() => void handleToggleUpvote(focusedPost)}
                    >
                      <Ionicons
                        name={focusedPost.isUpvoted ? 'flame' : 'flame-outline'}
                        size={20}
                        color={focusedPost.isUpvoted ? '#FFFFFF' : mood.accent}
                      />
                      <Text style={styles.focusUpvoteText}>
                        {focusedPost.isUpvoted ? 'Felt This!' : 'Feel This'} · {focusedPost.upvotes}
                      </Text>
                    </TouchableOpacity>
                  </Animated.View>

                  <TouchableOpacity
                    style={styles.focusIconBtn}
                    activeOpacity={0.8}
                    onPress={() => void handleShareVent(focusedPost)}
                  >
                    <Ionicons name="share-outline" size={20} color="#FFFFFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.focusIconBtn,
                      focusedPost.isSaved && { borderColor: theme.colors.accent, backgroundColor: theme.colors.accent + '28' },
                    ]}
                    activeOpacity={0.8}
                    onPress={() => void handleToggleSave(focusedPost)}
                  >
                    <Ionicons
                      name={focusedPost.isSaved ? 'bookmark' : 'bookmark-outline'}
                      size={20}
                      color={focusedPost.isSaved ? theme.colors.accent : '#FFFFFF'}
                    />
                  </TouchableOpacity>
                </View>
              </Animated.View>
            </View>

            {/* Bottom Swipe Hints & Quick Prev/Next */}
            <View style={[styles.focusFooterHints, { paddingBottom: Math.max(tabBarHeight, insets.bottom) + 12 }]}>
              <TouchableOpacity
                style={styles.focusStepPill}
                onPress={() => stepFocusCard('prev')}
                activeOpacity={0.8}
              >
                <Ionicons name="chevron-back" size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <Text style={styles.focusHintText}>
                Swipe left/right · Pull down to close · Double-tap 🔥
              </Text>

              <TouchableOpacity
                style={styles.focusStepPill}
                onPress={() => stepFocusCard('next')}
                activeOpacity={0.8}
              >
                <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        );
      })() : null}

      <CreatePostModal
        visible={isModalVisible}
        initialCategory={PostCategory.VENT}
        allowedCategories={[PostCategory.VENT]}
        onClose={() => setIsModalVisible(false)}
        onPost={handleCreateVent}
      />
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme, isDark = true) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    topBar: {
      overflow: 'hidden',
      paddingHorizontal: 14,
      paddingTop: 6,
      paddingBottom: 10,
      gap: 10,
      backgroundColor: isDark ? 'rgba(12, 13, 21, 0.8)' : 'rgba(255, 255, 255, 0.9)',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)',
    },
    topBarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    titleCluster: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    titleTextWrap: {
      flex: 1,
      minWidth: 0,
      alignItems: 'flex-start',
      gap: 2,
    },
    flameDot: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: VENT_RED,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: VENT_RED,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.5,
      shadowRadius: 6,
    },
    title: {
      color: theme.colors.text,
      fontSize: 19,
      lineHeight: 22,
      fontWeight: '900',
      letterSpacing: -0.4,
    },
    anonChip: {
      alignSelf: 'flex-start',
      paddingHorizontal: 7,
      paddingVertical: 1.5,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 47, 58, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255, 47, 58, 0.34)',
    },
    anonChipText: {
      color: '#FF6B72',
      fontSize: 9.5,
      fontWeight: '900',
    },
    topBarRight: {
      flexShrink: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    iconGlassBtn: {
      width: 33,
      height: 33,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)',
    },
    iconGlassBtnSoundOn: {
      backgroundColor: 'rgba(255, 47, 58, 0.14)',
      borderColor: 'rgba(255, 47, 58, 0.36)',
    },
    iconGlassBtnActive: {
      backgroundColor: VENT_RED,
      borderColor: VENT_RED,
    },
    postVentBtn: {
      height: 33,
      flexShrink: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: VENT_RED,
      shadowColor: VENT_RED,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.45,
      shadowRadius: 8,
    },
    postVentBtnText: {
      color: '#FFFFFF',
      fontSize: 12.5,
      fontWeight: '900',
    },
    disabled: {
      opacity: 0.45,
    },
    searchBarWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      height: 38,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.1)',
    },
    searchInput: {
      flex: 1,
      color: theme.colors.text,
      fontSize: 13.5,
      fontWeight: '600',
    },
    filterStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    filterPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
    },
    filterPillActive: {
      backgroundColor: VENT_RED,
      borderColor: VENT_RED,
    },
    filterPillText: {
      color: theme.colors.textMuted,
      fontSize: 12,
      fontWeight: '800',
    },
    filterPillTextActive: {
      color: '#FFFFFF',
    },
    spotlightLaunchPill: {
      marginLeft: 'auto',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 47, 58, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255, 47, 58, 0.36)',
    },
    spotlightLaunchText: {
      color: '#FF6B72',
      fontSize: 11.5,
      fontWeight: '900',
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 14,
      paddingTop: 12,
      gap: 13,
      maxWidth: 760,
      width: '100%',
      alignSelf: 'center',
    },
    quickComposer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      paddingHorizontal: 13,
      paddingVertical: 11,
      borderRadius: 20,
      backgroundColor: isDark ? 'rgba(255, 47, 58, 0.08)' : 'rgba(255, 255, 255, 0.96)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 47, 58, 0.32)' : 'rgba(255, 47, 58, 0.24)',
    },
    quickComposerAvatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: 'rgba(255, 47, 58, 0.16)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickComposerCopy: {
      flex: 1,
      gap: 2,
    },
    quickComposerPrompt: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: '900',
    },
    quickComposerSub: {
      color: theme.colors.textMuted,
      fontSize: 11,
      fontWeight: '600',
    },
    quickComposerIcons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    quickComposerBtn: {
      width: 31,
      height: 31,
      borderRadius: 16,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.06)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    feedList: {
      gap: 14,
    },
    storyCard: {
      overflow: 'hidden',
      borderRadius: 24,
      padding: 16,
      gap: 11,
      borderWidth: 1,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: isDark ? 0.35 : 0.08,
      shadowRadius: 16,
      elevation: 4,
    },
    storyAccentBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 3,
    },
    storyHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    moodPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: 1,
    },
    moodEmoji: {
      fontSize: 12,
    },
    moodPillText: {
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 0.2,
    },
    storyHeaderRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flexShrink: 1,
    },
    storyMetaText: {
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '700',
    },
    moreBtn: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    storyBody: {
      gap: 6,
    },
    storyTitle: {
      color: theme.colors.text,
      fontSize: 18.5,
      lineHeight: 24,
      fontWeight: '900',
      letterSpacing: -0.3,
    },
    storyContent: {
      color: isDark ? 'rgba(238, 242, 252, 0.9)' : 'rgba(15, 23, 42, 0.85)',
      fontSize: 14.5,
      lineHeight: 21,
      fontWeight: '500',
    },
    mediaWrap: {
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: 'rgba(0, 0, 0, 0.2)',
    },
    mediaImage: {
      width: '100%',
      aspectRatio: 16 / 10,
    },
    tagRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    tagChip: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
    },
    tagChipText: {
      color: theme.colors.textMuted,
      fontSize: 11,
      fontWeight: '800',
    },
    heatRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 2,
    },
    heatTrack: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.08)',
      overflow: 'hidden',
    },
    heatFill: {
      height: '100%',
      borderRadius: 2,
    },
    heatLabel: {
      fontSize: 10.5,
      fontWeight: '900',
      letterSpacing: 0.3,
    },
    actionBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(15, 23, 42, 0.08)',
    },
    flameVoteBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.1)',
    },
    flameVoteText: {
      fontSize: 13,
      fontWeight: '900',
    },
    actionRightCluster: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    glassCircleBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
    },
    glassCircleBtnSaved: {
      backgroundColor: theme.colors.accent + '22',
      borderColor: theme.colors.accent + '66',
    },

    // FULL-SCREEN ANIMATED FOCUS SPOTLIGHT STYLES
    focusOverlay: {
      ...StyleSheet.absoluteFillObject,
      zIndex: 999,
      justifyContent: 'space-between',
    },
    focusTopBar: {
      paddingHorizontal: 16,
      gap: 10,
      zIndex: 2,
    },
    focusProgressRow: {
      flexDirection: 'row',
      gap: 5,
    },
    focusProgressSeg: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    focusHeaderControls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    focusTopBtns: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    focusTopCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    focusStage: {
      flex: 1,
      paddingHorizontal: 16,
      paddingVertical: 14,
      justifyContent: 'center',
    },
    focusCard: {
      maxHeight: SCREEN_HEIGHT * 0.72,
      minHeight: SCREEN_HEIGHT * 0.52,
      borderRadius: 30,
      overflow: 'hidden',
      borderWidth: 1.5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 18 },
      shadowOpacity: 0.55,
      shadowRadius: 28,
      elevation: 12,
    },
    focusCardTopGlow: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 4,
      zIndex: 3,
    },
    focusCardScroll: {
      padding: 22,
      gap: 14,
    },
    focusAuthorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      marginBottom: 14,
    },
    focusAvatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    focusAuthorName: {
      color: '#FFFFFF',
      fontSize: 15.5,
      fontWeight: '900',
    },
    focusAuthorMeta: {
      color: 'rgba(226, 232, 240, 0.72)',
      fontSize: 12,
      fontWeight: '600',
      marginTop: 1,
    },
    heatBadgePill: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: 1,
    },
    heatBadgeText: {
      fontSize: 10.5,
      fontWeight: '900',
    },
    focusTitle: {
      color: '#FFFFFF',
      fontSize: 24,
      lineHeight: 30,
      fontWeight: '900',
      letterSpacing: -0.4,
      marginBottom: 12,
    },
    focusBody: {
      color: 'rgba(241, 245, 249, 0.92)',
      fontSize: 16.5,
      lineHeight: 25,
      fontWeight: '500',
      marginBottom: 16,
    },
    focusMediaWrap: {
      borderRadius: 18,
      overflow: 'hidden',
      marginBottom: 14,
    },
    focusMediaImage: {
      width: '100%',
      aspectRatio: 16 / 10,
    },
    burstLayer: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 72,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 20,
    },
    burstEmoji: {
      position: 'absolute',
      fontSize: 26,
    },
    focusActionBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 18,
      paddingVertical: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: 'rgba(255, 255, 255, 0.14)',
      backgroundColor: 'rgba(10, 11, 18, 0.55)',
    },
    focusUpvoteBtn: {
      height: 48,
      borderRadius: 24,
      borderWidth: 1.5,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    focusUpvoteText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '900',
    },
    focusIconBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.18)',
    },
    focusFooterHints: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      gap: 10,
    },
    focusStepPill: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    focusHintText: {
      flex: 1,
      textAlign: 'center',
      color: 'rgba(226, 232, 240, 0.72)',
      fontSize: 11.5,
      fontWeight: '700',
    },
    emptyState: {
      minHeight: 280,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      paddingHorizontal: 24,
    },
    emptyIconCircle: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: 'rgba(255, 47, 58, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255, 47, 58, 0.34)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      color: theme.colors.text,
      fontSize: 19,
      fontWeight: '900',
    },
    emptyText: {
      color: theme.colors.textMuted,
      fontSize: 13.5,
      fontWeight: '600',
      textAlign: 'center',
      lineHeight: 20,
      maxWidth: 300,
    },
    resetButton: {
      backgroundColor: VENT_RED,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 999,
      marginTop: 6,
    },
    resetButtonText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '900',
    },
  });
