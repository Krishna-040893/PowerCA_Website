'use client'

import { useState } from 'react'
import { Star, Loader2, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface PublicBlogReview {
  id: string
  name: string
  rating: number
  comment: string
  created_at: string
}

interface BlogReviewsProps {
  postId: string
  reviews: PublicBlogReview[]
}

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('flex items-center gap-0.5', className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            'h-4 w-4',
            n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'
          )}
        />
      ))}
    </div>
  )
}

export function BlogReviews({ postId, reviews }: BlogReviewsProps) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (rating < 1) {
      setError('Please choose a star rating.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/blog/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, name, email, rating, comment }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data?.error?.message || data?.message || 'Could not submit your review.')
      }
      setSubmitted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your review.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mt-12 border-t border-gray-200 pt-10" aria-labelledby="reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="reviews-heading" className="text-xl sm:text-2xl font-semibold text-[#001525]">
          Reader Reviews
        </h2>
        {reviews.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Stars value={average} />
            <span className="font-medium text-[#001525]">{average.toFixed(1)}</span>
            <span>({reviews.length} review{reviews.length > 1 ? 's' : ''})</span>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">No reviews yet. Be the first to share your thoughts.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.10)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[#001525]">{review.name}</span>
                <span className="text-xs text-gray-500">
                  {new Date(review.created_at).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <Stars value={review.rating} className="mt-1.5" />
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-700">{review.comment}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 rounded-2xl border border-gray-100 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.10)]">
        {submitted ? (
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600" />
            <div>
              <p className="font-medium text-[#001525]">Thanks for your review!</p>
              <p className="mt-1 text-sm text-gray-600">It will appear here once our team has approved it.</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="text-base font-semibold text-[#001525]">Write a review</h3>

            <div>
              <Label className="text-sm text-gray-700">Your rating</Label>
              <div className="mt-1.5 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    onMouseEnter={() => setHover(n)}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    aria-pressed={rating === n}
                    className="rounded p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#155dfc]"
                  >
                    <Star
                      className={cn(
                        'h-7 w-7 transition-colors',
                        n <= (hover || rating) ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="review-name" className="text-sm text-gray-700">Name</Label>
                <Input
                  id="review-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={150}
                  required
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="review-email" className="text-sm text-gray-700">
                  Email <span className="text-gray-400">(not published)</span>
                </Label>
                <Input
                  id="review-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={255}
                  required
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="review-comment" className="text-sm text-gray-700">Your review</Label>
              <Textarea
                id="review-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={2000}
                rows={4}
                required
                className="mt-1.5"
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] hover:bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)] hover:text-white"
            >
              {submitting && <Loader2 className="animate-spin" />}
              Submit Review
            </Button>
          </form>
        )}
      </div>
    </section>
  )
}
