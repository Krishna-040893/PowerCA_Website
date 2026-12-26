import { NextRequest, NextResponse } from 'next/server'

import { requireAdminAuth, createUnauthorizedResponse } from '@/lib/auth/admin-session'
import { logger } from '@/lib/logger'
import { getServiceClient, WEBINAR_COLUMNS } from '@/lib/webinar'
import { parseWebinarInput } from '@/lib/webinar-admin'

type Params = { params: Promise<{ id: string }> }

/** One webinar, for the participants page heading. */
export async function GET(_request: NextRequest, { params }: Params) {
  const session = await requireAdminAuth()
  if (!session) return createUnauthorizedResponse()
  const { id } = await params

  const supabase = getServiceClient()
  if (!supabase) return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })

  const { data, error } = await supabase.from('webinars').select(WEBINAR_COLUMNS).eq('id', id).maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Webinar not found' }, { status: 404 })
  return NextResponse.json({ webinar: data })
}

/** Edit a webinar, or flip its meeting-link switch. */
export async function PATCH(request: NextRequest, { params }: Params) {
  const session = await requireAdminAuth()
  if (!session) return createUnauthorizedResponse()
  const { id } = await params

  const parsed = parseWebinarInput(await request.json().catch(() => null), true)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })

  const supabase = getServiceClient()
  if (!supabase) return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })

  const update: Record<string, unknown> = { ...parsed.value, updated_at: new Date().toISOString() }
  // A changed start or reminder time means the reminder should go out again at the new time.
  if (parsed.value.starts_at !== undefined || parsed.value.reminder_minutes_before !== undefined) {
    const { data: current } = await supabase
      .from('webinars')
      .select('starts_at, reminder_minutes_before')
      .eq('id', id)
      .maybeSingle()
    const startChanged =
      parsed.value.starts_at !== undefined &&
      current &&
      Date.parse(current.starts_at) !== Date.parse(parsed.value.starts_at)
    const reminderChanged =
      parsed.value.reminder_minutes_before !== undefined &&
      current &&
      current.reminder_minutes_before !== parsed.value.reminder_minutes_before
    if (startChanged || reminderChanged) update.links_sent_at = null
  }

  const { data, error } = await supabase
    .from('webinars')
    .update(update)
    .eq('id', id)
    .select(WEBINAR_COLUMNS)
    .maybeSingle()
  if (error) {
    logger.error('Failed to update webinar', error)
    return NextResponse.json({ error: 'Could not save the webinar' }, { status: 500 })
  }
  if (!data) return NextResponse.json({ error: 'Webinar not found' }, { status: 404 })
  return NextResponse.json({ webinar: data })
}

/** Deletes a webinar and everyone registered for it. */
export async function DELETE(_request: NextRequest, { params }: Params) {
  const session = await requireAdminAuth()
  if (!session) return createUnauthorizedResponse()
  const { id } = await params

  const supabase = getServiceClient()
  if (!supabase) return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })

  const { error } = await supabase.from('webinars').delete().eq('id', id)
  if (error) {
    logger.error('Failed to delete webinar', error)
    return NextResponse.json({ error: 'Could not delete the webinar' }, { status: 500 })
  }
  logger.info('Webinar deleted', { id })
  return NextResponse.json({ success: true })
}
