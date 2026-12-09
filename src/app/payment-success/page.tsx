
'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Check, ArrowLeft, Download, AlertCircle, Loader2 } from 'lucide-react'
import Link from 'next/link'
import confetti from 'canvas-confetti'
import { trackPurchase } from '@/components/google-analytics'
import { trackGTMPurchase } from '@/components/google-tag-manager'
import { receiptFileName } from '@/lib/receipt-file-name'

interface ReceiptData {
  invoice_number: string  // Keep field name for API compatibility
  amount: number
  gst: number
  total: number
  status: string
  issued_at: string
  payment: {
    order_id: string
    payment_id: string
    name: string
    email: string
    phone?: string
    firm_name?: string
    company?: string
    address?: string
    gst_number?: string
    amount: number
    created_at: string
  }
  discount_info?: {
    discount_percentage: number
    discount_amount: number
    original_amount: number | null
  }
  user_info?: {
    user_count: number
    plan_type: string
  }
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [isTestMode, setIsTestMode] = useState(false)
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDownloading, setIsDownloading] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'pending' | 'cancelled' | 'failed' | null>(null)
  const [errorMessage, setErrorMessage] = useState<string>('')

  useEffect(() => {
    // Check if it's a test payment
    const testParam = searchParams.get('test')
    const invoiceNumber = searchParams.get('invoiceNumber') || searchParams.get('invoiceId')
    const amount = parseFloat(searchParams.get('amount') || '0')

    if (testParam === 'true') {
      setIsTestMode(true)
    } else {
      // Track successful purchase in Google Analytics and GTM (only for real payments)
      trackPurchase(amount, 'powerca-implementation')

      // Track in Google Tag Manager for enhanced ecommerce
      trackGTMPurchase({
        transaction_id: invoiceNumber || `order_${Date.now()}`,
        value: amount,
        currency: 'INR',
        items: [{
          item_id: 'powerca-implementation',
          item_name: 'Power CA Implementation',
          price: amount,
          quantity: 1
        }]
      })
    }

    // Fetch receipt data if invoice number is provided
    if (invoiceNumber) {
      fetch(`/api/invoice/${invoiceNumber}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setReceiptData(data.data)
          }
          setIsLoading(false)
        })
        .catch(() => {
          setIsLoading(false)
        })
    } else {
      setIsLoading(false)
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  // Separate effect for confetti animation
  useEffect(() => {
    // Trigger confetti animation only on success
    if (paymentStatus === 'success' || receiptData) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      })
    }
  }, [paymentStatus, receiptData])

  const handleDownloadReceipt = async () => {
    if (!receiptData?.invoice_number) {
      alert('Receipt not available for download')
      return
    }

    setIsDownloading(true)
    try {
      const response = await fetch(`/api/invoice/download/${receiptData.invoice_number}?regenerate=true`)

      if (!response.ok) {
        throw new Error('Failed to download receipt')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = receiptFileName(receiptData.invoice_number, receiptData.user_info?.plan_type || searchParams.get('planType'))
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      console.error('Error downloading receipt:', err)
      alert('Failed to download receipt. Please try again or contact support.')
    } finally {
      setIsDownloading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount)
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) {
      return 'Invalid Date'
    }
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) {
      return 'Invalid Date'
    }
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const isProblemStatus = paymentStatus === 'cancelled' || paymentStatus === 'failed' || paymentStatus === 'pending'

  const userCount = receiptData?.user_info?.user_count || parseInt(searchParams.get('userCount') || '0')

  const getPlanName = (planType: string | null | undefined) => {
    switch (planType) {
      case 'monthly': return 'Monthly Subscription'
      case 'annual': return 'Annual Subscription'
      case 'onetime': return '2 Year Pack'
      case 'server': return 'Server Installation & Configuration'
      default: return 'Power CA Implementation'
    }
  }
  const planName = getPlanName(receiptData?.user_info?.plan_type || searchParams.get('planType'))

  return (
    <div className="bg-gray-100 py-12 sm:py-20">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Test Mode Banner */}
        {isTestMode && (
          <div className="mb-6 bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-yellow-600 flex-shrink-0" />
            <div>
              <p className="font-semibold text-yellow-800">🧪 Test Payment Successful</p>
              <p className="text-sm text-yellow-700">
                This was a test payment. No real money was charged. All systems processed the payment as if it were real.
              </p>
            </div>
          </div>
        )}

        {isProblemStatus ? (
        <Card className="shadow-2xl border-0 overflow-hidden">
            <CardHeader className={`text-center border-b pb-8 ${
              paymentStatus === 'cancelled' ? 'bg-gradient-to-br from-orange-50 via-yellow-50 to-amber-50 border-orange-100' :
              paymentStatus === 'failed' ? 'bg-gradient-to-br from-red-50 via-pink-50 to-rose-50 border-red-100' :
              'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 border-blue-100'
            }`}>
              <div className="mx-auto mb-4 relative">
                <div className={`absolute inset-0 rounded-full blur-2xl opacity-20 ${
                  paymentStatus === 'cancelled' ? 'bg-orange-400' :
                  paymentStatus === 'failed' ? 'bg-red-400' :
                  'bg-blue-400'
                }`}></div>
                {paymentStatus === 'cancelled' && (
                  <AlertCircle className="w-16 h-16 text-orange-600 mx-auto relative drop-shadow-lg" strokeWidth={2} />
                )}
                {paymentStatus === 'failed' && (
                  <AlertCircle className="w-16 h-16 text-red-600 mx-auto relative drop-shadow-lg" strokeWidth={2} />
                )}
                {paymentStatus === 'pending' && (
                  <Loader2 className="w-16 h-16 text-blue-600 mx-auto relative drop-shadow-lg animate-spin" strokeWidth={2} />
                )}
              </div>
              <CardTitle className="text-4xl font-bold text-[#001525] mb-2">
                {paymentStatus === 'cancelled' && 'Payment Cancelled'}
                {paymentStatus === 'failed' && 'Payment Failed'}
                {paymentStatus === 'pending' && 'Payment Pending'}
              </CardTitle>
              <CardDescription className="text-xl text-gray-600 font-medium">
                {paymentStatus === 'cancelled' && 'Your payment was not completed'}
                {paymentStatus === 'failed' && 'We could not process your payment'}
                {paymentStatus === 'pending' && 'Your payment is being verified'}
              </CardDescription>
            </CardHeader>

          <CardContent className="space-y-6 pt-4">
              <div className={`rounded-lg p-6 ${
                paymentStatus === 'cancelled' ? 'bg-orange-50 border border-orange-200' :
                paymentStatus === 'failed' ? 'bg-red-50 border border-red-200' :
                'bg-blue-50 border border-blue-200'
              }`}>
                <h3 className="font-semibold text-lg mb-3">
                  {paymentStatus === 'cancelled' && 'What happened?'}
                  {paymentStatus === 'failed' && 'What went wrong?'}
                  {paymentStatus === 'pending' && 'What\'s next?'}
                </h3>
                <p className="text-gray-600 mb-4">{errorMessage}</p>

                {paymentStatus === 'cancelled' && (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-700">
                      <strong>No charges were made to your account.</strong>
                    </p>
                    <p className="text-sm text-gray-600">
                      You can try again by clicking the button below to return to the checkout page.
                    </p>
                  </div>
                )}

                {paymentStatus === 'failed' && (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-700">
                      <strong>If money was deducted from your account:</strong>
                    </p>
                    <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                      <li>It will be automatically refunded within 5-7 business days</li>
                      <li>Contact your bank if you don't receive the refund</li>
                      <li>Contact our support team with your order ID</li>
                    </ul>
                  </div>
                )}

                {paymentStatus === 'pending' && (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600">
                      Your payment is being processed by the bank. This usually takes a few minutes.
                    </p>
                    <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                      <li>Check your email for payment confirmation</li>
                      <li>Refresh this page in 2-3 minutes</li>
                      <li>Contact support if status doesn't update in 30 minutes</li>
                    </ul>
                  </div>
                )}
              </div>
          </CardContent>

          <CardFooter className="flex flex-col sm:flex-row gap-4 bg-gradient-to-r from-gray-50 to-slate-50 border-t border-gray-100 pt-6">
            {paymentStatus === 'pending' ? (
              <>
                <Button
                  className="w-full sm:flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                  onClick={() => window.location.reload()}
                >
                  <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                  Refresh Status
                </Button>
                <Button
                  variant="outline"
                  className="w-full sm:flex-1 font-semibold border-2 hover:bg-gray-50 transition-all duration-200"
                  asChild
                >
                  <Link href="/contact">
                    Contact Support
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button
                  className="w-full sm:flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                  asChild
                >
                  <Link href="/checkout">
                    Try Again
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="w-full sm:flex-1 font-semibold border-2 hover:bg-gray-50 transition-all duration-200"
                  asChild
                >
                  <Link href="/contact">
                    Contact Support
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="w-full sm:flex-1 font-semibold border-2 hover:bg-gray-50 transition-all duration-200"
                  onClick={() => router.push('/account')}
                >
                  <ArrowLeft className="mr-2 w-4 h-4" />
                  Back to Dashboard
                </Button>
              </>
            )}
          </CardFooter>
        </Card>
        ) : (
        /* Successful payment: confirmation on the left, receipt summary on the right.
           Colour roles: green = success status only, brand blue = the primary action,
           ink (#001525) / gray = content. Type: Inter, 30/18/16/14, weights 400-600. */
        <div className="relative rounded-[30px] bg-white p-2.5 shadow-[0_24px_60px_-20px_rgba(16,24,40,0.18)] ring-1 ring-gray-100 font-inter">
          <div className="grid md:grid-cols-2">
            {/* Left: confirmation + actions */}
            <div className="flex flex-col items-center justify-center px-6 py-12 sm:px-12 sm:py-16 text-center">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100/70 shadow-[0_14px_36px_-6px_rgba(16,185,129,0.35)]">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 shadow-[0_4px_12px_-2px_rgba(16,185,129,0.5)]">
                  <Check className="h-7 w-7 text-white" strokeWidth={3} aria-hidden="true" />
                </div>
              </div>
              <h1 className="mt-7 text-2xl sm:text-[30px] sm:leading-9 font-semibold tracking-tight text-[#001525]">
                Payment Successfully
              </h1>
              <p className="mt-2 max-w-xs text-[15px] leading-6 text-gray-500">
                Your payment has been successfully processed. You will receive a confirmation email with your receipt shortly.
              </p>

              {/* Same size, shape and type as the header's Book Demo button */}
              <div className="mt-10 flex w-full max-w-[280px] flex-col items-stretch gap-3">
                <Button
                  size="sm"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] hover:bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)] hover:text-white"
                  onClick={handleDownloadReceipt}
                  disabled={isDownloading || !receiptData}
                >
                  {isDownloading ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Download aria-hidden="true" />
                  )}
                  {isDownloading ? 'Downloading...' : 'Download Receipt'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="inline-flex items-center justify-center gap-2 rounded-full border-gray-200 bg-white hover:bg-gray-50 px-6 py-5 text-sm font-medium text-[#001525] shadow-[0_1px_2px_rgba(16,24,40,0.06)] transition-colors duration-200 hover:text-[#001525]"
                  onClick={() => router.push('/account')}
                >
                  <ArrowLeft aria-hidden="true" />
                  Back to Dashboard
                </Button>
              </div>
            </div>

            {/* Right: payment summary */}
            <div className="flex flex-col rounded-[20px] bg-gray-50 p-7 sm:p-10 shadow-[inset_0_2px_6px_rgba(16,24,40,0.06),inset_0_0_0_1px_rgba(16,24,40,0.04)]">
              <h2 className="text-lg font-semibold text-[#001525]">Payment Details</h2>

              {isLoading ? (
                <div className="flex flex-1 items-center justify-center py-16">
                  <Loader2 className="w-6 h-6 animate-spin text-gray-400" aria-hidden="true" />
                  <span className="ml-3 text-sm text-gray-500">Loading receipt details...</span>
                </div>
              ) : receiptData ? (
                <>
                  <dl className="mt-6 space-y-5">
                    <div>
                      <dt className="text-sm text-gray-500">Paid by</dt>
                      <dd className="mt-1 text-base font-medium text-[#001525]">{receiptData.payment.name}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-gray-500">Plan</dt>
                      <dd className="mt-1 text-base font-medium text-[#001525]">{planName}</dd>
                    </div>
                  </dl>

                  <dl className="mt-7 divide-y divide-gray-200 rounded-2xl border border-gray-200 bg-white px-5">
                    {[
                      { label: 'Receipt No', value: receiptData.invoice_number },
                      { label: 'Date', value: formatDate(receiptData.issued_at) },
                      { label: 'Order ID', value: receiptData.payment.order_id, mono: true },
                      { label: 'Payment ID', value: receiptData.payment.payment_id, mono: true },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-4 py-3.5">
                        <dt className="shrink-0 text-sm text-gray-500">{row.label}</dt>
                        <dd className={`text-right break-all ${row.mono ? 'font-mono text-[13px] text-gray-700' : 'text-sm sm:text-[15px] font-medium text-[#001525] tabular-nums'}`}>
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <dl className="mt-3 divide-y divide-gray-200 px-5">
                    <div className="flex items-center justify-between gap-4 py-3.5">
                      <dt className="shrink-0 text-sm text-gray-500">Email</dt>
                      <dd className="text-sm sm:text-[15px] text-[#001525] text-right break-all">{receiptData.payment.email}</dd>
                    </div>
                    {userCount > 1 && (
                      <div className="flex items-center justify-between gap-4 py-3.5">
                        <dt className="shrink-0 text-sm text-gray-500">Users</dt>
                        <dd className="text-sm sm:text-[15px] font-medium text-[#001525] tabular-nums">{userCount} users</dd>
                      </div>
                    )}
                  </dl>

                  <div className="mt-auto flex items-end justify-between gap-4 border-t border-gray-200 pt-6">
                    <p className="text-sm font-medium text-gray-500">Amount Paid</p>
                    <p className="text-4xl font-semibold tracking-tight text-[#001525] tabular-nums">{formatCurrency(receiptData.total)}</p>
                  </div>
                </>
              ) : (
                <div className="mt-6">
                  <h3 className="text-base font-semibold text-[#001525]">Order Confirmed</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-600">
                    Your payment has been successfully processed. You will receive a confirmation email with your receipt shortly.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  )
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 py-12 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading payment status...</p>
        </div>
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  )
}
