import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView, Switch, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { AppTheme, useTheme } from '../theme/theme';
import { PostCategory } from '../types/community';
import { ContentFilterService } from '../services/ContentFilterService';
import { VentVideoPlayer } from './VentVideoPlayer';

const MAX_VENT_VIDEO_SECONDS = 5;

interface CreatePostModalProps {
  visible: boolean;
  initialCategory?: PostCategory;
  allowedCategories?: PostCategory[];
  channelContext?: {
    label: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
  };
  initialAirportTag?: string;
  initialTopicTags?: string[];
  onClose: () => void;
  onPost: (
    title: string,
    content: string,
    category: PostCategory,
    isAnonymous: boolean,
    airportCode?: string,
    topicTags?: string[],
    photoUri?: string | null,
    videoUri?: string | null,
    videoDurationSec?: number
  ) => void;
}

const CATEGORIES = [
  { type: PostCategory.STORY, icon: 'search-outline', label: 'Story' },
  { type: PostCategory.QUESTION, icon: 'help-circle-outline', label: 'Question' },
  { type: PostCategory.DEAL, icon: 'pricetag-outline', label: 'Deal' },
  { type: PostCategory.NEWS, icon: 'newspaper-outline', label: 'News' },
  { type: PostCategory.VENT, icon: 'eye-outline', label: 'Vent' },
  { type: PostCategory.TIP, icon: 'bulb-outline', label: 'Tip' },
];

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  visible,
  initialCategory = PostCategory.STORY,
  allowedCategories,
  channelContext,
  initialAirportTag = '',
  initialTopicTags = [],
  onClose,
  onPost,
}) => {
  const { theme } = useTheme();
  const styles = React.useMemo(() => createStyles(theme), [theme]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PostCategory>(PostCategory.STORY);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [airportTag, setAirportTag] = useState('');
  const [topicTags, setTopicTags] = useState<string[]>([]);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [videoDurationSec, setVideoDurationSec] = useState<number | undefined>(undefined);
  const isVentPost = category === PostCategory.VENT;
  const visibleCategories = allowedCategories?.length
    ? CATEGORIES.filter((cat) => allowedCategories.includes(cat.type))
    : CATEGORIES;
  const normalizedInitialCategory = visibleCategories.some((cat) => cat.type === initialCategory)
    ? initialCategory
    : visibleCategories[0]?.type || PostCategory.STORY;

  useEffect(() => {
    if (!visible) {
      return;
    }

    setCategory(normalizedInitialCategory);
    setIsAnonymous(normalizedInitialCategory === PostCategory.VENT);
    setAirportTag(initialAirportTag);
    setTopicTags(initialTopicTags);
    setPhotoUri(null);
    setVideoUri(null);
    setVideoDurationSec(undefined);
  }, [initialAirportTag, initialTopicTags, normalizedInitialCategory, visible]);

  const toggleTopicTag = (tag: string) => {
    setTopicTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]
    );
  };

  const handlePickPhoto = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'YoFly Crew needs photo library permissions to add photos to posts.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.72,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setVideoUri(null);
      setVideoDurationSec(undefined);
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleVideoAsset = (asset: ImagePicker.ImagePickerAsset) => {
    const durationMs = typeof asset.duration === 'number' ? asset.duration : 0;
    const durationSec = durationMs > 0 ? durationMs / 1000 : MAX_VENT_VIDEO_SECONDS;

    // Allow tiny 1s tolerance for OS trimmer rounding, enforce 5-second vent clip cap
    if (durationMs > (MAX_VENT_VIDEO_SECONDS + 1) * 1000) {
      Alert.alert(
        '5-Second Clip Limit',
        `That video is ${Math.round(durationSec)}s long. Please trim it to ${MAX_VENT_VIDEO_SECONDS} seconds or under before attaching.`
      );
      return;
    }

    setPhotoUri(null);
    setVideoUri(asset.uri);
    setVideoDurationSec(Math.min(MAX_VENT_VIDEO_SECONDS, Math.max(1, Math.round(durationSec))));
  };

  const handlePickShortVideo = async () => {
    const pickFromLibrary = async () => {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'YoFly Crew needs media library access to attach a 5-second video.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        allowsEditing: true,
        videoMaxDuration: MAX_VENT_VIDEO_SECONDS,
        videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
      });
      if (!result.canceled && result.assets?.[0]) {
        handleVideoAsset(result.assets[0]);
      }
    };

    const recordWithCamera = async () => {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera Permission Required', 'YoFly Crew needs camera access to record a 5-second clip.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['videos'],
        allowsEditing: true,
        videoMaxDuration: MAX_VENT_VIDEO_SECONDS,
        videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
      });
      if (!result.canceled && result.assets?.[0]) {
        handleVideoAsset(result.assets[0]);
      }
    };

    Alert.alert(
      'Add 5-Second Clip',
      'Record a quick 5-second clip or choose & trim a video from your library.',
      [
        { text: 'Choose from Library', onPress: () => void pickFromLibrary() },
        { text: 'Record 5s Video', onPress: () => void recordWithCamera() },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleSubmit = () => {
    if (title.trim() && content.trim()) {
      const filterResult = ContentFilterService.validatePost(title, content);
      if (!filterResult.isClean) {
        Alert.alert(
          'Objectionable Content Warning',
          `${filterResult.reason || 'Your post contains prohibited or objectionable language.'}\n\nYoFly Crew enforces a strict zero-tolerance policy against abusive and objectionable content. Please revise your text before posting.`,
          [{ text: 'OK' }]
        );
        return;
      }

      const normalizedAirport = airportTag.trim().toUpperCase();
      const structuredTags = [
        normalizedAirport ? `#${normalizedAirport}` : '',
        ...topicTags.map((tag) => `#${tag.replace(/\s+/g, '')}`),
      ].filter(Boolean);
      const nextContent = structuredTags.length
        ? `${content.trim()}\n\n${structuredTags.join(' ')}`
        : content.trim();

      onPost(
        title,
        nextContent,
        category,
        isAnonymous,
        normalizedAirport || undefined,
        topicTags,
        photoUri,
        videoUri,
        videoDurationSec
      );
      setTitle('');
      setContent('');
      setAirportTag('');
      setTopicTags([]);
      setPhotoUri(null);
      setVideoUri(null);
      setVideoDurationSec(undefined);
      onClose();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{isVentPost ? 'New Vent' : 'New Post'}</Text>
            <TouchableOpacity 
              onPress={handleSubmit}
              disabled={!title.trim() || !content.trim()}
            >
              <Text style={[
                styles.postText,
                (!title.trim() || !content.trim()) && styles.postTextDisabled
              ]}>Post</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Select Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {visibleCategories.map((cat) => (
                <TouchableOpacity 
                  key={cat.type}
                  style={[
                    styles.categoryChip,
                    category === cat.type && styles.categoryChipActive
                  ]}
                  onPress={() => setCategory(cat.type)}
                >
                   <Ionicons 
                    name={cat.icon as any} 
                    size={16} 
                    color={category === cat.type ? theme.colors.background : theme.colors.text} 
                  />
                  <Text style={[
                    styles.categoryLabel,
                    category === cat.type && styles.categoryLabelActive
                  ]}>{cat.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {isVentPost ? (
              <View style={styles.ventContextCard}>
                <Ionicons name="flame-outline" size={18} color={theme.colors.error} />
                <View style={styles.ventContextCopy}>
                  <Text style={styles.ventContextTitle}>Zero-Judgment Vent Room</Text>
                  <Text style={styles.ventContextText}>
                    Anonymous by default · no public comments, upvotes only. Attach a photo or 5-second clip if you want.
                  </Text>
                </View>
              </View>
            ) : null}

            {channelContext && !isVentPost ? (
              <View style={styles.channelContextCard}>
                <Ionicons name={channelContext.icon} size={18} color={theme.colors.accent} />
                <View style={styles.ventContextCopy}>
                  <Text style={styles.ventContextTitle}>Posting in #{channelContext.label}</Text>
                  <Text style={styles.ventContextText}>{channelContext.description}</Text>
                </View>
              </View>
            ) : null}

            <TextInput
              style={styles.titleInput}
              placeholder={isVentPost ? 'Headline (e.g. "4-hour rolling delay at MCO...")' : 'Post title'}
              placeholderTextColor={theme.colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <TextInput
              style={styles.contentInput}
              placeholder={
                isVentPost
                  ? 'Let it out — anonymous crew who live the line get it...'
                  : 'Share the useful details crew will search for later...'
              }
              placeholderTextColor={theme.colors.textMuted}
              multiline
              value={content}
              onChangeText={setContent}
            />

            <Text style={styles.label}>{isVentPost ? 'Tag your vent (optional)' : 'Organize this post'}</Text>
            <TextInput
              style={styles.airportInput}
              placeholder="Airport or base tag, like MCO, FLL, JFK, LAX"
              placeholderTextColor={theme.colors.textMuted}
              value={airportTag}
              onChangeText={setAirportTag}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <View style={styles.topicGrid}>
              {(isVentPost
                ? ['Delays', 'Scheduling', 'Reserve', 'Passengers', 'Hotels', 'Catering', 'Commuting', 'Gate Ops']
                : ['Crash Pads', 'Reserve', 'Commuting', 'Hotels', 'Parking', 'Training', 'Deals', 'Safety']
              ).map((tag) => {
                const active = topicTags.includes(tag);
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.topicChip, active && styles.topicChipActive]}
                    onPress={() => toggleTopicTag(tag)}
                  >
                    <Text style={[styles.topicChipText, active && styles.topicChipTextActive]}>{tag}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="eye-off-outline" size={20} color={theme.colors.textMuted} />
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.settingLabel}>Post Anonymously</Text>
                    <View style={{ backgroundColor: 'rgba(255, 47, 58, 0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(255, 47, 58, 0.4)' }}>
                      <Text style={{ color: '#ff2f3a', fontSize: 10, fontWeight: '800' }}>18+ ONLY</Text>
                    </View>
                  </View>
                  <Text style={styles.settingSub}>Hide your name and airline role (Must be 18+)</Text>
                </View>
              </View>
              <Switch
                value={isAnonymous}
                onValueChange={(val) => {
                  if (val) {
                    Alert.alert(
                      '18+ Age Requirement',
                      'Anonymous posting is strictly restricted to users aged 18 and older. By continuing, you certify that you are at least 18 years old and agree to our zero-tolerance standards against objectionable content.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'I am 18+ & Agree', onPress: () => setIsAnonymous(true) }
                      ]
                    );
                  } else {
                    setIsAnonymous(false);
                  }
                }}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              />
            </View>

            {/* Zero Tolerance UGC Banner */}
            <View style={{
              marginVertical: 10,
              padding: 12,
              borderRadius: 10,
              backgroundColor: isAnonymous ? 'rgba(255, 47, 58, 0.08)' : 'rgba(0, 229, 255, 0.06)',
              borderWidth: 1,
              borderColor: isAnonymous ? 'rgba(255, 47, 58, 0.25)' : 'rgba(0, 229, 255, 0.2)',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10
            }}>
              <Ionicons 
                name={isAnonymous ? "alert-circle" : "shield-checkmark"} 
                size={20} 
                color={isAnonymous ? "#ff2f3a" : theme.colors.accent} 
              />
              <Text style={{ flex: 1, fontSize: 11.5, color: theme.colors.textMuted, lineHeight: 16 }}>
                <Text style={{ fontWeight: '700', color: isAnonymous ? "#ff2f3a" : theme.colors.text }}>
                  {isAnonymous ? 'Age 18+ & Zero-Tolerance Community Standards: ' : 'Zero-Tolerance Community Standards: '}
                </Text>
                {isAnonymous
                  ? 'Anonymous posting is restricted to adults aged 18 and older. Anonymous posts are strictly monitored. Harassment, objectionable content, and abusive behavior will result in immediate post removal and account ejection within 24 hours.'
                  : 'All posts must comply with our EULA terms. Objectionable content or abusive behavior will result in post removal and permanent account ejection.'}
              </Text>
            </View>

            <View style={{ marginBottom: theme.spacing.md }}>
              {videoUri ? (
                <View style={styles.videoPreviewWrap}>
                  <VentVideoPlayer
                    uri={videoUri}
                    durationSec={videoDurationSec}
                    autoPlay
                  />
                  <TouchableOpacity
                    style={styles.removeMediaBadge}
                    onPress={() => {
                      setVideoUri(null);
                      setVideoDurationSec(undefined);
                    }}
                  >
                    <Ionicons name="close-circle" size={24} color="#FF2F3A" />
                  </TouchableOpacity>
                </View>
              ) : photoUri ? (
                <View style={styles.imagePreviewContainer}>
                  <Image source={{ uri: photoUri }} style={styles.imagePreview} />
                  <TouchableOpacity style={styles.removeImageBtn} onPress={() => setPhotoUri(null)}>
                    <Ionicons name="close-circle" size={24} color={theme.colors.error} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.mediaActionsRow}>
                  <TouchableOpacity style={[styles.mediaBtn, { flex: 1 }]} onPress={handlePickPhoto}>
                    <Ionicons name="image-outline" size={20} color={theme.colors.accent} />
                    <Text style={styles.mediaBtnText}>Add Photo</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.mediaBtn, styles.mediaBtnVideo, { flex: 1 }]}
                    onPress={handlePickShortVideo}
                  >
                    <Ionicons name="videocam-outline" size={20} color="#FF2F3A" />
                    <Text style={[styles.mediaBtnText, { color: '#FF2F3A' }]}>5s Video</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <Text style={{ fontSize: 10.5, color: theme.colors.textMuted, textAlign: 'center', marginVertical: 8 }}>
              By posting, you agree to our Terms (EULA), confirm you are 18+, and adhere to our zero-tolerance policy against objectionable content.
            </Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const createStyles = (theme: AppTheme) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: theme.colors.background,
    height: '92%',
    borderTopLeftRadius: theme.roundness.lg,
    borderTopRightRadius: theme.roundness.lg,
    padding: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  cancelText: {
    color: theme.colors.textMuted,
    fontSize: 16,
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  postText: {
    color: theme.colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  postTextDisabled: {
    opacity: 0.5,
  },
  label: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  categoryScroll: {
    flexGrow: 0,
    marginBottom: theme.spacing.lg,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.roundness.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  categoryLabel: {
    color: theme.colors.text,
    fontSize: 14,
  },
  categoryLabelActive: {
    color: theme.colors.background,
    fontWeight: 'bold',
  },
  ventContextCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: theme.roundness.md,
    borderWidth: 1,
    borderColor: theme.colors.error + '40',
    backgroundColor: theme.colors.error + '10',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  channelContextCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: theme.roundness.md,
    borderWidth: 1,
    borderColor: theme.colors.accent + '40',
    backgroundColor: theme.colors.accent + '10',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  ventContextCopy: {
    flex: 1,
    gap: 3,
  },
  ventContextTitle: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  ventContextText: {
    color: theme.colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  titleInput: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: theme.spacing.md,
  },
  contentInput: {
    color: theme.colors.text,
    fontSize: 16,
    minHeight: 130,
    textAlignVertical: 'top',
    marginBottom: theme.spacing.lg,
  },
  airportInput: {
    height: 48,
    borderRadius: theme.roundness.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: theme.spacing.md,
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing.lg,
  },
  topicChip: {
    borderRadius: theme.roundness.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  topicChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  topicChipText: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  topicChipTextActive: {
    color: theme.colors.background,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.roundness.md,
    marginBottom: theme.spacing.lg,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingLabel: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: 'bold',
  },
  settingSub: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  mediaActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  mediaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.accent + '0D',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: theme.roundness.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.accent + '33',
    justifyContent: 'center',
  },
  mediaBtnVideo: {
    backgroundColor: 'rgba(255, 47, 58, 0.08)',
    borderColor: 'rgba(255, 47, 58, 0.35)',
  },
  mediaBtnText: {
    color: theme.colors.accent,
    fontWeight: 'bold',
    fontSize: 13.5,
  },
  videoPreviewWrap: {
    position: 'relative',
    borderRadius: theme.roundness.md,
    overflow: 'hidden',
  },
  removeMediaBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(10, 11, 18, 0.72)',
    borderRadius: 14,
  },
  imagePreviewContainer: {
    position: 'relative',
    width: 90,
    height: 90,
    borderRadius: theme.roundness.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 12,
  },
});
