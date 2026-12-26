'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { BellRing, CalendarDays, ChevronRight, Download, Loader2, Pencil, Plus, RefreshCw, Trash2, Users, Video } from 'lucide-react'

import { useAdminAuth } from '@/hooks/useAdminAuth'
import { AdminPageWrapper } from '@/components/admin/admin-page-wrapper'
import {
  DataTablePanel,
  RowIconButton,
  ToolbarButton,
  adminButtonClass,
  dataTableClass,
} from '@/components/admin/data-table'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { fromIstInputValue, istDate, istDay, istTime, toIstInputValue } from '@/lib/ist'
import { cn } from '@/lib/utils'

interface Webinar {
  id: string
  title: string
  starts_at: string
  duration_minutes: number
  max_participants: number | null
  meeting_link: string | null
  link_enabled: boolean
  reminder_enabled: boolean
  reminder_minutes_before: number
  links_sent_at: string | null
  registration_count: number
}

type FormState = {
  title: string
  startsAt: string
  durationMinutes: string
  maxParticipants: string
  meetingLink: string
  reminderEnabled: boolean
  reminderMinutesBefore: string
}

const EMPTY_FORM: FormState = {
  title: 'Power CA Demo Webinar',
  startsAt: '',
  durationMinutes: '90',
  maxParticipants: '',
  meetingLink: '',
  reminderEnabled: true,
  reminderMinutesBefore: '15',
}

