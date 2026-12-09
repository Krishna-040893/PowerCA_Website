/**
 * API Route: Change Password
 * Lets a signed-in user set a new password after confirming their current one.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import bcrypt from 'bcryptjs'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { withRateLimit, RateLimits } from '@/lib/middleware'
import { logger } from '@/lib/logger'

const MIN_PASSWORD_LENGTH = 8

const handleChangePassword = async (request: NextRequest) => {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Please sign in again to change your password' }, { status: 401 })
    }

    const { currentPassword, newPassword } = await request.json()

    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Current and new password are required' }, { status: 400 })
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters long` },
        { status: 400 }
      )
    }

    if (newPassword === currentPassword) {
      return NextResponse.json({ error: 'New password must be different from your current password' }, { status: 400 })
    }

    // Clients are stored in registration_forms (password_hash); affiliates in
    // affiliate_registrations (password) - the same split the login uses.
    const isAffiliate = session.user.role?.toLowerCase() === 'affiliate'
    const tableName = isAffiliate ? 'affiliate_registrations' : 'registration_forms'
    const passwordColumn = isAffiliate ? 'password' : 'password_hash'

    const supabase = createAdminClient()

    const { data: user, error: fetchError } = await supabase
      .from(tableName)
      .select(`id, ${passwordColumn}`)
      .eq('id', session.user.id)
      .single()

    if (fetchError || !user) {
      logger.error('Change password: user not found', fetchError, { userId: session.user.id })
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    const storedHash = (user as Record<string, unknown>)[passwordColumn]
    if (typeof storedHash !== 'string' || !storedHash) {
      return NextResponse.json(
        { error: 'Your account has no password set. Use "Forgot password" on the sign-in page to create one.' },
        { status: 400 }
      )
    }

    const currentMatches = await bcrypt.compare(currentPassword, storedHash)
    if (!currentMatches) {
      logger.warn('Change password: wrong current password', { userId: session.user.id })
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 })
    }

    const newHash = await bcrypt.hash(newPassword, 10)

    const { error: updateError } = await supabase
      .from(tableName)
      .update({ [passwordColumn]: newHash, reset_token: null, reset_token_expiry: null })
      .eq('id', session.user.id)

    if (updateError) {
      logger.error('Change password: update failed', updateError, { userId: session.user.id })
      return NextResponse.json({ error: 'Could not update your password. Please try again.' }, { status: 500 })
    }

    logger.info('Password changed', { userId: session.user.id })
    return NextResponse.json({ success: true, message: 'Your password has been changed' })
  } catch (error) {
    logger.error('Change password error', error instanceof Error ? error : new Error('Unknown error'))
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}

// Strict limit: this endpoint checks a password, so it must not allow guessing.
export const POST = withRateLimit(handleChangePassword, RateLimits.STRICT)
