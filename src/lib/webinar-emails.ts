import { resend } from './email'
import { logger } from './logger'
import { escapeHtml } from './sanitizer'
import {
  getWebinarDetails,
  getWebinarInviteWhen,
  getWebinarMeetingLink,
  getWebinarPageUrl,
  getWebinarSchedule,
  type WebinarDetails,
} from './webinar'

/**
 * Emails for the Saturday live webinar:
 *  - a confirmation right after registering, with the meeting info and Meet link
 *  - a reminder with the Meet link at join time (by the Saturday cron, or straight away for
 *    anyone who registers while joining is already open)
 */

interface Recipient {
  name: string
  email: string
}

const FROM = () => process.env.EMAIL_FROM || 'Power CA <contact@powerca.in>'
// Resend accepts at most 100 emails per batch call.
const BATCH_SIZE = 100

/** Escape a URL for an href attribute without mangling its slashes. */
function attr(url: string): string {
  return url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || 'there'
}

function layout(inner: string): string {
  return `<!DOCTYPE html>
<html><body style="margin:0;padding:24px;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#001525">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;padding:32px">
      <tr><td>
        <p style="margin:0 0 20px;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#dc2626">&#9679; Power CA Live Webinar</p>
        ${inner}
        <p style="margin:28px 0 0;font-size:13px;line-height:20px;color:#6b7280">See you there,<br/>Team Power CA</p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`
}

function whenBlock(details: WebinarDetails): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;background:#f3f6ff;border-radius:12px;width:100%">
    <tr><td style="padding:16px 20px;font-size:15px;line-height:24px">
      <strong>Date:</strong> ${escapeHtml(details.dateLabel)}<br/>
      <strong>Time:</strong> ${escapeHtml(details.timeLabel)}<br/>
      <strong>Where:</strong> Online, on Google Meet
    </td></tr>
  </table>`
}

/** The calendar-invite style block: title, when, time zone and Google Meet link. */
function meetingInfoBlock(link: string): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;background:#f3f6ff;border-radius:12px;width:100%">
    <tr><td style="padding:18px 20px;font-size:15px;line-height:24px;color:#001525">
      <p style="margin:0 0 4px;font-size:17px;font-weight:bold">Power CA Demo Webinar</p>
      <p style="margin:0">${escapeHtml(getWebinarInviteWhen())}</p>
      <p style="margin:0 0 14px;color:#6b7280;font-size:13px">Time zone: India Standard Time - Kolkata</p>
      <p style="margin:0;font-weight:bold">Google Meet joining info</p>
      <p style="margin:0">Video call link: <a href="${attr(link)}" style="color:#155dfc;word-break:break-all">${escapeHtml(link)}</a></p>
    </td></tr>
  </table>`
}

function confirmationEmail(recipient: Recipient, details: WebinarDetails, link: string | null) {
  const pageUrl = getWebinarPageUrl()
  const pageLink = `<a href="${attr(pageUrl)}" style="color:#155dfc">${escapeHtml(pageUrl.replace(/^https?:\/\//, ''))}</a>`
  return {
    subject: `You're registered: Power CA Demo Webinar on ${details.dateLabel}`,
    html: layout(`
      <h1 style="margin:0 0 12px;font-size:22px">Thank you for registering, ${escapeHtml(firstName(recipient.name))}!</h1>
      <p style="margin:0;font-size:15px;line-height:24px;color:#374151">Your seat for the Power CA live webinar is confirmed.</p>
      ${
        link
          ? `${meetingInfoBlock(link)}
      <p style="margin:0;font-size:15px;line-height:24px;color:#374151">
        Please keep this email handy. We will also send you a reminder with the joining link at
        <strong>${escapeHtml(details.joinOpensLabel)}</strong> on Saturday, 15 minutes before the session starts.
      </p>`
          : `${whenBlock(details)}
      <p style="margin:0;font-size:15px;line-height:24px;color:#374151">
        We will email the Google Meet joining link to this address at <strong>${escapeHtml(details.joinOpensLabel)}</strong>
        on Saturday, 15 minutes before the session starts. It will also be available then on ${pageLink}.
      </p>`
      }
    `),
  }
}

function linkEmail(recipient: Recipient, details: WebinarDetails, link: string) {
  return {
    subject: `Join now: Power CA Live Webinar starts at ${details.timeLabel}`,
    html: layout(`
      <h1 style="margin:0 0 12px;font-size:22px">Hi ${escapeHtml(firstName(recipient.name))}, the webinar starts soon!</h1>
      <p style="margin:0;font-size:15px;line-height:24px;color:#374151">The Power CA live webinar is about to begin. Click below to join on Google Meet.</p>
      ${meetingInfoBlock(link)}
      <p style="margin:0 0 20px"><a href="${attr(link)}" style="display:inline-block;background:#155dfc;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 28px;border-radius:999px">Join Webinar</a></p>
      <p style="margin:0;font-size:13px;line-height:20px;color:#6b7280">Or open this link: <a href="${attr(link)}" style="color:#155dfc;word-break:break-all">${escapeHtml(link)}</a></p>
    `),
  }
}

/**
 * Sent right after someone registers. If joining is already open (they registered
 * on Saturday after 10:45), they get the link email instead.
 */
export async function sendWebinarRegistrationEmail(recipient: Recipient): Promise<void> {
  const details = getWebinarDetails()
  const link = getWebinarMeetingLink()
  const { isOpen } = getWebinarSchedule()
  const email = isOpen && link ? linkEmail(recipient, details, link) : confirmationEmail(recipient, details, link)
  try {
    const result = await resend.emails.send({ from: FROM(), to: recipient.email, ...email })
    if (result.error) logger.error('Failed to send webinar registration email', result.error)
  } catch (error) {
    logger.error('Failed to send webinar registration email', error)
  }
}

/** Emails the joining link to everyone given; returns how many were accepted by Resend. */
export async function sendWebinarLinkEmails(recipients: Recipient[]): Promise<{ sent: number; failed: number }> {
  const link = getWebinarMeetingLink()
  if (!link || recipients.length === 0) return { sent: 0, failed: recipients.length }

  const details = getWebinarDetails()
  let sent = 0
  let failed = 0
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const chunk = recipients.slice(i, i + BATCH_SIZE)
    try {
      const result = await resend.batch.send(
        chunk.map((r) => ({ from: FROM(), to: r.email, ...linkEmail(r, details, link) }))
      )
      if (result.error) {
        logger.error('Failed to send webinar link batch', result.error)
        failed += chunk.length
      } else {
        sent += chunk.length
      }
    } catch (error) {
      logger.error('Failed to send webinar link batch', error)
      failed += chunk.length
    }
  }
  return { sent, failed }
}