const REMINDER_OPTIONS = [
  { value: '15', label: '15 minutes before' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
  { value: '120', label: '2 hours before' },
  { value: '1440', label: '1 day before' },
]

function reminderLabel(minutes: number): string {
  return REMINDER_OPTIONS.find((o) => Number(o.value) === minutes)?.label ?? `${minutes} minutes before`
}

function statusOf(w: Webinar, now: number): { label: string; className: string } {
  const start = Date.parse(w.starts_at)
  const end = start + w.duration_minutes * 60_000
  if (now >= end) return { label: 'Completed', className: 'bg-gray-100 text-gray-600' }
  if (now >= start) return { label: 'Live now', className: 'bg-red-50 text-red-600' }
  return { label: 'Upcoming', className: 'bg-blue-50 text-[#155dfc]' }
}

/**
 * Webinar Registrations: every webinar with its date, participant count and a
 * per-webinar meeting-link switch. Clicking a webinar opens its participants.
 */
export default function WebinarListPage() {
  const router = useRouter()
  const { isAuthenticated, isLoading: authLoading, adminUser } = useAdminAuth()
  const [webinars, setWebinars] = useState<Webinar[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  // Site-wide on/off switch (header button and /live-webinar page).
  const [siteEnabled, setSiteEnabled] = useState<boolean | null>(null)
  const [savingSite, setSavingSite] = useState(false)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Webinar | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Webinar | null>(null)

  const fetchWebinars = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/webinars', { credentials: 'include' })
      const data = await res.json()
      if (data.error) setError(data.error)
      setWebinars(data.webinars || [])
      setNow(Date.now())
    } catch {
      setError('Could not load webinars')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated) return
    fetchWebinars()
    fetch('/api/admin/webinar-settings', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.statusText))))
      .then((data: { enabled: boolean }) => setSiteEnabled(data.enabled))
      .catch(() => toast.error('Could not load the live webinar on/off setting'))
  }, [isAuthenticated, fetchWebinars])

  const toggleSite = async (next: boolean) => {
    setSavingSite(true)
    try {
      const res = await fetch('/api/admin/webinar-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ enabled: next }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Could not save the setting')
      setSiteEnabled(next)
      toast.success(
        next
          ? 'Live webinar is ON. The website shows it within about 30 seconds.'
          : 'Live webinar is OFF. The website hides it within about 30 seconds.'
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the setting')
    } finally {
      setSavingSite(false)
    }
  }

  const toggleLink = async (w: Webinar, next: boolean) => {
    setTogglingId(w.id)
    try {
      const res = await fetch(`/api/admin/webinars/${w.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ linkEnabled: next }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Could not save the setting')
      setWebinars((list) => list.map((x) => (x.id === w.id ? { ...x, link_enabled: next } : x)))
      toast.success(next ? 'Meeting link enabled for registrants' : 'Meeting link disabled for registrants')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the setting')
    } finally {
      setTogglingId(null)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setFormOpen(true)
  }

  const openEdit = (w: Webinar) => {
    setEditing(w)
    setForm({
      title: w.title,
      startsAt: toIstInputValue(w.starts_at),
      durationMinutes: String(w.duration_minutes),
      maxParticipants: w.max_participants ? String(w.max_participants) : '',
      meetingLink: w.meeting_link || '',
      reminderEnabled: w.reminder_enabled,
      reminderMinutesBefore: String(w.reminder_minutes_before),
    })
    setFormError(null)
    setFormOpen(true)
  }

  const saveForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return setFormError('Please enter the webinar name')
    if (!form.startsAt) return setFormError('Please choose the date and time')

    setSaving(true)
    setFormError(null)
    try {
      const res = await fetch(editing ? `/api/admin/webinars/${editing.id}` : '/api/admin/webinars', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: form.title.trim(),
          startsAt: fromIstInputValue(form.startsAt),
          durationMinutes: Number(form.durationMinutes),
          maxParticipants: form.maxParticipants.trim() === '' ? null : Number(form.maxParticipants),
          meetingLink: form.meetingLink.trim(),
          reminderEnabled: form.reminderEnabled,
          reminderMinutesBefore: Number(form.reminderMinutesBefore),
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Could not save the webinar')
      toast.success(editing ? 'Webinar updated' : 'Webinar created')
      setFormOpen(false)
      fetchWebinars()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the webinar')
    } finally {
      setSaving(false)
    }
  }

  // Every registration from every webinar, one row each, with the webinar it belongs to.
  const [exporting, setExporting] = useState(false)
  const exportCsv = async (only?: Webinar) => {
    setExporting(true)
    try {
      const res = await fetch(
        only
          ? `/api/admin/webinar-registrations?webinarId=${encodeURIComponent(only.id)}`
          : '/api/admin/webinar-registrations',
        { credentials: 'include' }
      )
      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || 'Could not load registrations')
      const byId = new Map(webinars.map((w) => [w.id, w]))
      const q = (v: string) => `"${v.replace(/"/g, '""')}"`
      const rows = (data.registrations as Array<Record<string, string | null>>).map((r) => {
        const w = r.webinar_id ? byId.get(r.webinar_id) : undefined
        return [
          w?.title ?? '',
          w ? istDate(w.starts_at) : '',
          w ? `${istTime(w.starts_at)} IST` : '',
          r.name ?? '',
          r.email ?? '',
          r.phone ?? '',
          r.firm_name ?? '',
          r.city ?? '',
          r.created_at ? `${istDate(r.created_at)} ${istTime(r.created_at)}` : '',
        ]
          .map(q)
          .join(',')
      })
      const header = ['Webinar', 'Webinar Date', 'Webinar Time', 'Name', 'Email', 'Phone', 'Firm Name', 'City', 'Registered On']
      const blob = new Blob(['\uFEFF' + [header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const slug = only ? only.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') : 'all_webinar'
      a.download = only
        ? `${slug}_${istDay(only.starts_at)}_participants.csv`
        : `${slug}_registrations_${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success(`Exported ${rows.length} registration(s)`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not export')
    } finally {
      setExporting(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      const res = await fetch(`/api/admin/webinars/${deleting.id}`, { method: 'DELETE', credentials: 'include' })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Could not delete the webinar')
      toast.success('Webinar deleted')
      setWebinars((list) => list.filter((x) => x.id !== deleting.id))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the webinar')
    } finally {
      setDeleting(null)
    }
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )
  }
  if (!isAuthenticated || !adminUser) return null

  const reminderStatus = (w: Webinar) =>
    !w.reminder_enabled
      ? 'Reminder off'
      : w.links_sent_at
        ? 'Reminder sent'
        : `Reminder ${reminderLabel(w.reminder_minutes_before)}`

  const participantsHref = (w: Webinar) => `/admin/webinar-registrations/${w.id}`

  const capacity = (w: Webinar) => (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Users className="h-4 w-4 text-gray-400" />
      <span className="font-medium text-[#001525]">{w.registration_count}</span>
      <span className="text-gray-500">
        {w.max_participants ? `/ ${w.max_participants}` : 'registered · no limit'}
      </span>
      {w.max_participants && w.registration_count >= w.max_participants && (
        <span className="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">Full</span>
      )}
    </span>
  )

  const linkSwitch = (w: Webinar) => (
    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
      <Switch
        checked={w.link_enabled}
        onCheckedChange={(next) => toggleLink(w, next)}
        disabled={togglingId === w.id || !w.meeting_link}
        aria-label={`Meeting link for ${w.title}`}
        className="data-[state=checked]:bg-emerald-600 data-[state=unchecked]:bg-gray-300"
      />
      <span className={cn('text-xs', w.link_enabled && w.meeting_link ? 'text-emerald-700' : 'text-gray-500')}>
        {!w.meeting_link ? 'No link added' : w.link_enabled ? 'Enabled' : 'Disabled'}
      </span>
    </div>
  )

  return (
    <AdminPageWrapper
      title="Webinar Registrations"
      description="Your live webinars. Click a webinar to see who registered."
      actions={
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl border px-4 py-2.5',
            siteEnabled ? 'border-emerald-200 bg-emerald-50' : 'border-gray-200 bg-gray-50'
          )}
        >
          <div className="text-right">
            <p className="text-sm font-semibold text-[#001525]">
              Live Webinar:{' '}
              <span className={siteEnabled ? 'text-emerald-700' : 'text-gray-500'}>
                {siteEnabled === null ? '…' : siteEnabled ? 'ON' : 'OFF'}
              </span>
            </p>
            <p className="text-xs text-gray-500">
              {siteEnabled === false
                ? 'Hidden from the website, registrations closed'
                : 'Shown on the website, open for registration'}
            </p>
          </div>
          {savingSite && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
          <Switch
            checked={siteEnabled === true}
            onCheckedChange={toggleSite}
            disabled={siteEnabled === null || savingSite}
            aria-label="Show the live webinar on the website"
            className="data-[state=checked]:bg-emerald-600 data-[state=unchecked]:bg-gray-300"
          />
        </div>
      }
    >
      <DataTablePanel>
        <div className="mb-5 flex flex-wrap items-center justify-end gap-2">
          <ToolbarButton onClick={fetchWebinars} disabled={loading}>
            <RefreshCw className={loading ? 'animate-spin' : ''} />
            Refresh
          </ToolbarButton>
          <ToolbarButton onClick={() => exportCsv()} disabled={exporting || loading || webinars.length === 0}>
            {exporting ? <Loader2 className="animate-spin" /> : <Download />}
            Export All
          </ToolbarButton>
          <ToolbarButton variant="primary" onClick={openCreate}>
            <Plus />
            Add Webinar
          </ToolbarButton>
        </div>

        {error && <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</div>}

        {loading ? (
          <div className="py-8 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary-600" />
            <p className="mt-2 text-gray-600">Loading webinars...</p>
          </div>
        ) : webinars.length === 0 ? (
          <div className="py-16 text-center">
            <Video className="mx-auto mb-4 h-16 w-16 text-gray-300" />
            <h3 className="mb-2 text-lg font-semibold text-gray-700">No Webinars Yet</h3>
            <p className="text-gray-500">Click Add Webinar to schedule your first live webinar.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <Table className={dataTableClass}>
                <TableHeader>
                  <TableRow>
                    <TableHead>Webinar</TableHead>
                    <TableHead>Date &amp; Time</TableHead>
                    <TableHead>Participants</TableHead>
                    <TableHead>Meeting Link</TableHead>
                    <TableHead className="w-[120px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {webinars.map((w) => {
                    const status = statusOf(w, now)
                    return (
                      <TableRow
                        key={w.id}
                        className="cursor-pointer"
                        onClick={() => router.push(participantsHref(w))}
                      >
                        <TableCell>
                          <Link
                            href={participantsHref(w)}
                            onClick={(e) => e.stopPropagation()}
                            className="font-medium text-[#001525] hover:text-[#155dfc]"
                          >
                            {w.title}
                          </Link>
                          <span className={cn('ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium', status.className)}>
                            {status.label}
                          </span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {istDate(w.starts_at)}
                          <span className="block text-xs text-gray-500">
                            {istTime(w.starts_at)} IST · {w.duration_minutes} min
                          </span>
                          <span className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                            <BellRing className="h-3 w-3" />
                            {reminderStatus(w)}
                          </span>
                        </TableCell>
                        <TableCell>{capacity(w)}</TableCell>
                        <TableCell>{linkSwitch(w)}</TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                            <RowIconButton
                              label={`Export ${w.title} participants`}
                              onClick={() => exportCsv(w)}
                              disabled={exporting || w.registration_count === 0}
                            >
                              <Download />
                            </RowIconButton>
                            <RowIconButton label={`Edit ${w.title}`} onClick={() => openEdit(w)}>
                              <Pencil />
                            </RowIconButton>
                            <RowIconButton label={`Delete ${w.title}`} onClick={() => setDeleting(w)}>
                              <Trash2 />
                            </RowIconButton>
                            <ChevronRight className="h-4 w-4 text-gray-400" />
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
              {webinars.map((w) => {
                const status = statusOf(w, now)
                return (
                  <Card
                    key={w.id}
                    className="cursor-pointer border border-gray-200 shadow-sm"
                    onClick={() => router.push(participantsHref(w))}
                  >
                    <CardContent className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-gray-900">{w.title}</p>
                        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium', status.className)}>
                          {status.label}
                        </span>
                      </div>
                      <p className="flex items-center gap-2 text-xs text-gray-600">
                        <CalendarDays className="h-3.5 w-3.5 text-gray-400" />
                        {istDate(w.starts_at)}, {istTime(w.starts_at)} IST
                      </p>
                      <p className="flex items-center gap-2 text-xs text-gray-600">
                        <BellRing className="h-3.5 w-3.5 text-gray-400" />
                        {reminderStatus(w)}
                      </p>
                      <div className="text-xs">{capacity(w)}</div>
                      <div className="flex items-center justify-between pt-1">
                        {linkSwitch(w)}
                        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                          <RowIconButton label={`Edit ${w.title}`} onClick={() => openEdit(w)}>
                            <Pencil />
                          </RowIconButton>
                          <RowIconButton label={`Delete ${w.title}`} onClick={() => setDeleting(w)}>
                            <Trash2 />
                          </RowIconButton>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </>
        )}
      </DataTablePanel>

      {/* Add / edit webinar */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="bg-white sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Webinar' : 'Add Webinar'}</DialogTitle>
            <DialogDescription>
              Visitors on the Live Webinar page register for the next webinar that hasn&apos;t finished yet.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveForm} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="webinar-title">Webinar Name</Label>
              <Input
                id="webinar-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                maxLength={200}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="webinar-start">Date &amp; Time (IST)</Label>
                <Input
                  id="webinar-start"
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="webinar-duration">Duration (minutes)</Label>
                <Input
                  id="webinar-duration"
                  type="number"
                  min={5}
                  max={600}
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="webinar-max">Max Participants</Label>
              <Input
                id="webinar-max"
                type="number"
                min={1}
                placeholder="Leave empty for no limit"
                value={form.maxParticipants}
                onChange={(e) => setForm({ ...form, maxParticipants: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="webinar-link">Meeting Link</Label>
              <Input
                id="webinar-link"
                type="url"
                placeholder="https://meet.google.com/..."
                value={form.meetingLink}
                onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
              />
            </div>
            <div className="rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label htmlFor="webinar-reminder">Reminder Email</Label>
                  <p className="mt-0.5 text-xs text-gray-500">Emails the meeting link to everyone registered.</p>
                </div>
                <Switch
                  id="webinar-reminder"
                  checked={form.reminderEnabled}
                  onCheckedChange={(next) => setForm({ ...form, reminderEnabled: next })}
                  className="data-[state=checked]:bg-emerald-600 data-[state=unchecked]:bg-gray-300"
                />
              </div>
              {form.reminderEnabled && (
                <div className="mt-3 space-y-1.5">
                  <Label htmlFor="webinar-reminder-time">Send Reminder</Label>
                  <select
                    id="webinar-reminder-time"
                    value={form.reminderMinutesBefore}
                    onChange={(e) => setForm({ ...form, reminderMinutesBefore: e.target.value })}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {REMINDER_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{formError}</p>}
            <DialogFooter>
              <button type="button" className={adminButtonClass('outline')} onClick={() => setFormOpen(false)}>
                Cancel
              </button>
              <button type="submit" className={adminButtonClass('primary')} disabled={saving}>
                {saving && <Loader2 className="animate-spin" />}
                {editing ? 'Save Changes' : 'Create Webinar'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Webinar</AlertDialogTitle>
            <AlertDialogDescription>
              Delete &quot;{deleting?.title}&quot; and its {deleting?.registration_count ?? 0} registration(s)? This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={adminButtonClass('outline')}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className={adminButtonClass('danger')}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPageWrapper>
  )
}
