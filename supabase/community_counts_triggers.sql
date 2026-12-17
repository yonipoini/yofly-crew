-- Keep posts.like_count and posts.comment_count automatically in sync
-- even when non-authors vote or comment on a post (bypassing author-only RLS on posts).

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'post_votes'
      AND policyname = 'Public read post votes'
  ) THEN
    CREATE POLICY "Public read post votes"
      ON post_votes
      FOR SELECT
      USING (true);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION sync_post_interaction_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_post_id UUID;
BEGIN
  target_post_id := COALESCE(NEW.post_id, OLD.post_id);
  IF target_post_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  UPDATE posts
  SET
    like_count = (SELECT COUNT(*)::INTEGER FROM post_votes WHERE post_id = target_post_id),
    comment_count = (SELECT COUNT(*)::INTEGER FROM post_comments WHERE post_id = target_post_id)
  WHERE id = target_post_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_post_vote_counts ON post_votes;
CREATE TRIGGER trg_sync_post_vote_counts
  AFTER INSERT OR DELETE ON post_votes
  FOR EACH ROW
  EXECUTE FUNCTION sync_post_interaction_counts();

DROP TRIGGER IF EXISTS trg_sync_post_comment_counts ON post_comments;
CREATE TRIGGER trg_sync_post_comment_counts
  AFTER INSERT OR DELETE ON post_comments
  FOR EACH ROW
  EXECUTE FUNCTION sync_post_interaction_counts();

-- Backfill existing posts so counts match current post_votes and post_comments rows
UPDATE posts p
SET
  like_count = COALESCE((SELECT COUNT(*)::INTEGER FROM post_votes v WHERE v.post_id = p.id), 0),
  comment_count = COALESCE((SELECT COUNT(*)::INTEGER FROM post_comments c WHERE c.post_id = p.id), 0);
