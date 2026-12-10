-- Reader reviews (star rating + comment) on blog posts.
-- Reviews are submitted from the public blog page and stay hidden until an
-- admin approves them. All reads/writes go through server routes using the
-- service role, so no public RLS policy is granted (reviewer emails stay private).

CREATE TABLE IF NOT EXISTS public.blog_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blog_reviews_post_status
  ON public.blog_reviews(post_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_reviews_status
  ON public.blog_reviews(status, created_at DESC);

ALTER TABLE public.blog_reviews ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION update_blog_reviews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_blog_reviews_updated_at ON public.blog_reviews;
CREATE TRIGGER update_blog_reviews_updated_at
  BEFORE UPDATE ON public.blog_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_blog_reviews_updated_at();

COMMENT ON TABLE public.blog_reviews IS 'Reader star ratings and comments on blog posts; shown publicly only when status = approved';
