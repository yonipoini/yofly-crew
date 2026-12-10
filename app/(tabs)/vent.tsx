import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { AppTheme, useTheme } from '../../src/theme/theme';
import { useAuth } from '../../src/context/AuthContext';
import { useProfile } from '../../src/context/ProfileContext';
import { AppSyncService } from '../../src/services/AppSyncService';
import { CommunityService } from '../../src/services/CommunityService';
import { ChatMediaService } from '../../src/services/ChatMediaService';
import { CrewLockBanner } from '../../src/components/CrewLockBanner';
import { CreatePostModal } from '../../src/components/CreatePostModal';
import { VentVideoPlayer } from '../../src/components/VentVideoPlayer';
import { Post, PostCategory } from '../../src/types/community';
import { ModerationService } from '../../src/services/ModerationService';

const VENT_RED = '#FF2F3A';
const VENT_CORAL = '#FF6B72';

type VentFilterTab = 'LATEST' | 'HOT' | 'SAVED';
type VentViewMode = 'FEED' | 'DECK';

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
  // Avoid duplicating hashtags at the very bottom if they are already rendered as clean chips
  const lines = content.trim().split('\n');
  if (lines.length > 1 && /^(#[A-Za-z0-9_]+\s*)+$/.test(lines[lines.length - 1].trim())) {
    return lines.slice(0, -1).join('\n').trim();
  }
  return content.trim();
};

const getRoleLabel = (role?: Post['authorRole']): string => {
  switch (role) {
    case 'PILOT':
      return 'Pilot';
    case 'FA':
      return 'Flight Attendant';
    case 'DISPATCH':
      return 'Dispatch';
    default:
      return 'Verified Crew';
  }
};

