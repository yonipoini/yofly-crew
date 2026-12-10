-- YoFly Crew: Allow 5-second Vent Room video clips (MP4 / MOV / WebM) + HEIC photos in private listing-images bucket
UPDATE storage.buckets
SET
  file_size_limit = 15728640, -- 15 MB max for short 5-second 720p clips & photos
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'video/mp4',
    'video/quicktime',
    'video/webm'
  ]
WHERE id = 'listing-images';
