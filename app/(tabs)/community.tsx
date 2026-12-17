import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { AppTheme, useTheme } from '../../src/theme/theme';
import { useAuth } from '../../src/context/AuthContext';
import { useProfile } from '../../src/context/ProfileContext';
import { AppSyncService } from '../../src/services/AppSyncService';
import { CrewLockBanner } from '../../src/components/CrewLockBanner';
import { PostCard } from '../../src/components/PostCard';
import { CreatePostModal } from '../../src/components/CreatePostModal';
import { ChatRoom } from '../../src/types/chat';
import { Post, PostCategory } from '../../src/types/community';
import { CommunityService } from '../../src/services/CommunityService';
import { ChatService } from '../../src/services/ChatService';
import { ChatMediaService } from '../../src/services/ChatMediaService';
import { NotificationInboxService } from '../../src/services/NotificationInboxService';
import { ModerationService } from '../../src/services/ModerationService';

type CommunityViewMode = 'FOR_YOU' | 'LOCAL' | 'CATEGORIES' | 'SAVED';

type CommunityChannel = {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
  mode: CommunityViewMode;
  category?: PostCategory | 'ALL';
  searchHint?: string;
};

const COMMUNITY_CHANNELS: CommunityChannel[] = [
  {
    id: 'for-you',
    label: 'For You',
    icon: 'sparkles-outline',
    description: 'Latest posts from your base, saved topics, and crew discussions.',
    mode: 'FOR_YOU',
    category: 'ALL',
  },
  {
    id: 'local-base',
    label: 'Base',
    icon: 'airplane-outline',
    description: 'Airport-specific intel from your base and favorite hubs.',
    mode: 'LOCAL',
    category: 'ALL',
    searchHint: 'base airport local tips shuttle hotels tsa',
  },
  {
    id: 'ops-alerts',
    label: 'Ops',
    icon: 'warning-outline',
    description: 'Delays, airport updates, and operational chatter.',
    mode: 'CATEGORIES',
    category: PostCategory.NEWS,
    searchHint: 'delay tsa kcm gate weather ops alert',
  },
  {
    id: 'hotels',
    label: 'Hotels',
    icon: 'bed-outline',
    description: 'Hotel condition, shuttle pickup, quiet rooms, and nearby basics.',
    mode: 'CATEGORIES',
    category: PostCategory.TIP,
    searchHint: 'hotel shuttle room pickup quiet breakfast',
  },
  {
    id: 'crash-pads',
    label: 'Pads',
    icon: 'home-outline',
    description: 'Crash pad leads, commuting setups, and base housing notes.',
    mode: 'CATEGORIES',
    category: PostCategory.DEAL,
    searchHint: 'crash pad commuter room rent reserve',
  },
  {
    id: 'food-finds',
    label: 'Food',
    icon: 'fast-food-outline',
    description: 'Food, coffee, groceries, and quick crew reset spots.',
    mode: 'CATEGORIES',
    category: PostCategory.TIP,
    searchHint: 'food coffee grocery meal layover',
  },
  {
    id: 'questions',
    label: 'Q&A',
    icon: 'help-circle-outline',
    description: 'Ask working crew for fast answers before report or commute.',
    mode: 'CATEGORIES',
    category: PostCategory.QUESTION,
  },
  {
    id: 'deals',
    label: 'Deals',
    icon: 'pricetag-outline',
    description: 'Crew discounts, local finds, and swaps.',
    mode: 'CATEGORIES',
    category: PostCategory.DEAL,
  },
  {
    id: 'stories',
    label: 'Stories',
    icon: 'reader-outline',
    description: 'Crew stories, wins, and lessons from the line.',
    mode: 'CATEGORIES',
    category: PostCategory.STORY,
  },
  {
    id: 'saved',
    label: 'Saved',
    icon: 'bookmark-outline',
    description: 'Bookmarked threads and tips you saved for later.',
    mode: 'SAVED',
    category: 'ALL',
  },
];