export default function VentRoomScreen() {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const { profile } = useProfile();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const tabBarHeight = useBottomTabBarHeight();
  const router = useRouter();

  const [posts, setPosts] = useState<Post[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [viewMode, setViewMode] = useState<VentViewMode>('FEED');
  const [activeTab, setActiveTab] = useState<VentFilterTab>('LATEST');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCardIndex, setActiveCardIndex] = useState(0);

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

  useEffect(() => {
    if (activeCardIndex >= displayedPosts.length && displayedPosts.length > 0) {
      setActiveCardIndex(0);
    }
  }, [activeCardIndex, displayedPosts.length]);

  const openVentThread = useCallback(
    (post: Post) => {
      router.push(`/post/${post.id}?category=${post.category}`);
    },
    [router]
  );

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
            'Your vent was posted, but video storage is still being enabled on the server. Photo attachments are live right away.'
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
      setActiveCardIndex(0);
      AppSyncService.emit('community');
    } catch (error) {
      console.error('Failed to create vent:', error);
      Alert.alert('Post Failed', error instanceof Error ? error.message : 'Unable to post your vent right now.');
    }
  };

  const handleToggleUpvote = async (post: Post) => {
    const currentUpvoteState = Boolean(post.isUpvoted);
    const optimisticCount = Math.max(0, post.upvotes + (currentUpvoteState ? -1 : 1));

    setPosts((prev) =>
      prev.map((item) =>
        item.id === post.id
          ? { ...item, isUpvoted: !currentUpvoteState, upvotes: optimisticCount }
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

  const handleToggleSave = async (post: Post) => {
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

  const handleShareVent = async (post: Post) => {
    try {
      await Share.share({
        title: post.title,
        message: `${post.title}\n\n${stripTrailingTagLine(post.content)}\n\n— Shared from YoFly Crew Vent Room`,
      });
    } catch (error) {
      console.warn('Share cancelled or failed:', error);
    }
  };

  const submitVentReport = async (vent: Post, reason: string) => {
    try {
      await ModerationService.reportContent('POST', vent.id, reason);
      await ModerationService.hidePost(vent.id);
      setPosts((prev) => {
        const updated = prev.filter((p) => p.id !== vent.id);
        setActiveCardIndex((curr) => (curr >= updated.length ? Math.max(0, updated.length - 1) : curr));
        return updated;
      });
      Alert.alert(
        'Report Submitted & Vent Removed',
        'Thank you. This vent has been immediately removed from your feed.\n\nYoFly Crew acts on all reports within 24 hours. Offending content will be removed and abusive users permanently ejected.\n\nDirect developer contact: admin@yoflycrew.com'
      );
    } catch {
      Alert.alert('Error', 'Failed to submit report.');
    }
  };

  const handleVentOptions = (vent: Post) => {
    Alert.alert(
      'Safety & Content Options',
      'YoFly Crew maintains a strict zero-tolerance policy against objectionable content. Reports are investigated and acted upon within 24 hours. Offending users will be ejected.',
      [
        {
          text: 'Hide This Vent (Remove from Feed)',
          onPress: async () => {
            await ModerationService.hidePost(vent.id);
            setPosts((prev) => {
              const updated = prev.filter((p) => p.id !== vent.id);
              setActiveCardIndex((curr) => (curr >= updated.length ? Math.max(0, updated.length - 1) : curr));
              return updated;
            });
            Alert.alert('Vent Removed', 'This vent has been immediately removed from your feed.');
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
              'Are you sure you want to block this user? All of their vents and posts will be removed from your view.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Block',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await ModerationService.blockUser(vent.authorId);
                      await ModerationService.hidePost(vent.id);
                      setPosts((prev) => {
                        const updated = prev.filter((p) => p.authorId !== vent.authorId);
                        setActiveCardIndex((curr) => (curr >= updated.length ? Math.max(0, updated.length - 1) : curr));
                        return updated;
                      });
                      Alert.alert('Author Blocked', 'This author has been blocked and their content removed.');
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
              `mailto:admin@yoflycrew.com?subject=Report%20Inappropriate%20Vent&body=Vent%20ID:%20${vent.id}%0APlease%20describe%20the%20issue:`
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const renderStyledBody = (text: string) => {
    const cleanText = stripTrailingTagLine(text);
    const parts = cleanText.split(/(#[A-Za-z0-9_]+)/g);
    return parts.map((part, idx) =>
      part.startsWith('#') ? (
        <Text key={`${part}-${idx}`} style={styles.inlineHashtag}>
          {part}
        </Text>
      ) : (
        <Text key={`${idx}`}>{part}</Text>
      )
    );
  };

  const renderSocialVentCard = (post: Post, isDeck = false) => {
    const tags = extractTags(post);
    const isHot = post.upvotes >= 5;
    const isAnon = post.isAnonymous !== false;
    const authorLabel = isAnon ? 'Anonymous Crew' : post.authorName;
    const subtitleLabel = isAnon ? 'Verified Crew · Vent Room' : getRoleLabel(post.authorRole);
    const cleanBody = stripTrailingTagLine(post.content);

    return (
      <TouchableOpacity
        key={post.id}
        style={[styles.socialCard, isHot && styles.socialCardHot, isDeck && styles.deckCard]}
        activeOpacity={0.88}
        onPress={() => openVentThread(post)}
      >
        {/* Top Glow Accent for Hot / Deck Posts */}
        {isHot || isDeck ? <View style={styles.cardAccentLine} /> : null}

        {/* Social Author Header */}
        <View style={styles.cardHeader}>
          <View style={styles.authorLeft}>
            <View style={[styles.avatarRing, isAnon && styles.avatarRingAnon]}>
              {!isAnon && post.authorAvatar ? (
                <Image source={{ uri: post.authorAvatar }} style={styles.avatarImage} />
              ) : (
                <Ionicons
                  name={isAnon ? 'flame' : 'person'}
                  size={18}
                  color={isAnon ? VENT_RED : theme.colors.accent}
                />
              )}
              <View style={styles.verifiedDot}>
                <Ionicons name="checkmark" size={8} color="#FFFFFF" />
              </View>
            </View>

            <View style={styles.authorMetaWrap}>
              <View style={styles.authorNameRow}>
                <Text style={styles.authorName} numberOfLines={1}>
                  {authorLabel}
                </Text>
                <Text style={styles.timeSeparator}>·</Text>
                <Text style={styles.timeText}>{formatCompactTime(post.createdAt)}</Text>
                {isHot ? (
                  <View style={styles.hotPill}>
                    <Ionicons name="flame" size={10} color="#FF9F1C" />
                    <Text style={styles.hotPillText}>Hot</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.authorSub} numberOfLines={1}>
                {subtitleLabel}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => handleVentOptions(post)}
            style={styles.moreBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="ellipsis-horizontal" size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Post Title & Body */}
        <View style={styles.cardBody}>
          <Text style={[styles.postTitle, isDeck && styles.deckPostTitle]}>{post.title}</Text>
          <Text
            style={[styles.postContent, isDeck && styles.deckPostContent]}
            numberOfLines={isDeck ? 10 : 5}
          >
            {renderStyledBody(post.content)}
          </Text>
          {!isDeck && cleanBody.length > 220 ? (
            <Text style={styles.readMoreLink}>Read full vent →</Text>
          ) : null}
        </View>

        {/* Real Photo or 5-Second Video Clip */}
        {post.videoUrl ? (
          <View style={styles.mediaWrap}>
            <VentVideoPlayer
              uri={post.videoUrl}
              durationSec={post.videoDurationSec}
              autoPlay={isDeck}
            />
          </View>
        ) : post.imageUrl ? (
          <View style={styles.mediaWrap}>
            <Image source={{ uri: post.imageUrl }} style={styles.mediaImage} resizeMode="cover" />
          </View>
        ) : null}

        {/* Airport & Topic Hashtag Chips */}
        {tags.length > 0 ? (
          <View style={styles.tagRow}>
            {tags.map((tag) => {
              const isAirport = /^#[A-Z]{3}$/.test(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagChip, isAirport && styles.tagChipAirport]}
                  activeOpacity={0.75}
                  onPress={() => {
                    setSearchQuery(tag.replace('#', ''));
                    setIsSearchOpen(true);
                    setViewMode('FEED');
                  }}
                >
                  <Text style={[styles.tagChipText, isAirport && styles.tagChipTextAirport]}>{tag}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {/* Zero-Judgment Upvote-Only Action Bar (No Comments, No Downvotes) */}
        <View style={styles.actionBar}>
          <View style={styles.actionBarLeft}>
            <TouchableOpacity
              style={[styles.actionPill, post.isUpvoted && styles.actionPillFlameActive]}
              onPress={() => void handleToggleUpvote(post)}
              activeOpacity={0.75}
            >
              <Ionicons
                name={post.isUpvoted ? 'flame' : 'flame-outline'}
                size={17}
                color={post.isUpvoted ? VENT_RED : theme.colors.textMuted}
              />
              <Text style={[styles.actionPillText, post.isUpvoted && styles.actionPillTextFlame]}>
                {post.upvotes > 0
                  ? `${post.upvotes} ${post.isUpvoted ? 'Felt' : 'Feel this'}`
                  : 'Feel this'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionIconBtn}
              onPress={() => void handleShareVent(post)}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="paper-plane-outline" size={16} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.actionBarRight}>
            <TouchableOpacity
              style={[styles.bookmarkBtn, post.isSaved && styles.bookmarkBtnActive]}
              onPress={() => void handleToggleSave(post)}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={post.isSaved ? 'bookmark' : 'bookmark-outline'}
                size={17}
                color={post.isSaved ? theme.colors.accent : theme.colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        </View>

        {isDeck ? (
          <View style={styles.deckTapHint}>
            <Ionicons name="expand-outline" size={13} color={theme.colors.textMuted} />
            <Text style={styles.deckTapHintText}>Tap card to read full vent</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  const activeDeckPost = displayedPosts[activeCardIndex];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Slim Liquid Glass Social Top Bar */}
      <View style={styles.topBar}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={65} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}

        <View style={styles.topBarRow}>
          <View style={styles.titleCluster}>
            <View style={styles.flameDot}>
              <Ionicons name="flame" size={15} color="#FFFFFF" />
            </View>
            <View>
              <View style={styles.titleLine}>
                <Text style={styles.title}>Vent Room</Text>
                <View style={styles.anonChip}>
                  <Ionicons name="shield-checkmark" size={10} color={VENT_RED} />
                  <Text style={styles.anonChipText}>Anon Crew</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.topBarRight}>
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
                size={16}
                color={isSearchOpen ? '#FFFFFF' : theme.colors.text}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.postVentBtn, !profile.verifiedCrew && styles.disabled]}
              onPress={() => profile.verifiedCrew && setIsModalVisible(true)}
              disabled={!profile.verifiedCrew}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.postVentBtnText}>Vent</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Expandable Search Input */}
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

        {/* Social Filter & View Strip */}
        <View style={styles.filterStrip}>
          <View style={styles.filterTabsRow}>
            {(
              [
                { id: 'LATEST', label: 'Latest', icon: 'time-outline' },
                { id: 'HOT', label: 'Trending', icon: 'flame-outline' },
                { id: 'SAVED', label: 'Saved', icon: 'bookmark-outline' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                  onPress={() => setActiveTab(tab.id)}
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
          </View>

          <View style={styles.viewModeSegment}>
            <TouchableOpacity
              style={[styles.viewSegBtn, viewMode === 'FEED' && styles.viewSegBtnActive]}
              onPress={() => setViewMode('FEED')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="list"
                size={14}
                color={viewMode === 'FEED' ? '#FFFFFF' : theme.colors.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewSegBtn, viewMode === 'DECK' && styles.viewSegBtnActive]}
              onPress={() => setViewMode('DECK')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="albums-outline"
                size={14}
                color={viewMode === 'DECK' ? '#FFFFFF' : theme.colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 28 }]}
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
          /* Inline Threads / X-Style Quick Composer Card */
          <TouchableOpacity
            style={styles.quickComposer}
            activeOpacity={0.82}
            onPress={() => setIsModalVisible(true)}
          >
            <View style={styles.quickComposerAvatar}>
              <Ionicons name="eye-off" size={17} color={VENT_RED} />
            </View>
            <View style={styles.quickComposerCopy}>
              <Text style={styles.quickComposerPrompt}>
                Rough leg, scheduling, or wild passenger?
              </Text>
              <Text style={styles.quickComposerSub}>
                No comments, upvotes only · add photo or 5s clip
              </Text>
            </View>
            <View style={styles.quickComposerIcons}>
              <View style={styles.quickComposerBtn}>
                <Ionicons name="image-outline" size={15} color={theme.colors.accent} />
              </View>
              <View style={styles.quickComposerBtn}>
                <Ionicons name="videocam-outline" size={15} color={VENT_RED} />
              </View>
            </View>
          </TouchableOpacity>
        )}

        {displayedPosts.length > 0 ? (
          viewMode === 'FEED' ? (
            <View style={styles.feedList}>
              {displayedPosts.map((post) => renderSocialVentCard(post, false))}
            </View>
          ) : (
            <View style={styles.deckWrap}>
              {/* Sleek Deck Progress Dots */}
              <View style={styles.deckProgressRow}>
                <View style={styles.deckProgressTrack}>
                  <View
                    style={[
                      styles.deckProgressFill,
                      { width: `${((activeCardIndex + 1) / displayedPosts.length) * 100}%` },
                    ]}
                  />
                </View>
                <Text style={styles.deckCounter}>
                  {activeCardIndex + 1} / {displayedPosts.length}
                </Text>
              </View>

              {activeDeckPost ? renderSocialVentCard(activeDeckPost, true) : null}

              {/* Crisp Deck Navigation Bar */}
              <View style={styles.deckNavRow}>
                <TouchableOpacity
                  style={styles.deckNavBtn}
                  onPress={() =>
                    setActiveCardIndex((prev) =>
                      prev === 0 ? displayedPosts.length - 1 : prev - 1
                    )
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons name="chevron-back" size={18} color={theme.colors.text} />
                  <Text style={styles.deckNavBtnText}>Previous</Text>
                </TouchableOpacity>

                {activeDeckPost ? (
                  <TouchableOpacity
                    style={styles.deckOpenThreadBtn}
                    onPress={() => openVentThread(activeDeckPost)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="expand-outline" size={15} color="#FFFFFF" />
                    <Text style={styles.deckOpenThreadText}>View Full Vent</Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={styles.deckNavBtn}
                  onPress={() =>
                    setActiveCardIndex((prev) => (prev + 1) % displayedPosts.length)
                  }
                  activeOpacity={0.8}
                >
                  <Text style={styles.deckNavBtnText}>Next</Text>
                  <Ionicons name="chevron-forward" size={18} color={theme.colors.text} />
                </TouchableOpacity>
              </View>
            </View>
          )
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <Ionicons
                name={activeTab === 'SAVED' ? 'bookmark-outline' : 'flame-outline'}
                size={32}
                color={VENT_RED}
              />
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
                ? 'Try clearing your search or checking a different airport tag.'
                : activeTab === 'SAVED'
                  ? 'Tap the bookmark icon on any vent to save it here for later.'
                  : 'Be the first crew member to let off some steam anonymously.'}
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
                <Text style={styles.resetButtonText}>Post First Vent</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </ScrollView>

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
      backgroundColor: isDark ? 'rgba(12, 13, 21, 0.78)' : 'rgba(255, 255, 255, 0.88)',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)',
    },
    topBarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    titleCluster: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    titleLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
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
      shadowOpacity: 0.45,
      shadowRadius: 6,
    },
    title: {
      color: theme.colors.text,
      fontSize: 21,
      lineHeight: 25,
      fontWeight: '900',
      letterSpacing: -0.4,
    },
    anonChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 47, 58, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255, 47, 58, 0.34)',
    },
    anonChipText: {
      color: VENT_CORAL,
      fontSize: 10.5,
      fontWeight: '800',
    },
    topBarRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    iconGlassBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)',
    },
    iconGlassBtnActive: {
      backgroundColor: VENT_RED,
      borderColor: VENT_RED,
    },
    postVentBtn: {
      height: 34,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: VENT_RED,
      shadowColor: VENT_RED,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 6,
    },
    postVentBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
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
      justifyContent: 'space-between',
      gap: 8,
    },
    filterTabsRow: {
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
    viewModeSegment: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 2,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.06)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
    },
    viewSegBtn: {
      width: 30,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    viewSegBtnActive: {
      backgroundColor: VENT_RED,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 14,
      paddingTop: 12,
      gap: 12,
      maxWidth: 760,
      width: '100%',
      alignSelf: 'center',
    },
    quickComposer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 18,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.92)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 47, 58, 0.28)' : 'rgba(255, 47, 58, 0.22)',
    },
    quickComposerAvatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: 'rgba(255, 47, 58, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255, 47, 58, 0.32)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickComposerCopy: {
      flex: 1,
      gap: 2,
    },
    quickComposerPrompt: {
      color: theme.colors.text,
      fontSize: 13.5,
      fontWeight: '800',
    },
    quickComposerSub: {
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '600',
    },
    quickComposerIcons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    quickComposerBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.06)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    feedList: {
      gap: 12,
    },
    socialCard: {
      overflow: 'hidden',
      borderRadius: 20,
      padding: 15,
      gap: 11,
      backgroundColor: isDark ? 'rgba(22, 24, 36, 0.84)' : 'rgba(255, 255, 255, 0.96)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.28 : 0.06,
      shadowRadius: 14,
      elevation: 3,
    },
    socialCardHot: {
      borderColor: isDark ? 'rgba(255, 47, 58, 0.35)' : 'rgba(255, 47, 58, 0.25)',
    },
    deckCard: {
      minHeight: 340,
      padding: 18,
      justifyContent: 'space-between',
    },
    cardAccentLine: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 2.5,
      backgroundColor: VENT_RED,
      opacity: 0.85,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    authorLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    avatarRing: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(56, 189, 248, 0.12)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(56, 189, 248, 0.25)',
    },
    avatarRingAnon: {
      backgroundColor: 'rgba(255, 47, 58, 0.15)',
      borderColor: 'rgba(255, 47, 58, 0.36)',
    },
    avatarImage: {
      width: 38,
      height: 38,
      borderRadius: 19,
    },
    verifiedDot: {
      position: 'absolute',
      right: -1,
      bottom: -1,
      width: 15,
      height: 15,
      borderRadius: 8,
      backgroundColor: '#10B981',
      borderWidth: 1.5,
      borderColor: isDark ? '#161824' : '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    authorMetaWrap: {
      flex: 1,
      gap: 2,
    },
    authorNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      flexWrap: 'nowrap',
    },
    authorName: {
      color: theme.colors.text,
      fontSize: 14.5,
      fontWeight: '800',
      flexShrink: 1,
    },
    timeSeparator: {
      color: theme.colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
    },
    timeText: {
      color: theme.colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
    },
    hotPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingHorizontal: 6,
      paddingVertical: 1.5,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 159, 28, 0.16)',
      borderWidth: 1,
      borderColor: 'rgba(255, 159, 28, 0.35)',
    },
    hotPillText: {
      color: '#FF9F1C',
      fontSize: 10,
      fontWeight: '900',
    },
    authorSub: {
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '600',
    },
    moreBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardBody: {
      gap: 6,
    },
    postTitle: {
      color: theme.colors.text,
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '900',
      letterSpacing: -0.2,
    },
    deckPostTitle: {
      fontSize: 20,
      lineHeight: 26,
    },
    postContent: {
      color: isDark ? 'rgba(236, 240, 250, 0.88)' : 'rgba(15, 23, 42, 0.84)',
      fontSize: 14.5,
      lineHeight: 21,
      fontWeight: '500',
    },
    deckPostContent: {
      fontSize: 15.5,
      lineHeight: 23,
    },
    inlineHashtag: {
      color: VENT_CORAL,
      fontWeight: '800',
    },
    readMoreLink: {
      color: VENT_CORAL,
      fontSize: 12.5,
      fontWeight: '800',
      marginTop: 2,
    },
    mediaWrap: {
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.04)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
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
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(15, 23, 42, 0.08)',
    },
    tagChipAirport: {
      backgroundColor: 'rgba(56, 189, 248, 0.12)',
      borderColor: 'rgba(56, 189, 248, 0.34)',
    },
    tagChipText: {
      color: theme.colors.textMuted,
      fontSize: 11,
      fontWeight: '800',
    },
    tagChipTextAirport: {
      color: '#38BDF8',
    },
    actionBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 10,
      marginTop: 2,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
    },
    actionBarLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    actionBarRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    actionPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(15, 23, 42, 0.045)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.07)',
    },
    actionPillFlameActive: {
      backgroundColor: 'rgba(255, 47, 58, 0.16)',
      borderColor: 'rgba(255, 47, 58, 0.44)',
    },
    actionPillText: {
      color: theme.colors.textMuted,
      fontSize: 12.5,
      fontWeight: '800',
    },
    actionPillTextFlame: {
      color: VENT_RED,
    },
    actionIconBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.04)',
    },
    bookmarkBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.04)',
    },
    bookmarkBtnActive: {
      backgroundColor: theme.colors.accent + '1E',
    },
    deckWrap: {
      gap: 12,
    },
    deckProgressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 2,
    },
    deckProgressTrack: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.1)',
      overflow: 'hidden',
    },
    deckProgressFill: {
      height: '100%',
      borderRadius: 2,
      backgroundColor: VENT_RED,
    },
    deckCounter: {
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '800',
    },
    deckTapHint: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingTop: 4,
    },
    deckTapHintText: {
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '700',
    },
    deckNavRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    deckNavBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: 14,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.06)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
    },
    deckNavBtnText: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: '800',
    },
    deckOpenThreadBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 11,
      borderRadius: 14,
      backgroundColor: VENT_RED,
    },
    deckOpenThreadText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '900',
    },
    emptyState: {
      minHeight: 280,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      paddingHorizontal: 24,
    },
    emptyIconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: 'rgba(255, 47, 58, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255, 47, 58, 0.3)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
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
      paddingHorizontal: 18,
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
