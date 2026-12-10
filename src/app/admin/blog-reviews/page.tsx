'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { AdminPageWrapper } from '@/components/admin/admin-page-wrapper'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Loader2, RefreshCw, Trash2, Check, X, Star, MessageSquare } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { AdminPagination } from '@/components/admin/admin-pagination'
import {
  DataTablePanel,
  DataTableToolbar,
  DataTableFilters,
  FilterMenu,
  ToolbarButton,
  adminButtonClass,
  dataTableCheckboxClass,
  dataTableClass,
} from '@/components/admin/data-table'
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
import { cn } from '@/lib/utils'

type ReviewStatus = 'pending' | 'approved' | 'rejected'

interface BlogReview {
  id: string
  post_id: string
  name: string
  email: string
  rating: number
  comment: string
  status: ReviewStatus
  created_at: string
  blog_posts: { title: string; slug: string } | null
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

function Stars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn('h-3.5 w-3.5', n <= value ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200')}
        />
      ))}
    </div>
  )
}

function StatusBadge({ status }: { status: ReviewStatus }) {
  if (status === 'approved') return <Badge className="bg-green-500 hover:bg-green-600 text-white text-xs">Approved</Badge>
  if (status === 'rejected') return <Badge className="bg-red-500 hover:bg-red-600 text-white text-xs">Rejected</Badge>
  return <Badge className="bg-amber-500 hover:bg-amber-600 text-white text-xs">Pending</Badge>
}

