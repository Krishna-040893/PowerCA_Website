import { NextResponse } from 'next/server'

import { isWebinarEnabled } from '@/lib/webinar-settings'

export const dynamic = 'force-dynamic'

/**
 * Whether the header should show the "Live Webinar" button. Cached at the edge for
 * a few seconds so busy pages don't hit the database on every visit, while a change
 * in the admin portal still shows up within about half a minute.
 */
export async function GET() {
  return NextResponse.json(
    { enabled: await isWebinarEnabled() },
    { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=15' } }
  )
}