export default function CommunityScreen() {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const { profile } = useProfile();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const tabBarHeight = useBottomTabBarHeight();
  const [posts, setPosts] = useState<Post[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [viewMode, setViewMode] = useState<CommunityViewMode>('FOR_YOU');
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | 'ALL'>('ALL');
  const [selectedChannelId, setSelectedChannelId] = useState('for-you');
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const router = useRouter();

  const loadPosts = useCallback(async () => {
    const data = await CommunityService.getPosts(undefined, user?.id);
    setPosts(data);
  }, [user?.id]);

  const loadChatRooms = useCallback(async () => {
    if (!user?.id) {
      setChatRooms([]);
      return;
    }

    setChatRooms(
      await ChatService.getRoomIndex(user.id, {
        baseAirport: profile.baseAirport,
        favoriteAirports: profile.preferences.favoriteAirports,
      })
    );
  }, [profile.baseAirport, profile.preferences.favoriteAirports, user?.id]);

  useFocusEffect(
    useCallback(() => {
      void loadPosts();
      void loadChatRooms();
    }, [loadChatRooms, loadPosts])
  );

  useEffect(() => {
    return AppSyncService.subscribe((event) => {
      if (event === 'community') {
        void loadPosts();
      }
    });
  }, [loadPosts]);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const subscription = NotificationInboxService.subscribeToInbox(user.id, () => {
      void loadChatRooms();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadChatRooms, user?.id]);

  const localAirportCodes = useMemo(
    () =>
      Array.from(
        new Set([profile.baseAirport, ...profile.preferences.favoriteAirports].filter(Boolean))
      ).map((code) => code.toUpperCase()),
    [profile.baseAirport, profile.preferences.favoriteAirports]
  );

  const unreadRoomCount = chatRooms.filter((room) => (room.unreadCount || 0) > 0).length;
  const baseLabel = profile.baseAirport || 'HUB';

  const selectedChannel =
    COMMUNITY_CHANNELS.find((channel) => channel.id === selectedChannelId) || COMMUNITY_CHANNELS[0];

  const composerInitialCategory =
    selectedChannel.category && selectedChannel.category !== 'ALL'
      ? selectedChannel.category
      : PostCategory.STORY;

  const composerInitialTopicTags = useMemo(
    () =>
      selectedChannel.id === 'hotels'
        ? ['Hotels']
        : selectedChannel.id === 'crash-pads'
          ? ['Crash Pads']
          : selectedChannel.id === 'deals'
            ? ['Deals']
            : selectedChannel.id === 'ops-alerts'
              ? ['Safety']
              : [],
    [selectedChannel.id]
  );

  const composerInitialAirportTag = selectedChannel.mode === 'LOCAL' ? profile.baseAirport : '';

  const filteredPosts = posts.filter((post) => {
    if (ModerationService.isUserBlockedSync(post.authorId) || ModerationService.isPostHiddenSync(post.id)) {
      return false;
    }
    const query = searchQuery.trim().toLowerCase();
    const searchableText = [
      post.title,
      post.content,
      post.category,
      post.authorName,
      post.authorRole,
      post.airportCode,
      ...(post.topicTags || []),
    ]
      .join(' ')
      .toLowerCase();
    const matchesSearch = !query || searchableText.includes(query);
    const isCommunityPost = post.category !== PostCategory.VENT;
    const matchesMode =
      viewMode === 'FOR_YOU' ||
      viewMode === 'CATEGORIES' ||
      (viewMode === 'SAVED' && post.isSaved) ||
      (viewMode === 'LOCAL' &&
        (post.postScope === 'LOCAL' ||
          (post.airportCode && localAirportCodes.includes(post.airportCode.toUpperCase())) ||
          localAirportCodes.some((code) =>
            `${post.title} ${post.content}`.toUpperCase().includes(code)
          )));
    const matchesCategory = selectedCategory === 'ALL' || post.category === selectedCategory;

    return isCommunityPost && matchesSearch && matchesMode && matchesCategory;
  });

  const trendingTopics = useMemo(() => {
    const topicCounts = new Map<string, number>();

    posts.forEach((post) => {
      const hashtags = post.content.match(/#[A-Za-z0-9_]+/g) || [];
      hashtags.forEach((tag) => {
        topicCounts.set(tag, (topicCounts.get(tag) || 0) + 1);
      });
    });

    return [...topicCounts.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .slice(0, 6)
      .map(([label]) => label);
  }, [posts]);

  const emptyMessage =
    searchQuery.trim().length > 0
      ? 'No discussions match that search yet.'
      : viewMode === 'SAVED'
        ? 'No saved posts yet. Bookmark threads to keep them handy.'
        : viewMode === 'LOCAL'
          ? `No local crew posts mention ${localAirportCodes.join(', ') || 'your base'} yet.`
          : 'No crew discussions yet. Verified crew can start the first thread.';

  const roomSearchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    return COMMUNITY_CHANNELS.filter((channel) =>
      [channel.label, channel.description, channel.mode, channel.category, channel.searchHint]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    ).slice(0, 5);
  }, [searchQuery]);

  const airportSearchResults = useMemo(() => {
    const query = searchQuery.trim().toUpperCase();
    if (!query) return [];

    const airportCodes = new Set<string>();
    posts.forEach((post) => {
      if (post.category !== PostCategory.VENT && post.airportCode) {
        airportCodes.add(post.airportCode.toUpperCase());
      }
    });
    localAirportCodes.forEach((code) => airportCodes.add(code));

    return [...airportCodes].filter((code) => code.includes(query)).slice(0, 5);
  }, [localAirportCodes, posts, searchQuery]);

  const tagSearchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    const tags = new Set<string>();
    posts.forEach((post) => {
      if (post.category === PostCategory.VENT) return;
      (post.topicTags || []).forEach((tag) => tags.add(tag));
      const hashtags = post.content.match(/#[A-Za-z0-9_]+/g) || [];
      hashtags.forEach((tag) => tags.add(tag.replace(/^#/, '')));
    });

    return [...tags].filter((tag) => tag.toLowerCase().includes(query)).slice(0, 6);
  }, [posts, searchQuery]);

  const hasGroupedSearchResults =
    searchQuery.trim().length > 0 &&
    (roomSearchResults.length > 0 || airportSearchResults.length > 0 || tagSearchResults.length > 0);

  const handleSelectChannel = (channel: CommunityChannel) => {
    setSelectedChannelId(channel.id);
    setViewMode(channel.mode);
    setSelectedCategory(channel.category || 'ALL');
  };

  const handleOpenChatRoom = async (room: ChatRoom) => {
    if (user?.id) {
      await NotificationInboxService.markRoomAsRead(user.id, room.id);
      void loadChatRooms();
    }

    router.push({
      pathname: '/chat/[roomId]',
      params: {
        roomId: room.id,
        name: room.name,
        city: room.city,
        memberCount: String(room.memberCount),
      },
    });
  };

  const handleCreatePost = async (
    title: string,
    content: string,
    category: PostCategory,
    isAnonymous: boolean,
    airportCode?: string,
    topicTags?: string[],
    photoUri?: string | null
  ) => {
    try {
      let finalPhotoPath = undefined;
      if (photoUri && user?.id) {
        try {
          finalPhotoPath = await ChatMediaService.uploadAttachment(user.id, photoUri);
        } catch (uploadErr) {
          console.warn('Failed to upload attachment:', uploadErr);
        }
      }

      const newPost = await CommunityService.createPost({
        title,
        content,
        category,
        isAnonymous,
        airportCode,
        topicTags,
        postScope: airportCode ? 'LOCAL' : 'GLOBAL',
        imageUrl: finalPhotoPath,
      } as any);
      setPosts((prev) => [newPost, ...prev]);
      setSelectedCategory(category);
      setIsModalVisible(false);
      AppSyncService.emit('community');
    } catch (err) {
      console.error('Failed to create post:', err);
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
      const result = await CommunityService.toggleUpvote(post.id, currentUpvoteState, post.upvotes);
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? { ...item, isUpvoted: result.isUpvoted, upvotes: result.upvotes }
            : item
        )
      );
      AppSyncService.emit('community');
    } catch (error) {
      console.error('Failed to toggle post upvote:', error);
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
      console.error('Failed to toggle saved post:', error);
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id ? { ...item, isSaved: currentSavedState } : item
        )
      );
      Alert.alert('Action Blocked', error instanceof Error ? error.message : 'Unable to complete action.');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Slim Liquid Glass Top Bar */}
      <View style={styles.topBar}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={60} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}
        <View style={styles.topBarRow}>
          <View style={styles.titleCluster}>
            <Text style={styles.headerTitle}>Crew</Text>
            <View style={styles.baseChip}>
              <Ionicons name="airplane" size={11} color={theme.colors.accent} />
              <Text style={styles.baseChipText}>{baseLabel}</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.glassPillBtn}
              onPress={() => router.push('/chat')}
              activeOpacity={0.8}
            >
              <Ionicons name="chatbubbles-outline" size={15} color={theme.colors.text} />
              <Text style={styles.glassPillText}>Rooms</Text>
              {unreadRoomCount > 0 ? (
                <View style={styles.unreadDot}>
                  <Text style={styles.unreadDotText}>{unreadRoomCount > 9 ? '9+' : unreadRoomCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.postBtn, !profile.verifiedCrew && styles.postBtnDisabled]}
              onPress={() => profile.verifiedCrew && setIsModalVisible(true)}
              disabled={!profile.verifiedCrew}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={16} color={theme.colors.background} />
              <Text style={styles.postBtnText}>Post</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Single Sleek Horizontal Channel Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.channelStrip}
        >
          {COMMUNITY_CHANNELS.map((channel) => {
            const active = selectedChannelId === channel.id;
            return (
              <TouchableOpacity
                key={channel.id}
                style={[styles.channelPill, active && styles.channelPillActive]}
                onPress={() => handleSelectChannel(channel)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={channel.icon}
                  size={13}
                  color={active ? theme.colors.background : theme.colors.textMuted}
                />
                <Text style={[styles.channelPillText, active && styles.channelPillTextActive]}>
                  {channel.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.pageScroll}
        contentContainerStyle={[styles.pageScrollContent, { paddingBottom: tabBarHeight + 28 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!profile.verifiedCrew ? (
          <CrewLockBanner message="Posting in community spaces stays locked until your crew verification is approved." />
        ) : null}

        {/* Sleek Glass Search & Quick Compose */}
        <View style={styles.controlsBlock}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={16} color={theme.colors.textMuted} />
            <TextInput
              placeholder="Search crew posts, hubs, #tags..."
              placeholderTextColor={theme.colors.textMuted}
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.trim().length > 0 ? (
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={13} color={theme.colors.text} />
              </TouchableOpacity>
            ) : null}
          </View>

          {hasGroupedSearchResults ? (
            <View style={styles.searchResultsGlass}>
              {roomSearchResults.length > 0 ? (
                <View style={styles.searchGroup}>
                  <Text style={styles.searchGroupLabel}>Channels</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {roomSearchResults.map((channel) => (
                      <TouchableOpacity
                        key={channel.id}
                        style={styles.suggestionChip}
                        onPress={() => {
                          handleSelectChannel(channel);
                          setSearchQuery('');
                        }}
                      >
                        <Ionicons name={channel.icon} size={13} color={theme.colors.accent} />
                        <Text style={styles.suggestionChipText}>{channel.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              ) : null}

              {airportSearchResults.length > 0 ? (
                <View style={styles.searchGroup}>
                  <Text style={styles.searchGroupLabel}>Airports</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {airportSearchResults.map((code) => (
                      <TouchableOpacity
                        key={code}
                        style={styles.suggestionChip}
                        onPress={() => setSearchQuery(code)}
                      >
                        <Ionicons name="airplane-outline" size={13} color={theme.colors.primary} />
                        <Text style={styles.suggestionChipText}>{code}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              ) : null}

              {tagSearchResults.length > 0 ? (
                <View style={styles.searchGroup}>
                  <Text style={styles.searchGroupLabel}>Tags</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {tagSearchResults.map((tag) => (
                      <TouchableOpacity
                        key={tag}
                        style={styles.suggestionChip}
                        onPress={() => setSearchQuery(tag)}
                      >
                        <Text style={styles.suggestionChipText}>#{tag}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.quickComposer}
            onPress={() => profile.verifiedCrew && setIsModalVisible(true)}
            disabled={!profile.verifiedCrew}
            activeOpacity={0.8}
          >
            <View style={styles.composerAvatar}>
              <Ionicons name="person" size={14} color={theme.colors.accent} />
            </View>
            <Text style={styles.composerPlaceholder} numberOfLines={1}>
              Share a tip, question, or {baseLabel} update...
            </Text>
            <Ionicons name="create-outline" size={17} color={theme.colors.accent} />
          </TouchableOpacity>
        </View>

        {/* Compact Active Rooms Rail */}
        {chatRooms.length > 0 && !searchQuery.trim() ? (
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Rooms</Text>
              <TouchableOpacity onPress={() => router.push('/chat')}>
                <Text style={styles.sectionAction}>See all</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chatRail}
            >
              {chatRooms.slice(0, 6).map((room) => (
                <TouchableOpacity
                  key={room.id}
                  style={styles.roomGlassCard}
                  onPress={() => void handleOpenChatRoom(room)}
                  activeOpacity={0.82}
                >
                  <View style={styles.roomCardTop}>
                    <View style={styles.roomCodePill}>
                      <Text style={styles.roomCodeText}>{room.city || 'CREW'}</Text>
                    </View>
                    {(room.unreadCount || 0) > 0 ? (
                      <View style={styles.roomUnreadPill}>
                        <Text style={styles.roomUnreadText}>
                          {(room.unreadCount || 0) > 9 ? '9+' : room.unreadCount}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.roomMembers}>{room.memberCount}</Text>
                    )}
                  </View>
                  <Text style={styles.roomTitle} numberOfLines={1}>
                    {room.name}
                  </Text>
                  <Text style={styles.roomPreview} numberOfLines={1}>
                    {room.lastMessage || 'Join crew chat'}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Trending Hashtags */}
        {trendingTopics.length > 0 && !searchQuery.trim() ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.trendingRail}
          >
            {trendingTopics.map((topic) => (
              <TouchableOpacity
                key={topic}
                style={styles.trendingPill}
                onPress={() => setSearchQuery(topic.replace(/^#/, ''))}
              >
                <Text style={styles.trendingText}>{topic}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        {/* Feed Section */}
        <View style={styles.feedBody}>
          <View style={styles.feedHeaderRow}>
            <Text style={styles.feedTitle}>{selectedChannel.label}</Text>
            <Text style={styles.feedCount}>
              {filteredPosts.length} {filteredPosts.length === 1 ? 'post' : 'posts'}
            </Text>
          </View>

          {filteredPosts.length > 0 ? (
            filteredPosts.map((item) => (
              <PostCard
                key={item.id}
                post={item}
                isVentMode={false}
                onPress={() => router.push(`/post/${item.id}?category=${item.category}`)}
                onToggleUpvote={handleToggleUpvote}
                onToggleSave={handleToggleSave}
                onBlockSuccess={loadPosts}
                onHideSuccess={loadPosts}
              />
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name={selectedChannel.icon} size={32} color={theme.colors.accent} />
              </View>
              <Text style={styles.emptyTitle}>Nothing in {selectedChannel.label} yet</Text>
              <Text style={styles.emptyText}>{emptyMessage}</Text>
              <View style={styles.emptyActions}>
                <TouchableOpacity
                  style={[styles.emptyPrimaryBtn, !profile.verifiedCrew && styles.postBtnDisabled]}
                  onPress={() => profile.verifiedCrew && setIsModalVisible(true)}
                  disabled={!profile.verifiedCrew}
                >
                  <Ionicons name="create-outline" size={15} color={theme.colors.background} />
                  <Text style={styles.emptyPrimaryText}>Start Post</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.emptySecondaryBtn} onPress={() => router.push('/chat')}>
                  <Ionicons name="chatbubbles-outline" size={15} color={theme.colors.text} />
                  <Text style={styles.emptySecondaryText}>Open Rooms</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <CreatePostModal
        visible={isModalVisible}
        initialCategory={composerInitialCategory}
        allowedCategories={[
          PostCategory.STORY,
          PostCategory.QUESTION,
          PostCategory.DEAL,
          PostCategory.NEWS,
          PostCategory.TIP,
        ]}
        channelContext={{
          label: selectedChannel.label,
          description: selectedChannel.description,
          icon: selectedChannel.icon,
        }}
        initialAirportTag={composerInitialAirportTag}
        initialTopicTags={composerInitialTopicTags}
        onClose={() => setIsModalVisible(false)}
        onPost={handleCreatePost}
      />
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    topBar: {
      overflow: 'hidden',
      paddingTop: 4,
      paddingBottom: 10,
      backgroundColor: isDark ? 'rgba(14, 15, 24, 0.72)' : 'rgba(255, 255, 255, 0.84)',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.08)',
      gap: 9,
    },
    topBarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      gap: 10,
    },
    titleCluster: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerTitle: {
      color: theme.colors.text,
      fontSize: 22,
      lineHeight: 28,
      fontWeight: '900',
    },
    baseChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: theme.roundness.full,
      backgroundColor: isDark ? 'rgba(114, 221, 225, 0.14)' : 'rgba(47, 175, 192, 0.12)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(114, 221, 225, 0.3)' : 'rgba(47, 175, 192, 0.25)',
    },
    baseChipText: {
      color: theme.colors.accent,
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    glassPillBtn: {
      height: 34,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 11,
      borderRadius: theme.roundness.full,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.08)',
    },
    glassPillText: {
      color: theme.colors.text,
      fontSize: 12.5,
      fontWeight: '800',
    },
    unreadDot: {
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      paddingHorizontal: 4,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    unreadDotText: {
      color: theme.colors.background,
      fontSize: 10,
      fontWeight: '900',
    },
    postBtn: {
      height: 34,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 12,
      borderRadius: theme.roundness.full,
      backgroundColor: theme.colors.primary,
    },
    postBtnDisabled: {
      opacity: 0.45,
    },
    postBtnText: {
      color: theme.colors.background,
      fontSize: 12.5,
      fontWeight: '900',
    },
    channelStrip: {
      paddingHorizontal: theme.spacing.md,
      gap: 7,
    },
    channelPill: {
      height: 31,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 11,
      borderRadius: theme.roundness.full,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(0, 0, 0, 0.07)',
    },
    channelPillActive: {
      backgroundColor: theme.colors.accent,
      borderColor: theme.colors.accent,
    },
    channelPillText: {
      color: theme.colors.text,
      fontSize: 12,
      fontWeight: '800',
    },
    channelPillTextActive: {
      color: theme.colors.background,
    },
    pageScroll: {
      flex: 1,
    },
    pageScrollContent: {
      flexGrow: 1,
      maxWidth: 920,
      width: '100%',
      alignSelf: 'center',
      paddingTop: 10,
      gap: 12,
    },
    controlsBlock: {
      paddingHorizontal: theme.spacing.md,
      gap: 8,
    },
    searchBar: {
      height: 40,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 12,
      borderRadius: 14,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.82)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.08)',
    },
    searchInput: {
      flex: 1,
      color: theme.colors.text,
      fontSize: 13.5,
      fontWeight: '600',
      paddingVertical: 6,
    },
    clearBtn: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
    },
    searchResultsGlass: {
      padding: 12,
      borderRadius: 16,
      backgroundColor: isDark ? 'rgba(24, 24, 36, 0.84)' : 'rgba(255, 255, 255, 0.92)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.08)',
      gap: 10,
    },
    searchGroup: {
      gap: 6,
    },
    searchGroupLabel: {
      color: theme.colors.textMuted,
      fontSize: 11,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    chipRow: {
      gap: 7,
    },
    suggestionChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: theme.roundness.full,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.08)',
    },
    suggestionChipText: {
      color: theme.colors.text,
      fontSize: 12,
      fontWeight: '700',
    },
    quickComposer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 16,
      backgroundColor: isDark ? 'rgba(28, 26, 40, 0.72)' : 'rgba(255, 255, 255, 0.85)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
    },
    composerAvatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(114, 221, 225, 0.16)' : 'rgba(47, 175, 192, 0.14)',
    },
    composerPlaceholder: {
      flex: 1,
      color: theme.colors.textMuted,
      fontSize: 13.5,
      fontWeight: '600',
    },
    sectionWrap: {
      gap: 8,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
    },
    sectionTitle: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: '900',
      letterSpacing: 0.2,
    },
    sectionAction: {
      color: theme.colors.accent,
      fontSize: 12.5,
      fontWeight: '800',
    },
    chatRail: {
      paddingHorizontal: theme.spacing.md,
      gap: 10,
    },
    roomGlassCard: {
      width: 172,
      padding: 11,
      borderRadius: 18,
      backgroundColor: isDark ? 'rgba(26, 25, 38, 0.76)' : 'rgba(255, 255, 255, 0.86)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
      gap: 5,
    },
    roomCardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    roomCodePill: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 8,
      backgroundColor: isDark ? 'rgba(217, 107, 232, 0.18)' : 'rgba(201, 87, 216, 0.14)',
    },
    roomCodeText: {
      color: theme.colors.primary,
      fontSize: 10,
      fontWeight: '900',
    },
    roomUnreadPill: {
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      paddingHorizontal: 5,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    roomUnreadText: {
      color: theme.colors.background,
      fontSize: 10,
      fontWeight: '900',
    },
    roomMembers: {
      color: theme.colors.textMuted,
      fontSize: 11,
      fontWeight: '700',
    },
    roomTitle: {
      color: theme.colors.text,
      fontSize: 13.5,
      fontWeight: '800',
    },
    roomPreview: {
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '500',
    },
    trendingRail: {
      paddingHorizontal: theme.spacing.md,
      gap: 7,
    },
    trendingPill: {
      paddingHorizontal: 11,
      paddingVertical: 5,
      borderRadius: theme.roundness.full,
      backgroundColor: isDark ? 'rgba(114, 221, 225, 0.12)' : 'rgba(47, 175, 192, 0.1)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(114, 221, 225, 0.28)' : 'rgba(47, 175, 192, 0.24)',
    },
    trendingText: {
      color: theme.colors.accent,
      fontSize: 12,
      fontWeight: '800',
    },
    feedBody: {
      paddingHorizontal: theme.spacing.md,
      gap: 10,
    },
    feedHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 2,
    },
    feedTitle: {
      color: theme.colors.text,
      fontSize: 16,
      fontWeight: '900',
    },
    feedCount: {
      color: theme.colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
    },
    emptyState: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 28,
      paddingHorizontal: 20,
      borderRadius: 22,
      backgroundColor: isDark ? 'rgba(26, 25, 38, 0.72)' : 'rgba(255, 255, 255, 0.84)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.08)',
    },
    emptyIconWrap: {
      width: 56,
      height: 56,
      borderRadius: 18,
      backgroundColor: isDark ? 'rgba(114, 221, 225, 0.12)' : 'rgba(47, 175, 192, 0.1)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    emptyTitle: {
      color: theme.colors.text,
      fontSize: 17,
      fontWeight: '900',
      textAlign: 'center',
    },
    emptyText: {
      color: theme.colors.textMuted,
      fontSize: 13.5,
      lineHeight: 19,
      textAlign: 'center',
      marginTop: 6,
      maxWidth: 300,
    },
    emptyActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 16,
    },
    emptyPrimaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: theme.colors.primary,
      paddingHorizontal: 15,
      paddingVertical: 10,
      borderRadius: theme.roundness.full,
    },
    emptyPrimaryText: {
      color: theme.colors.background,
      fontSize: 13,
      fontWeight: '900',
    },
    emptySecondaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.08)',
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: theme.roundness.full,
    },
    emptySecondaryText: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: '800',
    },
  });