export default function BlogReviewsPage() {
  const { isAuthenticated, isLoading: authLoading, adminUser } = useAdminAuth()
  const [reviews, setReviews] = useState<BlogReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)

  const fetchReviews = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/admin/blog-reviews', { credentials: 'include' })
      if (!response.ok) throw new Error(`Failed to fetch reviews: ${response.statusText}`)
      const data = await response.json()
      if (data.error) setError(data.error)
      setReviews(data.reviews || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (isAuthenticated) fetchReviews()
  }, [isAuthenticated, fetchReviews])

  const runAction = async (ids: string[], action: ReviewStatus | 'delete') => {
    if (ids.length === 0) return
    setBusy(true)
    try {
      const response = await fetch('/api/admin/blog-reviews', {
        method: action === 'delete' ? 'DELETE' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(action === 'delete' ? { ids } : { ids, status: action }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Action failed')

      const verb = action === 'delete' ? 'Deleted' : action === 'approved' ? 'Approved' : action === 'rejected' ? 'Rejected' : 'Updated'
      toast.success(`${verb} ${ids.length} review(s)`)
      setSelectedIds(new Set())
      fetchReviews()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  const term = searchTerm.toLowerCase()
  const filteredReviews = reviews.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false
    if (!term) return true
    return (
      r.name.toLowerCase().includes(term) ||
      r.email.toLowerCase().includes(term) ||
      r.comment.toLowerCase().includes(term) ||
      (r.blog_posts?.title ?? '').toLowerCase().includes(term)
    )
  })

  const currentPageItems = filteredReviews.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
  const allCurrentPageSelected = currentPageItems.length > 0 && currentPageItems.every((r) => selectedIds.has(r.id))
  const selected = Array.from(selectedIds)

  const handleSelectAll = (checked: boolean | 'indeterminate') => {
    setSelectedIds(checked === true ? new Set(currentPageItems.map((r) => r.id)) : new Set())
  }

  const handleSelectOne = (id: string, checked: boolean | 'indeterminate') => {
    const next = new Set(selectedIds)
    if (checked === true) next.add(id)
    else next.delete(id)
    setSelectedIds(next)
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (!isAuthenticated || !adminUser) return null

  const rowActions = (review: BlogReview) => (
    <div className="flex items-center gap-2">
      {review.status !== 'approved' && (
        <ToolbarButton className="h-8 px-3" disabled={busy} onClick={() => runAction([review.id], 'approved')}>
          <Check />
          Approve
        </ToolbarButton>
      )}
      {review.status !== 'rejected' && (
        <ToolbarButton className="h-8 px-3" disabled={busy} onClick={() => runAction([review.id], 'rejected')}>
          <X />
          Reject
        </ToolbarButton>
      )}
    </div>
  )

  return (
    <AdminPageWrapper title="Blog Reviews" description="Approve or reject reader reviews before they appear on blog posts">
      <DataTablePanel>
        <DataTableToolbar
          searchValue={searchTerm}
          onSearchChange={(v) => { setSearchTerm(v); setCurrentPage(1) }}
          searchPlaceholder="Search by name, email, review or post..."
          actions={
            <>
              {selectedIds.size > 0 && (
                <>
                  <ToolbarButton disabled={busy} onClick={() => runAction(selected, 'approved')}>
                    <Check />
                    Approve ({selectedIds.size})
                  </ToolbarButton>
                  <ToolbarButton disabled={busy} onClick={() => runAction(selected, 'rejected')}>
                    <X />
                    Reject ({selectedIds.size})
                  </ToolbarButton>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <ToolbarButton variant="danger" disabled={busy}>
                        {busy ? <Loader2 className="animate-spin" /> : <Trash2 />}
                        Delete ({selectedIds.size})
                      </ToolbarButton>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-white">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Reviews</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete {selectedIds.size} review(s)? This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className={adminButtonClass('outline')}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => runAction(selected, 'delete')} className={adminButtonClass('danger')}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
              <ToolbarButton onClick={fetchReviews} disabled={loading}>
                <RefreshCw className={loading ? 'animate-spin' : ''} />
                Refresh
              </ToolbarButton>
            </>
          }
        />

        <DataTableFilters>
          <FilterMenu
            label="Status"
            value={statusFilter}
            onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1); setSelectedIds(new Set()) }}
            options={STATUS_OPTIONS}
          />
        </DataTableFilters>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">{error}</div>
        )}

        {loading ? (
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary-600" />
            <p className="mt-2 text-gray-600">Loading reviews...</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="text-center py-16">
            <MessageSquare className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No Reviews Found</h3>
            <p className="text-gray-500">
              {reviews.length === 0 ? 'Reader reviews will appear here once submitted.' : 'No reviews match your filters.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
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
                    <TableHead>Reviewer</TableHead>
                    <TableHead>Blog Post</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead className="min-w-[260px]">Review</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentPageItems.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(review.id)}
                          onCheckedChange={(checked) => handleSelectOne(review.id, checked)}
                          aria-label={`Select review by ${review.name}`}
                          className={dataTableCheckboxClass}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{review.name}</div>
                        <div className="text-xs text-gray-500">{review.email}</div>
                      </TableCell>
                      <TableCell className="max-w-[220px]">
                        {review.blog_posts ? (
                          <a
                            href={`/blog/${review.blog_posts.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="line-clamp-2 text-blue-700 hover:underline"
                          >
                            {review.blog_posts.title}
                          </a>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell><Stars value={review.rating} /></TableCell>
                      <TableCell className="max-w-[360px] whitespace-pre-line text-sm text-gray-700">{review.comment}</TableCell>
                      <TableCell><StatusBadge status={review.status} /></TableCell>
                      <TableCell className="whitespace-nowrap">{format(new Date(review.created_at), 'dd/MM/yyyy HH:mm')}</TableCell>
                      <TableCell>{rowActions(review)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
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
              {currentPageItems.map((review) => (
                <Card
                  key={review.id}
                  className={`border shadow-sm ${selectedIds.has(review.id) ? 'border-blue-500 bg-blue-50/30' : 'border-gray-200'}`}
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        <Checkbox
                          checked={selectedIds.has(review.id)}
                          onCheckedChange={(checked) => handleSelectOne(review.id, checked)}
                          aria-label={`Select review by ${review.name}`}
                          className={dataTableCheckboxClass}
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-gray-900 truncate">{review.name}</p>
                          <p className="text-xs text-gray-500 truncate">{review.email}</p>
                        </div>
                      </div>
                      <StatusBadge status={review.status} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Stars value={review.rating} />
                      <span className="text-xs text-gray-500">{format(new Date(review.created_at), 'dd/MM/yyyy')}</span>
                    </div>
                    {review.blog_posts && (
                      <p className="text-xs text-gray-500">
                        On:{' '}
                        <a href={`/blog/${review.blog_posts.slug}`} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">
                          {review.blog_posts.title}
                        </a>
                      </p>
                    )}
                    <p className="bg-gray-50 rounded-lg p-2.5 text-sm text-gray-700 whitespace-pre-line">{review.comment}</p>
                    {rowActions(review)}
                  </CardContent>
                </Card>
              ))}
            </div>

            <AdminPagination
              currentPage={currentPage}
              totalItems={filteredReviews.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={(n) => { setItemsPerPage(n); setCurrentPage(1) }}
              itemName="reviews"
            />
          </>
        )}
      </DataTablePanel>
    </AdminPageWrapper>
  )
}
