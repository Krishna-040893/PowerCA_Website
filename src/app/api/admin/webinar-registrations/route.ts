import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { requireAdminAuth, createUnauthorizedResponse } from '@/lib/auth/admin-session'
import { logger } from '@/lib/logger'

function getSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseServiceKey) return null
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/** Lists everyone who registered for one webinar (?webinarId=), newest first. */
export async function GET(request: NextRequest) {
  try {
    const session = await requireAdminAuth()
    if (!session) {
      return createUnauthorizedResponse()
    }

    const supabase = getSupabase()
    if (!supabase) {
      return NextResponse.json({ registrations: [], error: 'Database configuration missing' }, { status: 200 })
    }

    const webinarId = request.nextUrl.searchParams.get('webinarId')
    let query = supabase
      .from('webinar_registrations')
      .select('id, webinar_id, name, email, phone, firm_name, city, created_at')
      .order('created_at', { ascending: false })
    if (webinarId) query = query.eq('webinar_id', webinarId)
    const { data, error } = await query

    if (error) {
      logger.error('Error fetching webinar registrations', error)
      return NextResponse.json({ registrations: [], error: error.message }, { status: 200 })
    }

    return NextResponse.json({ registrations: data || [], total: data?.length || 0 })
  } catch (error) {
    logger.error('Failed to fetch webinar registrations', error)
    return NextResponse.json(
      { registrations: [], error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 200 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireAdminAuth()
    if (!session) {
      return createUnauthorizedResponse()
    }

    const body = await request.json().catch(() => null)
    const ids: unknown = body?.ids
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id) => typeof id === 'string')) {
      return NextResponse.json({ error: 'Please provide an array of IDs to delete.' }, { status: 400 })
    }

    const supabase = getSupabase()
    if (!supabase) {
      return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })
    }

    const { error } = await supabase.from('webinar_registrations').delete().in('id', ids)
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    logger.info('Webinar registrations deleted', { count: ids.length })
    return NextResponse.json({ success: true, deletedCount: ids.length })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
