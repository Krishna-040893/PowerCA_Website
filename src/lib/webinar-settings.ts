import { createClient } from '@supabase/supabase-js'

import { logger } from '@/lib/logger'

/**
 * The admin portal's on/off switch for the Saturday live webinar, stored in the
 * `site_settings` key/value table (migration 064).
 *
 * When it is off the website hides the header "Live Webinar" button, the
 * /live-webinar page shows a "no webinar right now" note instead of the form,
 * registrations and link lookups are refused, and no link emails go out.
 *
 * No row (the switch was never used) means on, so the webinar keeps working
 * exactly as before until an admin turns it off.
 */
export const WEBINAR_ENABLED_KEY = 'webinar_enabled'

function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

/** Whether the live webinar is switched on. Fails open: a database problem leaves it on. */
export async function isWebinarEnabled(): Promise<boolean> {
  const supabase = getClient()
  if (!supabase) return true
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', WEBINAR_ENABLED_KEY)
      .maybeSingle()
    if (error) {
      logger.warn('Could not read the webinar on/off setting', { error: error.message })
      return true
    }
    return data?.value !== 'false'
  } catch (error) {
    logger.warn('Could not read the webinar on/off setting', { error })
    return true
  }
}

/** Saves the switch. Returns an error message, or null when saved. */
export async function setWebinarEnabled(enabled: boolean): Promise<string | null> {
  const supabase = getClient()
  if (!supabase) return 'Database configuration missing'
  const { error } = await supabase
    .from('site_settings')
    .upsert(
      { key: WEBINAR_ENABLED_KEY, value: enabled ? 'true' : 'false', updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    )
  if (error) {
    logger.error('Failed to save the webinar on/off setting', { error: error.message })
    return error.message
  }
  return null
}

/** Message shown to visitors when they try to register or join while it is off. */
export const WEBINAR_CLOSED_MESSAGE =
  'There is no live webinar open for registration right now. Please check back soon.'
