import { NextResponse } from 'next/server'

import { getCurrentWebinar, getServiceClient } from '@/lib/webinar'
import { isWebinarEnabled } from '@/lib/webinar-settings'

export const dynamic = 'force-dynamic'

/**
 * Whether the header should show the "Live Webinar" button: the admin switch is on
 * and a webinar is scheduled. Cached at the edge for a few seconds so busy pages
 * don't hit the database on every visit, while admin changes still show up within
 * about half a minute.
 */
export async function GET() {
  let enabled = await isWebinarEnabled()
  if (enabled) {
    const supabase = getServiceClient()
    // A database problem keeps the button, as before; no scheduled webinar hides it.
    enabled = supabase ? await getCurrentWebinar(supabase).then(Boolean, () => true) : true
  }
  return NextResponse.json(
    { enabled },
    { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=15' } }
  )
}
