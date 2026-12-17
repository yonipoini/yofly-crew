import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AlertButton,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { ModerationService } from '../../src/services/ModerationService';
import { ContentFilterService } from '../../src/services/ContentFilterService';
import { AppTheme, useTheme } from '../../src/theme/theme';
import { useAuth } from '../../src/context/AuthContext';
import { useProfile } from '../../src/context/ProfileContext';
import { AppSyncService } from '../../src/services/AppSyncService';
import { CommunityService } from '../../src/services/CommunityService';
import { VentVideoPlayer } from '../../src/components/VentVideoPlayer';
import { Post, PostCategory, PostComment } from '../../src/types/community';

const VENT_RED = '#FF2F3A';
const VENT_CORAL = '#FF6B72';

const stripTrailingTagLine = (content: string): string => {
  const lines = content.trim().split('\n');
  if (lines.length > 1 && /^(#[A-Za-z0-9_]+\s*)+$/.test(lines[lines.length - 1].trim())) {
    return lines.slice(0, -1).join('\n').trim();
  }
  return content.trim();
};

const extractTags = (post: Post): string[] => {
  const inlineTags = post.content.match(/#[A-Za-z0-9_]+/g) || [];
  const structured = [
    post.airportCode ? `#${post.airportCode}` : '',
    ...(post.topicTags || []).map((t) => `#${t.replace(/\s+/g, '')}`),
  ].filter(Boolean);
  return Array.from(new Set([...structured, ...inlineTags])).slice(0, 5);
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

const renderHashtags = (text: string, accentColor: string) =>
  stripTrailingTagLine(text)
    .split(/(#[A-Za-z0-9_]+)/g)
    .map((part, index) =>
      part.startsWith('#') ? (
        <Text key={`${part}-${index}`} style={{ color: accentColor, fontWeight: '800' }}>
          {part}
        </Text>
      ) : (
        <Text key={`${part}-${index}`}>{part}</Text>
      )
    );

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const { profile } = useProfile();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    let active = true;

    const loadThread = async () => {
      if (!id) {
        if (active) setIsLoading(false);
        return;
      }

      const detail = await CommunityService.getPostById(id, user?.id);

      if (!active) return;

      if (
        detail &&
        (ModerationService.isUserBlockedSync(detail.authorId) ||
          ModerationService.isPostHiddenSync(detail.id))
      ) {
        Alert.alert('Post Unavailable', 'This post has been hidden or is from a blocked user.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
        return;
      }

      setPost(detail);
      setEditTitle(detail?.title || '');
      setEditContent(detail?.content || '');

      if (detail && detail.category !== PostCategory.VENT) {
        const threadComments = await CommunityService.getComments(id);
        if (!active) return;
        const visibleComments = threadComments.filter(
          (comment) => !ModerationService.isUserBlockedSync(comment.authorId)
        );
        setComments(visibleComments);
        setPost((current) =>
          current
            ? {
                ...current,
                commentCount: Math.max(current.commentCount, visibleComments.length),
              }
            : current
        );
      } else {
        setComments([]);
      }

      if (active) {
        setIsLoading(false);
      }
    };

    void loadThread();

    return () => {
      active = false;
    };
  }, [id, user?.id, router]);

  const handleToggleUpvote = async () => {
    if (!post) return;

    const currentUpvoteState = Boolean(post.isUpvoted);
    const optimisticCount = Math.max(0, post.upvotes + (currentUpvoteState ? -1 : 1));
    setPost({
      ...post,
      isUpvoted: !currentUpvoteState,
      upvotes: optimisticCount,
    });

    try {
      const result = await CommunityService.toggleUpvote(post.id, currentUpvoteState, post.upvotes);
      setPost((current) =>
        current
          ? {
              ...current,
              isUpvoted: result.isUpvoted,
              upvotes: result.upvotes,
            }
          : current
      );
      AppSyncService.emit('community');
    } catch (error) {
      console.error('Failed to toggle thread upvote:', error);
      setPost(post);
      Alert.alert('Action Blocked', error instanceof Error ? error.message : 'Unable to complete action.');
    }
  };

  const handleToggleSave = async () => {
    if (!post) return;

    const currentSavedState = Boolean(post.isSaved);
    setPost({
      ...post,
      isSaved: !currentSavedState,
    });

    try {
      const result = await CommunityService.toggleSaved(post.id, currentSavedState);
      setPost((current) =>
        current
          ? {
              ...current,
              isSaved: result.isSaved,
            }
          : current
      );
      AppSyncService.emit('community');
    } catch (error) {
      console.error('Failed to toggle thread save:', error);
      setPost(post);
      Alert.alert('Action Blocked', error instanceof Error ? error.message : 'Unable to complete action.');
    }
  };

  const handleSendComment = async () => {
    if (!post || !newComment.trim() || post.category === PostCategory.VENT) return;

    const filterResult = ContentFilterService.checkContent(newComment);
    if (!filterResult.isClean) {
      Alert.alert(
        'Objectionable Content Warning',
        `${filterResult.reason || 'Your reply contains prohibited or objectionable language.'}\n\nYoFly Crew enforces a strict zero-tolerance policy against abusive and objectionable content. Please revise your reply before submitting.`,
        [{ text: 'OK' }]
      );
      return;
    }

    setIsSubmittingComment(true);

    try {
      const createdComment = await CommunityService.createComment(post.id, newComment.trim());
      setComments((prev) => [...prev, createdComment]);
      setPost((current) =>
        current
          ? {
              ...current,
              commentCount: current.commentCount + 1,
            }
          : current
      );
      setNewComment('');
      AppSyncService.emit('community');
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 120);
    } catch (error) {
      console.error('Failed to create thread comment:', error);
      Alert.alert(
        'Reply Failed',
        error instanceof Error ? error.message : 'Unable to post your reply right now.'
      );
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const canManagePost = Boolean(user?.id && post?.authorId === user.id);

  const handleSavePostEdit = async () => {
    if (!post) return;

    try {
      const updated = await CommunityService.updatePost(post.id, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setPost(updated);
      setIsEditingPost(false);
      AppSyncService.emit('community');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to update this post right now.';
      Alert.alert('Update Failed', message);
    }
  };

  const handleDeletePost = () => {
    if (!post) return;

    Alert.alert('Delete Post', `Remove "${post.title}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await CommunityService.deletePost(post.id);
              AppSyncService.emit('community');
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace(post.category === PostCategory.VENT ? '/vent' : '/community');
              }
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Unable to delete this post right now.';
              Alert.alert('Delete Failed', message);
            }
          })();
        },
      },
    ]);
  };

  const handleDeleteComment = (comment: PostComment) => {
    Alert.alert('Delete Reply', 'Remove your reply from this thread?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              const counts = await CommunityService.deleteComment(comment.id, comment.postId);
              setComments((current) => current.filter((entry) => entry.id !== comment.id));
              setPost((current) =>
                current
                  ? {
                      ...current,
                      commentCount: counts.commentCount,
                    }
                  : current
              );
              AppSyncService.emit('community');
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Unable to delete this reply right now.';
              Alert.alert('Delete Failed', message);
            }
          })();
        },
      },
    ]);
  };

  const submitCommentReport = async (comment: PostComment, reason: string) => {
    try {
      await ModerationService.reportContent('COMMENT', comment.id, reason);
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
      Alert.alert(
        'Report Submitted & Reply Removed',
        'Thank you. This reply has been removed from your view.\n\nYoFly Crew moderation acts on all reports within 24 hours. Offending content will be removed and abusive users permanently ejected.\n\nDirect developer contact: admin@yoflycrew.com'
      );
    } catch {
      Alert.alert('Error', 'Failed to submit report.');
    }
  };

  const handleCommentOptions = (comment: PostComment, isVentThread: boolean) => {
    const labelName = isVentThread ? 'Anonymous Crew' : comment.authorName;
    Alert.alert('Reply Safety & Options', `Manage reply or report inappropriate activity:`, [
      {
        text: 'Hide Reply',
        onPress: () => {
          setComments((prev) => prev.filter((c) => c.id !== comment.id));
          Alert.alert('Reply Hidden', 'This reply has been removed from your view.');
        },
      },
      {
        text: 'Report Objectionable Reply',
        onPress: () => {
          Alert.alert(
            'Report Reply',
            'YoFly Crew enforces zero tolerance for objectionable content. Reports are investigated within 24 hours. Offending content is removed and abusive users ejected.\n\nWhy are you reporting this reply?',
            [
              { text: 'Harassment / Abusive Behavior', onPress: () => submitCommentReport(comment, 'Harassment / Abusive Behavior') },
              { text: 'Hate Speech / Discrimination', onPress: () => submitCommentReport(comment, 'Hate Speech / Discrimination') },
              { text: 'Explicit / Sexual Content', onPress: () => submitCommentReport(comment, 'Explicit / Sexual Content') },
              { text: 'Spam / Commercial', onPress: () => submitCommentReport(comment, 'Spam / Commercial') },
              { text: 'Cancel', style: 'cancel' },
            ]
          );
        },
      },
      {
        text: `Block ${labelName}`,
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            'Block User',
            `Are you sure you want to block ${labelName}? You will no longer see any posts, vents, or replies from them.`,
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Block',
                style: 'destructive',
                onPress: async () => {
                  try {
                    await ModerationService.blockUser(comment.authorId);
                    setComments((prev) => prev.filter((c) => c.authorId !== comment.authorId));
                    Alert.alert('User Blocked', `${labelName} has been blocked and their replies removed.`);
                  } catch {
                    Alert.alert('Error', 'Failed to block user.');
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
            `mailto:admin@yoflycrew.com?subject=Report%20Inappropriate%20Comment&body=Comment%20ID:%20${comment.id}%0APost%20ID:%20${post?.id}%0APlease%20describe%20the%20issue:`
          );
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const submitThreadReport = async (reason: string) => {
    if (!post) return;
    try {
      await ModerationService.reportContent('POST', post.id, reason);
      await ModerationService.hidePost(post.id);
      Alert.alert(
        'Report Submitted & Post Removed',
        'Thank you. This post has been removed from your feed.\n\nYoFly Crew moderation acts on all reports within 24 hours. Offending content will be removed and abusive users ejected.\n\nDirect developer contact: admin@yoflycrew.com',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Error', 'Failed to submit report.');
    }
  };

  const handleThreadPostOptions = () => {
    if (!post) return;
    const isOwnPost = Boolean(user?.id && post.authorId === user.id);
    const displayAuthorName = post.isAnonymous ? 'Anonymous Crew' : post.authorName;
    const options: AlertButton[] = [];

    if (!isOwnPost) {
      options.push(
        {
          text: 'Hide Post (Remove from Feed)',
          onPress: async () => {
            await ModerationService.hidePost(post.id);
            Alert.alert('Post Hidden', 'This post has been removed from your feed.', [
              { text: 'OK', onPress: () => router.back() },
            ]);
          },
        },
        {
          text: 'Report Objectionable Content',
          onPress: () => {
            Alert.alert(
              'Report Content',
              'YoFly Crew has zero tolerance for objectionable content. Reports are investigated within 24 hours. Offending content is removed and abusive users ejected.\n\nWhy are you reporting this post?',
              [
                { text: 'Harassment / Abusive Behavior', onPress: () => submitThreadReport('Harassment / Abusive Behavior') },
                { text: 'Hate Speech / Discrimination', onPress: () => submitThreadReport('Hate Speech / Discrimination') },
                { text: 'Explicit / Sexual Content', onPress: () => submitThreadReport('Explicit / Sexual Content') },
                { text: 'Spam / Commercial', onPress: () => submitThreadReport('Spam / Commercial') },
                { text: 'Cancel', style: 'cancel' },
              ]
            );
          },
        },
        {
          text: `Block ${displayAuthorName}`,
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Block User',
              `Are you sure you want to block ${displayAuthorName}? You will no longer see any posts or comments from them.`,
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Block',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await ModerationService.blockUser(post.authorId);
                      await ModerationService.hidePost(post.id);
                      Alert.alert('User Blocked', 'This user has been blocked.', [
                        { text: 'OK', onPress: () => router.back() },
                      ]);
                    } catch {
                      Alert.alert('Error', 'Failed to block user.');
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
              `mailto:admin@yoflycrew.com?subject=Report%20Inappropriate%20Post&body=Post%20ID:%20${post.id}%0APlease%20describe%20the%20issue:`
            );
          },
        }
      );
    } else if (canManagePost) {
      options.push(
        { text: 'Edit Post', onPress: () => setIsEditingPost(true) },
        { text: 'Delete Post', style: 'destructive', onPress: handleDeletePost }
      );
    }

    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Safety & Content Options', 'Manage this post or report inappropriate activity:', options);
  };

  const handleSharePost = async () => {
    if (!post) return;
    try {
      await Share.share({
        title: post.title,
        message: `${post.title}\n\n${stripTrailingTagLine(post.content)}`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to open the share sheet right now.';
      Alert.alert('Share Failed', message);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Thread</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={52} color={theme.colors.textMuted} />
          <Text style={styles.emptyTitle}>Thread not found</Text>
          <Text style={styles.emptyText}>This post may have been removed or never loaded correctly.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isVent = post.category === PostCategory.VENT;
  const accentColor = isVent ? VENT_RED : theme.colors.primary;
  const tags = extractTags(post);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Slim Liquid Glass Top Header */}
      <View style={styles.header}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={65} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          {isVent ? <Ionicons name="flame" size={16} color={VENT_RED} /> : null}
          <Text style={styles.headerTitle}>{isVent ? 'Vent Room' : 'Crew Thread'}</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => void handleSharePost()} style={styles.headerIconBtn}>
            <Ionicons name="paper-plane-outline" size={19} color={theme.colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleToggleSave} style={styles.headerIconBtn}>
            <Ionicons
              name={post.isSaved ? 'bookmark' : 'bookmark-outline'}
              size={19}
              color={post.isSaved ? theme.colors.accent : theme.colors.text}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleThreadPostOptions}
            style={styles.headerIconBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flexFill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 4 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Main Elevated Liquid Glass Post Card */}
          <View style={[styles.postCard, isVent && styles.postCardVent]}>
            {isVent ? <View style={styles.ventTopAccent} /> : null}

            <View style={styles.authorRow}>
              <View style={[styles.avatar, isVent && styles.avatarVent]}>
                {!post.isAnonymous && post.authorAvatar ? (
                  <Image source={{ uri: post.authorAvatar }} style={styles.avatarImg} />
                ) : (
                  <Ionicons
                    name={isVent || post.isAnonymous ? 'flame' : 'person'}
                    size={20}
                    color={isVent ? VENT_RED : theme.colors.accent}
                  />
                )}
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark" size={9} color="#FFFFFF" />
                </View>
              </View>

              <View style={styles.authorCopy}>
                <Text style={styles.authorName}>
                  {post.isAnonymous ? 'Anonymous Crew' : post.authorName}
                </Text>
                <Text style={styles.postMeta}>
                  {post.isAnonymous ? 'Verified Crew' : getRoleLabel(post.authorRole)} ·{' '}
                  {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                </Text>
              </View>

              <View style={[styles.categoryBadge, { borderColor: accentColor + '66', backgroundColor: accentColor + '18' }]}>
                <Text style={[styles.categoryText, { color: isVent ? VENT_CORAL : accentColor }]}>
                  {post.category}
                </Text>
              </View>
            </View>

            {isEditingPost ? (
              <View style={styles.editCard}>
                <TextInput
                  style={styles.editTitleInput}
                  value={editTitle}
                  onChangeText={setEditTitle}
                  placeholder="Post title"
                  placeholderTextColor={theme.colors.textMuted}
                />
                <TextInput
                  style={styles.editBodyInput}
                  value={editContent}
                  onChangeText={setEditContent}
                  placeholder="Update your post"
                  placeholderTextColor={theme.colors.textMuted}
                  multiline
                />
                <View style={styles.editActions}>
                  <TouchableOpacity
                    style={[styles.editPrimaryButton, { backgroundColor: accentColor }]}
                    onPress={() => void handleSavePostEdit()}
                  >
                    <Text style={styles.editPrimaryButtonText}>Save Changes</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.editSecondaryButton}
                    onPress={() => setIsEditingPost(false)}
                  >
                    <Text style={styles.editSecondaryButtonText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                <Text style={styles.title}>{post.title}</Text>
                <Text style={styles.bodyText}>
                  {renderHashtags(post.content, isVent ? VENT_CORAL : theme.colors.primary)}
                </Text>
              </>
            )}

            {post.videoUrl ? (
              <View style={styles.mediaWrap}>
                <VentVideoPlayer
                  uri={post.videoUrl}
                  durationSec={post.videoDurationSec}
                  autoPlay
                  showNativeControls
                />
              </View>
            ) : post.imageUrl ? (
              <View style={styles.mediaWrap}>
                <Image source={{ uri: post.imageUrl }} style={styles.mediaImage} resizeMode="cover" />
              </View>
            ) : null}

            {tags.length > 0 ? (
              <View style={styles.tagRow}>
                {tags.map((tag) => {
                  const isAirport = /^#[A-Z]{3}$/.test(tag);
                  return (
                    <View key={tag} style={[styles.tagChip, isAirport && styles.tagChipAirport]}>
                      <Text style={[styles.tagChipText, isAirport && styles.tagChipTextAirport]}>{tag}</Text>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {canManagePost && !isEditingPost ? (
              <View style={styles.ownerActions}>
                <TouchableOpacity style={styles.ownerActionButton} onPress={() => setIsEditingPost(true)}>
                  <Ionicons name="create-outline" size={15} color={theme.colors.text} />
                  <Text style={styles.ownerActionText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.ownerDeleteButton} onPress={handleDeletePost}>
                  <Ionicons name="trash-outline" size={15} color={theme.colors.error} />
                  <Text style={styles.ownerDeleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* Social Action Bar */}
            <View style={styles.interactionRow}>
              <TouchableOpacity
                style={[
                  styles.interactionPill,
                  post.isUpvoted && (isVent ? styles.interactionPillVentActive : styles.interactionPillActive),
                ]}
                onPress={handleToggleUpvote}
              >
                <Ionicons
                  name={isVent ? (post.isUpvoted ? 'flame' : 'flame-outline') : post.isUpvoted ? 'heart' : 'heart-outline'}
                  size={18}
                  color={post.isUpvoted ? (isVent ? VENT_RED : theme.colors.error) : theme.colors.textMuted}
                />
                <Text
                  style={[
                    styles.interactionText,
                    post.isUpvoted && { color: isVent ? VENT_RED : theme.colors.error },
                  ]}
                >
                  {post.upvotes} {isVent ? (post.upvotes === 1 ? 'Feels this' : 'Feel this') : ''}
                </Text>
              </TouchableOpacity>

              {!isVent ? (
                <TouchableOpacity
                  style={styles.interactionPill}
                  onPress={() => inputRef.current?.focus()}
                >
                  <Ionicons name="chatbubble-outline" size={16} color={theme.colors.textMuted} />
                  <Text style={styles.interactionText}>
                    {comments.length} {comments.length === 1 ? 'Reply' : 'Replies'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity style={styles.interactionPill} onPress={() => void handleSharePost()}>
                <Ionicons name="share-outline" size={17} color={theme.colors.textMuted} />
                <Text style={styles.interactionText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>

          {isVent ? (
            <View style={styles.ventPrivacyBanner}>
              <Ionicons name="flame-outline" size={17} color={VENT_CORAL} />
              <Text style={styles.ventPrivacyText}>
                Zero-Judgment Vent Room — no public comments and no downvotes. Only crew upvotes (🔥) to show you are not alone.
              </Text>
            </View>
          ) : (
            <View style={styles.commentsSection}>
              <View style={styles.commentsHeaderRow}>
                <Text style={styles.commentsTitle}>
                  Crew Replies ({comments.length})
                </Text>
              </View>

              {comments.length > 0 ? (
                <View style={styles.repliesList}>
                  {comments.map((comment, idx) => {
                    const isOp = comment.authorId === post.authorId;
                    const isOwn = comment.authorId === user?.id;

                    return (
                      <View key={comment.id} style={styles.replyRow}>
                        <View style={styles.replyRailCol}>
                          <View style={styles.replyAvatar}>
                            <Ionicons name="person" size={13} color={theme.colors.accent} />
                          </View>
                          {idx < comments.length - 1 ? <View style={styles.replyRailLine} /> : null}
                        </View>

                        <View style={styles.commentBubble}>
                          <View style={styles.commentHeader}>
                            <View style={styles.commentAuthorRow}>
                              <Text style={styles.commentAuthor}>{comment.authorName}</Text>
                              {isOp ? (
                                <View style={styles.opBadge}>
                                  <Text style={styles.opBadgeText}>OP</Text>
                                </View>
                              ) : null}
                              <Text style={styles.commentTime}>
                                · {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                              </Text>
                            </View>

                            {isOwn ? (
                              <TouchableOpacity
                                onPress={() => handleDeleteComment(comment)}
                                style={styles.commentAction}
                              >
                                <Ionicons name="trash-outline" size={13} color={theme.colors.error} />
                              </TouchableOpacity>
                            ) : (
                              <TouchableOpacity
                                onPress={() => handleCommentOptions(comment, false)}
                                style={styles.commentMoreBtn}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              >
                                <Ionicons name="ellipsis-horizontal" size={16} color={theme.colors.textMuted} />
                              </TouchableOpacity>
                            )}
                          </View>
                          <Text style={styles.commentText}>{comment.content}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.emptyComments}>
                  <Ionicons name="chatbubbles-outline" size={24} color={theme.colors.textMuted} />
                  <Text style={styles.emptyCommentsTitle}>No replies yet</Text>
                  <Text style={styles.emptyCommentsText}>Start the conversation below.</Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {!isVent ? (
          <View style={styles.inputContainer}>
            {Platform.OS === 'ios' ? (
              <BlurView intensity={70} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
            ) : null}
            <TextInput
              ref={inputRef}
              style={styles.input}
              placeholder={
                profile.verifiedCrew ? 'Add a crew reply...' : 'Crew verification required to reply'
              }
              placeholderTextColor={theme.colors.textMuted}
              value={newComment}
              onChangeText={setNewComment}
              editable={profile.verifiedCrew && !isSubmittingComment}
              multiline
              maxLength={600}
            />
            <TouchableOpacity
              style={[
                styles.sendBtn,
                { backgroundColor: accentColor },
                (!newComment.trim() || !profile.verifiedCrew || isSubmittingComment) && styles.sendBtnDisabled,
              ]}
              onPress={() => void handleSendComment()}
              disabled={!newComment.trim() || !profile.verifiedCrew || isSubmittingComment}
            >
              {isSubmittingComment ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme, isDark = true) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    loadingScreen: {
      flex: 1,
      backgroundColor: theme.colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    flexFill: { flex: 1 },
    header: {
      overflow: 'hidden',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 10,
      backgroundColor: isDark ? 'rgba(12, 13, 21, 0.8)' : 'rgba(255, 255, 255, 0.9)',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)',
    },
    backButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
    },
    headerCenter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    headerTitle: {
      color: theme.colors.text,
      fontSize: 16.5,
      fontWeight: '900',
    },
    headerSpacer: { width: 36 },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    headerIconBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.05)',
    },
    content: {
      padding: 14,
      paddingBottom: 32,
      gap: 14,
      maxWidth: 760,
      width: '100%',
      alignSelf: 'center',
    },
    postCard: {
      overflow: 'hidden',
      borderRadius: 22,
      padding: 16,
      gap: 12,
      backgroundColor: isDark ? 'rgba(22, 24, 36, 0.88)' : 'rgba(255, 255, 255, 0.96)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(15, 23, 42, 0.08)',
    },
    postCardVent: {
      borderColor: isDark ? 'rgba(255, 47, 58, 0.34)' : 'rgba(255, 47, 58, 0.22)',
    },
    ventTopAccent: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 3,
      backgroundColor: VENT_RED,
    },
    authorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(56, 189, 248, 0.12)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(56, 189, 248, 0.25)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    avatarVent: {
      backgroundColor: 'rgba(255, 47, 58, 0.16)',
      borderColor: 'rgba(255, 47, 58, 0.4)',
    },
    avatarImg: {
      width: 42,
      height: 42,
      borderRadius: 21,
    },
    verifiedBadge: {
      position: 'absolute',
      right: -1,
      bottom: -1,
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: '#10B981',
      borderWidth: 1.5,
      borderColor: isDark ? '#161824' : '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    authorCopy: { flex: 1, gap: 2 },
    authorName: { color: theme.colors.text, fontSize: 15.5, fontWeight: '900' },
    postMeta: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '600' },
    categoryBadge: {
      borderWidth: 1,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 999,
    },
    categoryText: {
      fontSize: 10.5,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    title: {
      color: theme.colors.text,
      fontSize: 21,
      lineHeight: 27,
      fontWeight: '900',
      letterSpacing: -0.3,
    },
    bodyText: {
      color: isDark ? 'rgba(238, 242, 252, 0.92)' : 'rgba(15, 23, 42, 0.88)',
      fontSize: 15.5,
      lineHeight: 23,
      fontWeight: '500',
    },
    mediaWrap: {
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.04)',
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
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
    },
    tagChipAirport: {
      backgroundColor: 'rgba(56, 189, 248, 0.14)',
      borderColor: 'rgba(56, 189, 248, 0.35)',
    },
    tagChipText: { color: theme.colors.textMuted, fontSize: 11.5, fontWeight: '800' },
    tagChipTextAirport: { color: '#38BDF8' },
    editCard: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(15, 23, 42, 0.03)',
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: 12,
      gap: 10,
    },
    editTitleInput: {
      height: 46,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      paddingHorizontal: 14,
      fontSize: 15.5,
      fontWeight: '800',
    },
    editBodyInput: {
      minHeight: 110,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      textAlignVertical: 'top',
    },
    editActions: { flexDirection: 'row', gap: 10 },
    editPrimaryButton: {
      flex: 1,
      borderRadius: 999,
      alignItems: 'center',
      paddingVertical: 11,
    },
    editPrimaryButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
    editSecondaryButton: {
      paddingHorizontal: 18,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    editSecondaryButtonText: { color: theme.colors.text, fontSize: 14, fontWeight: '800' },
    ownerActions: { flexDirection: 'row', gap: 8 },
    ownerActionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.1)',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.04)',
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    ownerActionText: { color: theme.colors.text, fontSize: 12.5, fontWeight: '800' },
    ownerDeleteButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: 'rgba(255, 47, 58, 0.35)',
      backgroundColor: 'rgba(255, 47, 58, 0.12)',
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    ownerDeleteText: { color: VENT_RED, fontSize: 12.5, fontWeight: '800' },
    interactionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingTop: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
    },
    interactionPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.05)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
    },
    interactionPillVentActive: {
      backgroundColor: 'rgba(255, 47, 58, 0.16)',
      borderColor: 'rgba(255, 47, 58, 0.45)',
    },
    interactionPillActive: {
      backgroundColor: theme.colors.error + '1A',
      borderColor: theme.colors.error + '44',
    },
    interactionText: { color: theme.colors.textMuted, fontSize: 13, fontWeight: '800' },
    ventPrivacyBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: 'rgba(255, 47, 58, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(255, 47, 58, 0.25)',
    },
    ventPrivacyText: {
      flex: 1,
      color: isDark ? 'rgba(255, 210, 214, 0.9)' : '#B91C1C',
      fontSize: 12,
      fontWeight: '700',
      lineHeight: 16,
    },
    commentsSection: { gap: 10 },
    commentsHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 2,
    },
    commentsTitle: {
      color: theme.colors.text,
      fontSize: 15.5,
      fontWeight: '900',
    },
    repliesList: { gap: 0 },
    replyRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: 10,
    },
    replyRailCol: {
      alignItems: 'center',
      width: 28,
    },
    replyAvatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(56, 189, 248, 0.12)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(56, 189, 248, 0.22)',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    replyAvatarVent: {
      backgroundColor: 'rgba(255, 47, 58, 0.14)',
      borderColor: 'rgba(255, 47, 58, 0.32)',
    },
    replyRailLine: {
      width: 2,
      flex: 1,
      marginVertical: 4,
      borderRadius: 1,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
    },
    commentBubble: {
      flex: 1,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.94)',
      padding: 13,
      borderRadius: 16,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
      gap: 5,
    },
    commentHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    commentAuthorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      flex: 1,
      flexWrap: 'wrap',
    },
    commentAuthor: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: '800',
    },
    opBadge: {
      paddingHorizontal: 6,
      paddingVertical: 1.5,
      borderRadius: 999,
      backgroundColor: theme.colors.primary + '22',
      borderWidth: 1,
      borderColor: theme.colors.primary + '55',
    },
    opBadgeVent: {
      backgroundColor: 'rgba(255, 47, 58, 0.18)',
      borderColor: 'rgba(255, 47, 58, 0.45)',
    },
    opBadgeText: { color: theme.colors.primary, fontSize: 9.5, fontWeight: '900' },
    opBadgeTextVent: { color: VENT_CORAL },
    commentTime: { color: theme.colors.textMuted, fontSize: 11.5, fontWeight: '600' },
    commentAction: {
      padding: 5,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 47, 58, 0.12)',
    },
    commentMoreBtn: { padding: 4 },
    commentText: {
      color: isDark ? 'rgba(238, 242, 252, 0.9)' : 'rgba(15, 23, 42, 0.86)',
      fontSize: 14.5,
      lineHeight: 20.5,
      fontWeight: '500',
    },
    emptyComments: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.9)',
      borderRadius: 18,
      padding: 24,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
    },
    emptyCommentsTitle: { color: theme.colors.text, fontSize: 15, fontWeight: '800' },
    emptyCommentsText: {
      color: theme.colors.textMuted,
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 18,
    },
    inputContainer: {
      overflow: 'hidden',
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)',
      backgroundColor: isDark ? 'rgba(12, 13, 21, 0.85)' : 'rgba(255, 255, 255, 0.94)',
    },
    input: {
      flex: 1,
      minHeight: 40,
      maxHeight: 100,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.05)',
      color: theme.colors.text,
      paddingHorizontal: 15,
      paddingTop: 10,
      paddingBottom: 10,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(15, 23, 42, 0.1)',
      fontSize: 14.5,
      fontWeight: '500',
    },
    sendBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendBtnDisabled: { opacity: 0.4 },
    emptyState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 28,
      gap: 8,
    },
    emptyTitle: { color: theme.colors.text, fontSize: 20, fontWeight: '900' },
    emptyText: {
      color: theme.colors.textMuted,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
    },
  });
