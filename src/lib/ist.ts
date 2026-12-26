/** Date helpers for India Standard Time, whatever time zone the admin's computer is in. */

const IST_OFFSET_MS = (5 * 60 + 30) * 60_000

const dateFmt = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
})
const longDateFmt = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
})
const timeFmt = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
})

/** e.g. "Sat, 26 Dec 2026" */
export function istDate(iso: string): string {
  return dateFmt.format(new Date(iso))
}

/** e.g. "Saturday, 26 December 2026" */
export function istLongDate(iso: string): string {
  return longDateFmt.format(new Date(iso))
}

/** e.g. "11:00 AM" */
export function istTime(iso: string): string {
  return timeFmt.format(new Date(iso))
}

/** e.g. "2026-12-26" */
export function istDay(iso: string): string {
  return new Date(Date.parse(iso) + IST_OFFSET_MS).toISOString().slice(0, 10)
}

/** ISO time → value for <input type="datetime-local">, in IST: "2026-12-26T11:00". */
export function toIstInputValue(iso: string): string {
  return new Date(Date.parse(iso) + IST_OFFSET_MS).toISOString().slice(0, 16)
}

/** <input type="datetime-local"> value read as IST → ISO time. */
export function fromIstInputValue(value: string): string {
  return new Date(`${value}:00+05:30`).toISOString()
}
