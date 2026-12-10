import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

import { logger } from '@/lib/logger'
import { withRateLimit, RateLimits } from '@/lib/middleware'
import { createErrorResponse, isServiceConfigured, ErrorType } from '@/lib/error-handler'
import { sanitizeRequired } from '@/lib/sanitize'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Accepts a reader's star rating and comment on a published blog post.
 * Saved as `pending`; it appears on the post only after an admin approves it.
 */
async function handleReview(request: NextRequest) {
  let data: Record<string, unknown>
  try {
    const body = await request.json()
    if (typeof body !== 'object' || body === null) throw new Error('not an object')
    data = body as Record<string, unknown>
  } catch {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid request payload', { statusCode: 400 })
  }

  const postId = sanitizeRequired(data.postId)
  const name = sanitizeRequired(data.name).slice(0, 150)
  const email = sanitizeRequired(data.email).slice(0, 255)
  const comment = sanitizeRequired(data.comment).slice(0, 2000)
  const rating = Number(data.rating)

  if (!uuidRegex.test(postId)) {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid blog post', { statusCode: 400 })
  }
  if (!name || !email || !comment) {
    return createErrorResponse(ErrorType.VALIDATION, 'Name, email and review are required', { statusCode: 400 })
  }
  if (!emailRegex.test(email)) {
    return createErrorResponse(ErrorType.VALIDATION, 'Invalid email address', { statusCode: 400 })
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return createErrorResponse(ErrorType.VALIDATION, 'Please choose a rating from 1 to 5 stars', { statusCode: 400 })
  }

  if (!isServiceConfigured('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY')) {
    return createErrorResponse(ErrorType.DATABASE, 'Reviews are not available right now', { statusCode: 503 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.SUPABASE_SERVICE_ROLE_KEY as string,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )

  const { data: post } = await supabase
    .from('blog_posts')
    .select('id')
    .eq('id', postId)
    .eq('is_published', true)
    .maybeSingle()

  if (!post) {
    return createErrorResponse(ErrorType.VALIDATION, 'Blog post not found', { statusCode: 404 })
  }

  const { error } = await supabase
    .from('blog_reviews')
    .insert([{ post_id: postId, name, email, rating, comment, status: 'pending' }])

  if (error) {
    logger.error('Failed to save blog review', error)
    return createErrorResponse(ErrorType.DATABASE, 'Could not submit your review. Please try again.', { statusCode: 500 })
  }

  logger.info('Blog review submitted', { postId, rating })
  return NextResponse.json({ success: true })
}

export const POST = withRateLimit(handleReview, RateLimits.STRICT)
