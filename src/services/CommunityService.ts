import { supabase } from '../lib/supabase';
import { CreateCommunityPostInput, Post, PostCategory, PostComment } from '../types/community';
import { CrewAccessService } from './CrewAccessService';
import { ChatMediaService } from './ChatMediaService';

type PostRow = {
  id: string;
  author_id: string;
  type: PostCategory;
  title: string;
  content: string;
  airport_code?: string | null;
  topic_tags?: string[] | null;
  post_scope?: Post['postScope'] | null;
  metadata?: Record<string, unknown> | null;
  is_anonymous: boolean;
  like_count: number | null;
  comment_count: number | null;
  post_votes?: { count: number }[] | null;
  post_comments?: { count: number }[] | null;
  created_at: string;
  profiles?: {
    full_name?: string | null;
    role?: string | null;
    avatar_url?: string | null;
  } | null;
};

type CommentRow = {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  profiles?: {
    full_name?: string | null;
    role?: string | null;
  } | null;
};

const normalizeRole = (role?: string | null): Post['authorRole'] => {
  if (role === 'PILOT' || role === 'FA' || role === 'DISPATCH' || role === 'GROUND') {
    return role;
  }

  return 'GROUND';
};

const extractEmbeddedCount = (relation?: { count: number }[] | null): number =>
  Number(relation?.[0]?.count ?? 0) || 0;

const mapPostRow = (
  row: PostRow,
  viewerState: { upvotedPostIds: Set<string>; savedPostIds: Set<string> }
): Post => {
  const isUpvoted = viewerState.upvotedPostIds.has(row.id);
  const embeddedVotes = extractEmbeddedCount(row.post_votes);
  const embeddedComments = extractEmbeddedCount(row.post_comments);

  return {
    id: row.id,
    category: row.type as PostCategory,
    airportCode: row.airport_code || getFallbackAirportCode(row.content),
    topicTags:
      Array.isArray(row.topic_tags) && row.topic_tags.length > 0
        ? row.topic_tags
        : getFallbackTopicTags(row.content),
    postScope: row.post_scope || undefined,
    title: row.title,
    content: row.content,
    imageUrl:
      typeof row.metadata?.imageUrl === 'string' && row.metadata.imageUrl.trim().length > 0
        ? row.metadata.imageUrl
        : undefined,
    videoUrl:
      typeof row.metadata?.videoUrl === 'string' && row.metadata.videoUrl.trim().length > 0
        ? row.metadata.videoUrl
        : undefined,
    videoDurationSec:
      typeof row.metadata?.videoDurationSec === 'number'
        ? row.metadata.videoDurationSec
        : undefined,
    authorId: row.author_id,
    authorName: row.is_anonymous ? 'Anonymous Crew' : row.profiles?.full_name || 'Crew Member',
    authorRole: row.is_anonymous ? 'GROUND' : normalizeRole(row.profiles?.role),
    authorAvatar: row.is_anonymous ? undefined : row.profiles?.avatar_url || undefined,
    createdAt: row.created_at,
    upvotes: Math.max(row.like_count || 0, embeddedVotes, isUpvoted ? 1 : 0),
    commentCount: Math.max(row.comment_count || 0, embeddedComments),
    isAnonymous: row.is_anonymous,
    isUpvoted,
    isSaved: viewerState.savedPostIds.has(row.id),
  };
};

const mapCommentRow = (row: CommentRow): PostComment => ({
  id: row.id,
  postId: row.post_id,
  authorId: row.author_id,
  authorName: row.profiles?.full_name || 'Crew Member',
  authorRole: normalizeRole(row.profiles?.role),
  content: row.content,
  createdAt: row.created_at,
});

const isValidUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const MISSING_TABLE_ERROR_CODES = new Set(['42P01', 'PGRST205']);
const MISSING_COLUMN_ERROR_CODES = new Set(['42703', 'PGRST204']);

const isMissingTableError = (error: { code?: string } | null | undefined) =>
  typeof error?.code === 'string' && MISSING_TABLE_ERROR_CODES.has(error.code);

