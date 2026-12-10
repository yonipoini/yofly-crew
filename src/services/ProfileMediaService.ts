import { supabase } from '../lib/supabase';

const PROFILE_MEDIA_BUCKET = 'listing-images';

const inferImageContentType = (uri: string, headerType?: string | null): string => {
  if (headerType && headerType.startsWith('image/') && headerType !== 'application/octet-stream') {
    return headerType;
  }
  const lower = uri.toLowerCase();
  if (/\.png(\?|$)/.test(lower)) return 'image/png';
  if (/\.webp(\?|$)/.test(lower)) return 'image/webp';
  if (/\.heic(\?|$)/.test(lower)) return 'image/heic';
  if (/\.heif(\?|$)/.test(lower)) return 'image/heif';
  return 'image/jpeg';
};

export const ProfileMediaService = {
  async uploadAvatar(userId: string, uri: string) {
    const response = await fetch(uri);
    const arrayBuffer = await response.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      throw new Error('Selected image could not be read. Please pick another photo.');
    }

    const contentType = inferImageContentType(uri, response.headers.get('content-type'));
    const rawName = (uri.split('/').pop() || 'avatar.jpg')
      .split('?')[0]
      .replace(/[^a-zA-Z0-9._-]/g, '-');
    const hasExtension = /\.[a-z0-9]{2,5}$/i.test(rawName);
    const ext = contentType === 'image/png' ? '.png' : contentType === 'image/webp' ? '.webp' : '.jpg';
    const fileName = hasExtension ? rawName : `${rawName}${ext}`;
    const path = `avatars/${userId}/${Date.now()}-${fileName}`;

    const { error } = await supabase.storage.from(PROFILE_MEDIA_BUCKET).upload(path, arrayBuffer, {
      contentType,
      upsert: true,
    });

    if (error) {
      throw error;
    }

    const { data } = supabase.storage.from(PROFILE_MEDIA_BUCKET).getPublicUrl(path);
    return data?.publicUrl || path;
  },

  async resolveAvatarUrl(value?: string | null) {
    if (!value) {
      return undefined;
    }

    const trimmed = value.trim();
    if (!trimmed) {
      return undefined;
    }

    // If a previously stored signed URL expired, extract the storage path and upgrade to permanent public URL
    const signedMatch = trimmed.match(/\/storage\/v1\/object\/sign\/listing-images\/([^?]+)/i);
    if (signedMatch && signedMatch[1]) {
      const storagePath = decodeURIComponent(signedMatch[1]);
      const { data } = supabase.storage.from(PROFILE_MEDIA_BUCKET).getPublicUrl(storagePath);
      if (data?.publicUrl) {
        return data.publicUrl;
      }
    }

    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }

    const { data } = supabase.storage.from(PROFILE_MEDIA_BUCKET).getPublicUrl(trimmed);
    return data?.publicUrl || undefined;
  },
};
