import { NextRequest, NextResponse } from 'next/server'

import { requireAdminAuth, createUnauthorizedResponse } from '@/lib/auth/admin-session'
import { logger } from '@/lib/logger'
import { getServiceClient, WEBINAR_COLUMNS, type WebinarRow } from '@/lib/webinar'
import { parseWebinarInput } from '@/lib/webinar-admin'

const MISSING_TABLE_HINT =
  'The webinars table does not exist yet. Run supabase/migrations/067_create_webinars.sql in the Supabase SQL editor, then refresh.'

function isMissingTable(message: string) {
  return message.includes('webinars') && (message.includes('does not exist') || message.includes('schema cache'))
}

/** All webinars, newest first, each with how many people registered. */
export async function GET(_request: NextRequest) {
  const session = await requireAdminAuth()
  if (!session) return createUnauthorizedResponse()

  const supabase = getServiceClient()
  if (!supabase) return NextResponse.json({ webinars: [], error: 'Database configuration missing' })

  const { data, error } = await supabase
    .from('webinars')
    .select(WEBINAR_COLUMNS)
    .order('starts_at', { ascending: false })
  if (error) {
    logger.error('Error fetching webinars', error)
    return NextResponse.json({ webinars: [], error: isMissingTable(error.message) ? MISSING_TABLE_HINT : error.message })
  }

  const webinars = (data || []) as WebinarRow[]
  const { data: regs } = await supabase
    .from('webinar_registrations')
    .select('webinar_id')
    .in('webinar_id', webinars.length ? webinars.map((w) => w.id) : ['00000000-0000-0000-0000-000000000000'])
  const counts = new Map<string, number>()
  for (const r of regs || []) counts.set(r.webinar_id, (counts.get(r.webinar_id) || 0) + 1)

  return NextResponse.json({
    webinars: webinars.map((w) => ({ ...w, registration_count: counts.get(w.id) || 0 })),
  })
}

export async function POST(request: NextRequest) {
  const session = await requireAdminAuth()
  if (!session) return createUnauthorizedResponse()

  const parsed = parseWebinarInput(await request.json().catch(() => null), false)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })

  const supabase = getServiceClient()
  if (!supabase) return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 })

  const { data, error } = await supabase.from('webinars').insert([parsed.value]).select(WEBINAR_COLUMNS).single()
  if (error) {
    logger.error('Failed to create webinar', error)
    return NextResponse.json(
      { error: isMissingTable(error.message) ? MISSING_TABLE_HINT : 'Could not create the webinar' },
      { status: 500 }
    )
  }
  return NextResponse.json({ webinar: { ...data, registration_count: 0 } })
}