const isMissingStructuredPostColumnError = (error: { code?: string; message?: string } | null | undefined) =>
  (typeof error?.code === 'string' && MISSING_COLUMN_ERROR_CODES.has(error.code)) ||
  /airport_code|topic_tags|post_scope|metadata/i.test(error?.message || '');

const getHashtagTags = (content: string) =>
  Array.from(new Set((content.match(/#[A-Za-z0-9_]+/g) || []).map((tag) => tag.replace('#', ''))));

const getFallbackAirportCode = (content: string) => {
  const match = getHashtagTags(content).find((tag) => /^[A-Za-z]{3}$/.test(tag));
  return match?.toUpperCase();
};

const getFallbackTopicTags = (content: string) =>
  getHashtagTags(content)
    .filter((tag) => !/^[A-Za-z]{3}$/.test(tag))
    .map((tag) => tag.replace(/([a-z])([A-Z])/g, '$1 $2'));

export const CommunityService = {
  async getViewerState(userId?: string) {
    if (!userId) {
      return {
        upvotedPostIds: new Set<string>(),
        savedPostIds: new Set<string>(),
      };
    }

    const [votesResult, savesResult] = await Promise.all([
      supabase.from('post_votes').select('post_id').eq('user_id', userId),
      supabase.from('saved_posts').select('post_id').eq('user_id', userId),
    ]);

    if (votesResult.error) {
      console.warn('Error fetching post votes:', votesResult.error);
    }

    if (savesResult.error) {
      console.warn('Error fetching saved posts:', savesResult.error);
    }

    return {
      upvotedPostIds: new Set<string>((votesResult.data || []).map((row: any) => String(row.post_id))),
      savedPostIds: new Set<string>((savesResult.data || []).map((row: any) => String(row.post_id))),
    };
  },

  /**
   * Fetch latest posts
   */
  async getPosts(category?: PostCategory, userId?: string): Promise<Post[]> {
    const buildQuery = (selectFields: string) => {
      let query = supabase
        .from('posts')
        .select(selectFields)
        .order('created_at', { ascending: false });

      if (category) {
        query = query.eq('type', category);
      }

      return query;
    };

    const [primaryResult, viewerState] = await Promise.all([
      buildQuery('*, profiles(full_name, role, avatar_url), post_comments(count), post_votes(count)'),
      this.getViewerState(userId),
    ]);

    let { data, error } = primaryResult;

    if (error) {
      const fallbackResult = await buildQuery('*, profiles(full_name, role, avatar_url)');
      data = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (error) {
      console.warn(
        isMissingTableError(error)
          ? 'Supabase posts table unavailable, showing an empty community feed:'
          : 'Post feed fetch failed:',
        error
      );
      return [];
    }

    const posts = ((data || []) as PostRow[]).map((row) => mapPostRow(row, viewerState));
    return Promise.all(
      posts.map(async (p) => {
        const [resolvedImage, resolvedVideo] = await Promise.all([
          p.imageUrl ? ChatMediaService.resolveAttachmentUrl(p.imageUrl) : Promise.resolve(undefined),
          p.videoUrl ? ChatMediaService.resolveAttachmentUrl(p.videoUrl) : Promise.resolve(undefined),
        ]);
        return {
          ...p,
          imageUrl: resolvedImage,
          videoUrl: resolvedVideo,
        };
      })
    );
  },

  async getPostById(postId: string, userId?: string): Promise<Post | null> {
    if (!isValidUuid(postId)) {
      return null;
    }

    const [primaryResult, viewerState] = await Promise.all([
      supabase
        .from('posts')
        .select('*, profiles(full_name, role, avatar_url), post_comments(count), post_votes(count)')
        .eq('id', postId)
        .maybeSingle(),
      this.getViewerState(userId),
    ]);

    let { data, error } = primaryResult;

    if (error) {
      const fallbackResult = await supabase
        .from('posts')
        .select('*, profiles(full_name, role, avatar_url)')
        .eq('id', postId)
        .maybeSingle();
      data = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (error) {
      console.warn(
        isMissingTableError(error)
          ? 'Supabase posts table unavailable while loading post detail:'
          : 'Post detail fetch failed:',
        error
      );
      return null;
    }

    if (!data) {
      return null;
    }

    const mapped = mapPostRow(data as PostRow, viewerState);
    if (mapped.imageUrl) {
      mapped.imageUrl = await ChatMediaService.resolveAttachmentUrl(mapped.imageUrl);
    }
    if (mapped.videoUrl) {
      mapped.videoUrl = await ChatMediaService.resolveAttachmentUrl(mapped.videoUrl);
    }
    return mapped;
  },

  async getComments(postId: string): Promise<PostComment[]> {
    const { data, error } = await supabase
      .from('post_comments')
      .select('*, profiles(full_name, role)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (error) {
      console.warn(
        isMissingTableError(error)
          ? 'Supabase comments table unavailable, showing no comments:'
          : 'Post comments fetch failed:',
        error
      );
      return [];
    }

    return ((data || []) as CommentRow[]).map(mapCommentRow);
  },

  async refreshPostCounts(postId: string) {
    const [voteCountResult, commentCountResult] = await Promise.all([
      supabase.from('post_votes').select('*', { count: 'exact', head: true }).eq('post_id', postId),
      supabase.from('post_comments').select('*', { count: 'exact', head: true }).eq('post_id', postId),
    ]);

    if (voteCountResult.error) {
      throw voteCountResult.error;
    }

    if (commentCountResult.error) {
      throw commentCountResult.error;
    }

    const likeCount = voteCountResult.count || 0;
    const commentCount = commentCountResult.count || 0;

    try {
      await supabase
        .from('posts')
        .update({
          like_count: likeCount,
          comment_count: commentCount,
        })
        .eq('id', postId);
    } catch {
      // Non-fatal if posts table update is RLS restricted to the author
    }

    return { likeCount, commentCount };
  },

  /**
   * Create a new post
   */
  async createPost(post: CreateCommunityPostInput): Promise<Post> {
    const user = await CrewAccessService.requireVerifiedCrew();
    const structuredInsert = {
      author_id: user.id,
      type: post.category,
      title: post.title,
      content: post.content,
      is_anonymous: post.isAnonymous,
      airport_code: post.airportCode?.trim().toUpperCase() || null,
      topic_tags: post.topicTags || [],
      post_scope: post.postScope || (post.airportCode ? 'LOCAL' : 'GLOBAL'),
      metadata: {
        source: 'crew-community',
        createdVia: 'mobile-composer',
        ...(post.imageUrl ? { imageUrl: post.imageUrl } : {}),
        ...(post.videoUrl ? { videoUrl: post.videoUrl } : {}),
        ...(typeof post.videoDurationSec === 'number'
          ? { videoDurationSec: post.videoDurationSec }
          : {}),
      },
    };

    let { data, error } = await supabase
      .from('posts')
      .insert(structuredInsert)
      .select('*, profiles(full_name, role, avatar_url)')
      .single();

    if (error && isMissingStructuredPostColumnError(error)) {
      const fallbackResult = await supabase
        .from('posts')
        .insert({
          author_id: user.id,
          type: post.category,
          title: post.title,
          content: post.content,
          is_anonymous: post.isAnonymous,
        })
        .select('*, profiles(full_name, role, avatar_url)')
        .single();

      data = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (error) throw error;

    const mapped = mapPostRow(data as PostRow, {
      upvotedPostIds: new Set<string>(),
      savedPostIds: new Set<string>(),
    });
    if (mapped.imageUrl) {
      mapped.imageUrl = await ChatMediaService.resolveAttachmentUrl(mapped.imageUrl);
    }
    if (mapped.videoUrl) {
      mapped.videoUrl = await ChatMediaService.resolveAttachmentUrl(mapped.videoUrl);
    }
    return mapped;
  },

  async createComment(postId: string, content: string): Promise<PostComment> {
    const user = await CrewAccessService.requireVerifiedCrew();

    const { data, error } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        author_id: user.id,
        content,
      })
      .select('*, profiles(full_name, role)')
      .single();

    if (error) {
      throw error;
    }

    try {
      await this.refreshPostCounts(postId);
    } catch {
      // Non-fatal if count sync is restricted by RLS
    }
    return mapCommentRow(data as CommentRow);
  },

  async deleteComment(commentId: string, postId: string) {
    const user = await CrewAccessService.requireVerifiedCrew();

    const { error } = await supabase
      .from('post_comments')
      .delete()
      .eq('id', commentId)
      .eq('author_id', user.id);

    if (error) {
      throw error;
    }

    const counts = await this.refreshPostCounts(postId);
    return counts;
  },

  async updatePost(postId: string, params: { title: string; content: string }) {
    const user = await CrewAccessService.requireVerifiedCrew();

    const { data, error } = await supabase
      .from('posts')
      .update({
        title: params.title,
        content: params.content,
      })
      .eq('id', postId)
      .eq('author_id', user.id)
      .select('*, profiles(full_name, role, avatar_url)')
      .single();

    if (error) {
      throw error;
    }

    return mapPostRow(data as PostRow, await this.getViewerState(user.id));
  },

  async deletePost(postId: string) {
    const user = await CrewAccessService.requireVerifiedCrew();

    await supabase.from('post_comments').delete().eq('post_id', postId);
    await supabase.from('post_votes').delete().eq('post_id', postId);
    await supabase.from('saved_posts').delete().eq('post_id', postId);

    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', postId)
      .eq('author_id', user.id);

    if (error) {
      throw error;
    }
  },

  async toggleUpvote(postId: string, isUpvoted: boolean, currentUpvotes = 0) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    let user = session?.user ?? null;

    if (!user) {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      user = authUser;
    }

    if (!user) {
      throw new Error('Please sign in to upvote posts.');
    }

    if (isUpvoted) {
      const { error } = await supabase
        .from('post_votes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', user.id);

      if (error) {
        throw error;
      }
    } else {
      const { error } = await supabase
        .from('post_votes')
        .upsert(
          {
            post_id: postId,
            user_id: user.id,
          },
          {
            onConflict: 'post_id,user_id',
            ignoreDuplicates: true,
          }
        );

      if (error) {
        throw error;
      }
    }

    let voteCount = 0;
    try {
      const counts = await this.refreshPostCounts(postId);
      voteCount = counts.likeCount;
    } catch {
      const { count } = await supabase
        .from('post_votes')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postId);
      voteCount = count ?? 0;
    }

    let dbLikeCount = currentUpvotes;
    try {
      const { data: postRow } = await supabase
        .from('posts')
        .select('like_count')
        .eq('id', postId)
        .maybeSingle();
      if (typeof postRow?.like_count === 'number') {
        dbLikeCount = postRow.like_count;
      }
    } catch {
      // Ignore fallback read failure
    }

    const expectedOptimistic = Math.max(0, currentUpvotes + (isUpvoted ? -1 : 1));
    const nextUpvotes =
      dbLikeCount !== currentUpvotes
        ? Math.max(dbLikeCount, voteCount, !isUpvoted ? 1 : 0)
        : Math.max(voteCount, expectedOptimistic, !isUpvoted ? 1 : 0);

    return {
      isUpvoted: !isUpvoted,
      upvotes: nextUpvotes,
    };
  },

  async toggleSaved(postId: string, isSaved: boolean) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    let user = session?.user ?? null;

    if (!user) {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      user = authUser;
    }

    if (!user) {
      throw new Error('Please sign in to save posts.');
    }

    if (isSaved) {
      const { error } = await supabase
        .from('saved_posts')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', user.id);

      if (error) {
        throw error;
      }
    } else {
      const { error } = await supabase
        .from('saved_posts')
        .upsert(
          {
            post_id: postId,
            user_id: user.id,
          },
          {
            onConflict: 'post_id,user_id',
            ignoreDuplicates: true,
          }
        );

      if (error) {
        throw error;
      }
    }

    return {
      isSaved: !isSaved,
    };
  }
};
