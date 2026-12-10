import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { requireAdminAuth, createUnauthorizedResponse } from '@/lib/auth/admin-session'
import { logger } from '@/lib/logger'

const STATUSES = ['pending', 'approved', 'rejected'] as const
type ReviewStatus = (typeof STATUSES)[number]

function getSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseServiceKey) return null
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function readIds(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  if (!value.every((id) => typeof id === 'string' && id.length > 0)) return null
  return value as string[]
}

// GET - All reviews with the post they belong to
export async function GET(_request: NextRequest) {
  try {
    const session = await requireAdminAuth()
    if (!session) return createUnauthorizedResponse()

    const supabase = getSupabase()
    if (!supabase) {
      return NextResponse.json({ reviews: [], error: 'Database configuration missing' }, { status: 200 })
    }

    const { data: reviews, error } = await supabase
      .from('blog_reviews')
      .select('id, post_id, name, email, rating, comment, status, created_at, blog_posts(title, slug)')
      .order('created_at', { ascending: false })

    if (error) {
      logger.error('Error fetching blog reviews:', error)
      return NextResponse.json({ reviews: [], error: error.message }, { status: 200 })
    }

    return NextResponse.json({ reviews: reviews || [], total: reviews?.length || 0 })
  } catch (error) {
    logger.error('Failed to fetch blog reviews:', error)
    return NextResponse.json(
      { reviews: [], error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 200 }
    )
  }
}

// PATCH - Approve / reject / reset reviews: { ids: string[], status }
export async function PATCH(request: NextRequest) {
  try {
    const session = await requireAdminAuth()
    if (!session) return createUnauthorizedResponse()

    const body = await request.json()
    const ids = readIds(body?.ids)
    const status = body?.status as ReviewStatus

    if (!ids) {
      return NextResponse.json({ error: 'Please provide an array of review IDs.' }, { status: 400 })
    }
    if (!STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
    }

    const supabase = getSupabase()
    if (!supabase) {
      return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })
    }

    const { error } = await supabase.from('blog_reviews').update({ status }).in('id', ids)
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    logger.info('Blog reviews status updated', { count: ids.length, status })
    return NextResponse.json({ success: true, updatedCount: ids.length })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Remove reviews: { ids: string[] }
export async function DELETE(request: NextRequest) {
  try {
    const session = await requireAdminAuth()
    if (!session) return createUnauthorizedResponse()

    const body = await request.json()
    const ids = readIds(body?.ids)
    if (!ids) {
      return NextResponse.json({ error: 'Please provide an array of IDs to delete.' }, { status: 400 })
    }

    const supabase = getSupabase()
    if (!supabase) {
      return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })
    }

    const { error } = await supabase.from('blog_reviews').delete().in('id', ids)
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    logger.info('Blog reviews deleted', { count: ids.length })
    return NextResponse.json({ success: true, deletedCount: ids.length })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Internal server error' }, { status: 500 })
  }
}
