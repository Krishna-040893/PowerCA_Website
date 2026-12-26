import { resend } from './email'
import { logger } from './logger'
import { escapeHtml } from './sanitizer'
import {
  getWebinarDetails,
  getWebinarInviteWhen,
  getWebinarPageUrl,
  reminderLeadLabel,
  visibleMeetingLink,
  webinarTimes,
  type WebinarDetails,
  type WebinarRow,
} from './webinar'

/**
 * Emails for a live webinar:
 *  - a confirmation right after registering, with the meeting info and link
 *  - a reminder with the link at join time (by the webinar cron, or straight away for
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
  return url.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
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

function whenBlock(webinar: WebinarRow, details: WebinarDetails): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;background:#f3f6ff;border-radius:12px;width:100%">
    <tr><td style="padding:16px 20px;font-size:15px;line-height:24px">
      <strong>${escapeHtml(webinar.title)}</strong><br/>
      <strong>Date:</strong> ${escapeHtml(details.dateLabel)}<br/>
      <strong>Time:</strong> ${escapeHtml(details.timeLabel)}<br/>
      <strong>Where:</strong> Online
    </td></tr>
  </table>`
}

/** The calendar-invite style block: title, when, time zone and meeting link. */
function meetingInfoBlock(webinar: WebinarRow, link: string): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;background:#f3f6ff;border-radius:12px;width:100%">
    <tr><td style="padding:18px 20px;font-size:15px;line-height:24px;color:#001525">
      <p style="margin:0 0 4px;font-size:17px;font-weight:bold">${escapeHtml(webinar.title)}</p>
      <p style="margin:0">${escapeHtml(getWebinarInviteWhen(webinar))}</p>
      <p style="margin:0 0 14px;color:#6b7280;font-size:13px">Time zone: India Standard Time - Kolkata</p>
      <p style="margin:0;font-weight:bold">Joining info</p>
      <p style="margin:0">Video call link: <a href="${attr(link)}" style="color:#155dfc;word-break:break-all">${escapeHtml(link)}</a></p>
    </td></tr>
  </table>`
}

function reminderSentence(webinar: WebinarRow): string {
  if (!webinar.reminder_enabled) return ''
  const when = timeFormat.format(webinarTimes(webinar).reminderMs)
  return ` We will also send you a reminder with the joining link at <strong>${escapeHtml(when)} IST</strong>, ${escapeHtml(reminderLeadLabel(webinar.reminder_minutes_before))} before the session starts.`
}

const timeFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
})

function confirmationEmail(recipient: Recipient, webinar: WebinarRow, details: WebinarDetails, link: string | null) {
  const pageUrl = getWebinarPageUrl()
  const pageLink = `<a href="${attr(pageUrl)}" style="color:#155dfc">${escapeHtml(pageUrl.replace(/^https?:\/\//, ''))}</a>`
  return {
    subject: `You're registered: ${webinar.title} on ${details.dateLabel}`,
    html: layout(`
      <h1 style="margin:0 0 12px;font-size:22px">Thank you for registering, ${escapeHtml(firstName(recipient.name))}!</h1>
      <p style="margin:0;font-size:15px;line-height:24px;color:#374151">Your seat for the Power CA live webinar is confirmed.</p>
      ${
        link
          ? `${meetingInfoBlock(webinar, link)}
      <p style="margin:0;font-size:15px;line-height:24px;color:#374151">
        Please keep this email handy.${reminderSentence(webinar)}
      </p>`
          : `${whenBlock(webinar, details)}
      <p style="margin:0;font-size:15px;line-height:24px;color:#374151">
        We will share the joining link with you before the session starts. It will also be available on ${pageLink}.
      </p>`
      }
    `),
  }
}

function linkEmail(recipient: Recipient, webinar: WebinarRow, details: WebinarDetails, link: string) {
  return {
    subject: `Join now: ${webinar.title} starts at ${details.timeLabel}`,
    html: layout(`
      <h1 style="margin:0 0 12px;font-size:22px">Hi ${escapeHtml(firstName(recipient.name))}, the webinar starts soon!</h1>
      <p style="margin:0;font-size:15px;line-height:24px;color:#374151">${escapeHtml(webinar.title)} is about to begin. Click below to join.</p>
      ${meetingInfoBlock(webinar, link)}
      <p style="margin:0 0 20px"><a href="${attr(link)}" style="display:inline-block;background:#155dfc;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 28px;border-radius:999px">Join Webinar</a></p>
      <p style="margin:0;font-size:13px;line-height:20px;color:#6b7280">Or open this link: <a href="${attr(link)}" style="color:#155dfc;word-break:break-all">${escapeHtml(link)}</a></p>
    `),
  }
}

/**
 * Sent right after someone registers. If joining is already open (they registered
 * in the 15 minutes before the start, or during it), they get the link email instead.
 */
export async function sendWebinarRegistrationEmail(recipient: Recipient, webinar: WebinarRow): Promise<void> {
  const details = getWebinarDetails(webinar)
  const link = visibleMeetingLink(webinar)
  // Registering after the reminder went out (or would have): send the link straight away.
  const { joinOpensMs, reminderMs } = webinarTimes(webinar)
  const isOpen = Date.now() >= (webinar.reminder_enabled ? Math.min(reminderMs, joinOpensMs) : joinOpensMs)
  const email =
    isOpen && link
      ? linkEmail(recipient, webinar, details, link)
      : confirmationEmail(recipient, webinar, details, link)
  try {
    const result = await resend.emails.send({ from: FROM(), to: recipient.email, ...email })
    if (result.error) logger.error('Failed to send webinar registration email', result.error)
  } catch (error) {
    logger.error('Failed to send webinar registration email', error)
  }
}

/** Emails a webinar's joining link to everyone given; returns how many were accepted by Resend. */
export async function sendWebinarLinkEmails(
  webinar: WebinarRow,
  recipients: Recipient[]
): Promise<{ sent: number; failed: number }> {
  const link = visibleMeetingLink(webinar)
  if (!link || recipients.length === 0) return { sent: 0, failed: recipients.length }

  const details = getWebinarDetails(webinar)
  let sent = 0
  let failed = 0
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const chunk = recipients.slice(i, i + BATCH_SIZE)
    try {
      const result = await resend.batch.send(
        chunk.map((r) => ({ from: FROM(), to: r.email, ...linkEmail(r, webinar, details, link) }))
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
