'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { AdminPageWrapper } from '@/components/admin/admin-page-wrapper'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Loader2, RefreshCw, Download, Video, Trash2, Mail, Phone, Building2, MapPin } from 'lucide-react'
import { format } from 'date-fns'
import { AdminPagination } from '@/components/admin/admin-pagination'
import {
  DataTablePanel,
  DataTableToolbar,
  ToolbarButton,
  adminButtonClass,
  dataTableCheckboxClass,
  dataTableClass,
} from '@/components/admin/data-table'
import { toast } from 'sonner'
import { Checkbox } from '@/components/ui/checkbox'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, CalendarDays, Clock, Users } from 'lucide-react'
import { istDay, istLongDate, istTime } from '@/lib/ist'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

interface WebinarRegistration {
  id: string
  name: string
  email: string
  phone: string
  firm_name: string
  city: string
  created_at: string
}

/** Quote a CSV field, doubling any quotes inside it. */
function csvField(value: string): string {
  return `"${value.replace(/"/g, '""')}"`
}

interface WebinarInfo {
  id: string
  title: string
  starts_at: string
  duration_minutes: number
  max_participants: number | null
}

/** Participants of one webinar, opened by clicking it on the Webinar Registrations list. */
export default function WebinarParticipantsPage() {
  const { id: webinarId } = useParams<{ id: string }>()
  const { isAuthenticated, isLoading: authLoading, adminUser } = useAdminAuth()
  const [webinar, setWebinar] = useState<WebinarInfo | null>(null)
  const [registrations, setRegistrations] = useState<WebinarRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!isAuthenticated || !webinarId) return
    fetch(`/api/admin/webinars/${webinarId}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.webinar) setWebinar(data.webinar)
        else setError(data.error || 'Webinar not found')
      })
      .catch(() => setError('Could not load the webinar'))
  }, [isAuthenticated, webinarId])

  const fetchRegistrations = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const response = await fetch(
        `/api/admin/webinar-registrations?webinarId=${encodeURIComponent(webinarId)}`,
        { credentials: 'include' }
      )
      if (!response.ok) {
        throw new Error(`Failed to fetch registrations: ${response.statusText}`)
      }
      const data = await response.json()
      if (data.error) setError(data.error)
      setRegistrations(data.registrations || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, webinarId])

  useEffect(() => {
    if (isAuthenticated) {
      fetchRegistrations()
    }
  }, [isAuthenticated, fetchRegistrations])

  // Go back to the first page whenever the search changes.
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm])

  const term = searchTerm.trim().toLowerCase()
  const filteredRegistrations = term
    ? registrations.filter((r) =>
        [r.name, r.email, r.phone, r.firm_name, r.city].some((v) => v?.toLowerCase().includes(term))
      )
    : registrations

  const currentPageItems = filteredRegistrations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const allCurrentPageSelected =
    currentPageItems.length > 0 && currentPageItems.every((item) => selectedIds.has(item.id))

  const handleSelectAll = (checked: boolean | 'indeterminate') => {
    setSelectedIds(checked === true ? new Set(currentPageItems.map((r) => r.id)) : new Set())
  }

  const handleSelectOne = (id: string, checked: boolean | 'indeterminate') => {
    const next = new Set(selectedIds)
    if (checked === true) next.add(id)
    else next.delete(id)
    setSelectedIds(next)
  }

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return

    setIsDeleting(true)
    try {
      const response = await fetch('/api/admin/webinar-registrations', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete registrations')
      }
      toast.success(`Deleted ${selectedIds.size} registration(s)`)
      setSelectedIds(new Set())
      fetchRegistrations()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete registrations')
    } finally {
      setIsDeleting(false)
    }
  }

  const exportToCSV = () => {
    const headers = ['Name', 'Email', 'Phone', 'Firm Name', 'City', 'Registered At']
    const csvContent = [
      headers.join(','),
      ...filteredRegistrations.map((r) =>
        [
          r.name,
          r.email,
          r.phone,
          r.firm_name,
          r.city,
          format(new Date(r.created_at), 'yyyy-MM-dd HH:mm:ss'),
        ]
          .map(csvField)
          .join(',')
      ),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const slug = (webinar?.title || 'webinar').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    const day = webinar ? istDay(webinar.starts_at) : ''
    link.download = `${slug}_${day || format(new Date(), 'yyyy-MM-dd')}_participants.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (!isAuthenticated || !adminUser) {
    return null
  }

  return (
    <AdminPageWrapper
      title={webinar?.title || 'Webinar Participants'}
      description={
        webinar
          ? 'People who registered for this webinar'
          : 'Loading webinar…'
      }
      actions={
        <Link href="/admin/webinar-registrations" className={adminButtonClass('outline')}>
          <ArrowLeft />
          All Webinars
        </Link>
      }
    >
      {webinar && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-xl border border-gray-200 bg-white px-5 py-3.5 text-sm text-[#001525] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#155dfc]" />
            {istLongDate(webinar.starts_at)}
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#155dfc]" />
            {istTime(webinar.starts_at)} IST · {webinar.duration_minutes} min
          </span>
          <span className="inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-[#155dfc]" />
            {registrations.length}
            {webinar.max_participants ? ` / ${webinar.max_participants}` : ''} registered
          </span>
        </div>
      )}
      <DataTablePanel>
        <DataTableToolbar
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search by name, email, phone, firm or city..."
          className="mb-5"
          actions={
            <>
              {selectedIds.size > 0 && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <ToolbarButton variant="danger" disabled={isDeleting}>
                      {isDeleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
                      Delete ({selectedIds.size})
                    </ToolbarButton>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-white">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Registrations</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete {selectedIds.size} registration(s)? They will see the
                        registration form again next time. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className={adminButtonClass('outline')}>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDeleteSelected} className={adminButtonClass('danger')}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              <ToolbarButton onClick={fetchRegistrations} disabled={loading}>
                <RefreshCw className={loading ? 'animate-spin' : ''} />
                Refresh
              </ToolbarButton>
              <ToolbarButton onClick={exportToCSV} disabled={loading || filteredRegistrations.length === 0}>
                <Download />
                Export CSV
              </ToolbarButton>
            </>
          }
        />

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">{error}</div>
        )}

        {loading ? (
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary-600" />
            <p className="mt-2 text-gray-600">Loading registrations...</p>
          </div>
        ) : registrations.length === 0 ? (
          <div className="text-center py-16">
            <Video className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No Registrations Yet</h3>
            <p className="text-gray-500">Registrations from the Live Webinar page will appear here.</p>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="text-center py-16">
            <Video className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No Registrations Found</h3>
            <p className="text-gray-500">No registrations match your search</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <Table className={dataTableClass}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">
                      <Checkbox
                        checked={allCurrentPageSelected}
                        onCheckedChange={handleSelectAll}
                        aria-label="Select all"
                        className={dataTableCheckboxClass}
                      />
                    </TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Firm Name</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Registered On</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentPageItems.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(r.id)}
                          onCheckedChange={(checked) => handleSelectOne(r.id, checked)}
                          aria-label={`Select ${r.name}`}
                          className={dataTableCheckboxClass}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell>{r.email}</TableCell>
                      <TableCell className="whitespace-nowrap">{r.phone}</TableCell>
                      <TableCell>{r.firm_name}</TableCell>
                      <TableCell>{r.city}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {r.created_at ? format(new Date(r.created_at), 'dd/MM/yyyy HH:mm') : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                <Checkbox
                  checked={allCurrentPageSelected}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                  className={dataTableCheckboxClass}
                />
                <span className="text-sm text-gray-600">Select all on this page</span>
              </div>
              {currentPageItems.map((r) => (
                <Card
                  key={r.id}
                  className={`border shadow-sm ${selectedIds.has(r.id) ? 'border-blue-500 bg-blue-50/30' : 'border-gray-200'}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={selectedIds.has(r.id)}
                        onCheckedChange={(checked) => handleSelectOne(r.id, checked)}
                        aria-label={`Select ${r.name}`}
                        className={dataTableCheckboxClass}
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-sm text-gray-900">{r.name}</p>
                          <span className="shrink-0 text-xs text-gray-500">
                            {r.created_at ? format(new Date(r.created_at), 'dd/MM/yyyy') : '-'}
                          </span>
                        </div>
                        <p className="flex items-center gap-2 text-xs text-gray-600 break-all">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          {r.email}
                        </p>
                        <p className="flex items-center gap-2 text-xs text-gray-600">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          {r.phone}
                        </p>
                        <p className="flex items-center gap-2 text-xs text-gray-600">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          {r.firm_name}
                        </p>
                        <p className="flex items-center gap-2 text-xs text-gray-600">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          {r.city}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <AdminPagination
              currentPage={currentPage}
              totalItems={filteredRegistrations.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={(n) => {
                setItemsPerPage(n)
                setCurrentPage(1)
              }}
              itemName="registrations"
            />
          </>
        )}
      </DataTablePanel>
    </AdminPageWrapper>
  )
}
