import { NextRequest, NextResponse } from 'next/server'

import { requireAdminAuth, createUnauthorizedResponse } from '@/lib/auth/admin-session'
import { isWebinarEnabled, setWebinarEnabled } from '@/lib/webinar-settings'

/** The live webinar on/off switch on the Webinar Registrations admin page. */
export async function GET(_request: NextRequest) {
  const session = await requireAdminAuth()
  if (!session) return createUnauthorizedResponse()

  return NextResponse.json({ enabled: await isWebinarEnabled() })
}

export async function PUT(request: NextRequest) {
  const session = await requireAdminAuth()
  if (!session) return createUnauthorizedResponse()

  const body = await request.json().catch(() => null)
  if (typeof body?.enabled !== 'boolean') {
    return NextResponse.json({ error: 'Please send enabled as true or false.' }, { status: 400 })
  }

  const error = await setWebinarEnabled(body.enabled)
  if (error) {
    return NextResponse.json({ error: 'Could not save the setting. Please try again.' }, { status: 500 })
  }
  return NextResponse.json({ enabled: body.enabled })
}
