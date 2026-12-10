import { supabase } from '../lib/supabase';

const CHAT_MEDIA_BUCKET = 'listing-images';

const inferContentType = (uri: string, blobType?: string, kind?: 'image' | 'video'): string => {
  if (blobType && blobType !== 'application/octet-stream') {
    return blobType;
  }
  const lower = uri.toLowerCase();
  if (kind === 'video' || /\.(mp4|m4v)(\?|$)/.test(lower)) return 'video/mp4';
  if (/\.mov(\?|$)/.test(lower)) return 'video/quicktime';
  if (/\.webm(\?|$)/.test(lower)) return 'video/webm';
  if (/\.png(\?|$)/.test(lower)) return 'image/png';
  if (/\.webp(\?|$)/.test(lower)) return 'image/webp';
  return 'image/jpeg';
};

export const ChatMediaService = {
  async uploadAttachment(userId: string, uri: string, kind: 'image' | 'video' = 'image') {
    const response = await fetch(uri);
    const arrayBuffer = await response.arrayBuffer();
    const rawHeaderType = response.headers.get('content-type') || undefined;
    const contentType = inferContentType(uri, rawHeaderType, kind);
    const defaultName = kind === 'video' ? 'vent-clip.mp4' : 'chat-image.jpg';
    const sanitizedName = (uri.split('/').pop() || defaultName)
      .split('?')[0]
      .replace(/[^a-zA-Z0-9._-]/g, '-');
    const path = `chat-attachments/${userId}/${Date.now()}-${sanitizedName}`;

    const { error } = await supabase.storage.from(CHAT_MEDIA_BUCKET).upload(path, arrayBuffer, {
      contentType,
      upsert: true,
    });

    if (error) {
      throw error;
    }

    return path;
  },

  async resolveAttachmentUrl(value?: string | null) {
    if (!value) {
      return undefined;
    }

    if (/^https?:\/\//i.test(value)) {
      return value;
    }

    const { data, error } = await supabase.storage.from(CHAT_MEDIA_BUCKET).createSignedUrl(value, 60 * 60);

    if (error) {
      console.warn('Failed to create signed URL for chat attachment:', error);
      return undefined;
    }

    return data.signedUrl;
  },
};
