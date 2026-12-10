'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect, Suspense } from 'react'
import { PageHero } from '@/components/layout/page-hero'
import { Reveal } from '@/components/ui/reveal'
import { Button } from '@/components/ui/button'

interface Subscription {
  id: string
  plan_type: string
  status: string
  created_at: string
}

function PricingContent() {
  const { data: session } = useSession()
  const [activeCard, setActiveCard] = useState<string | null>(null)
  const [loadingPlan, _setLoadingPlan] = useState<string | null>(null) // Track which plan button is loading
  const [activeSubscription, setActiveSubscription] = useState<Subscription | null>(null)
  const [loadingSubscription, setLoadingSubscription] = useState(true)
  // Paid for the Server Installation & Configuration plan: the other plans' buttons
  // are disabled, since the customer pays no subscription until 31 March 2027.
  const [hasServerPlan, setHasServerPlan] = useState(false)
  // Server installation is paid once per client - alone (server plan) or bundled with the
  // first plan purchase. Once paid, the Server Installation card can't be bought again.
  const [hasServerInstallation, setHasServerInstallation] = useState(false)

  // Enterprise inquiry modal state
  const [showEnterpriseModal, setShowEnterpriseModal] = useState(false)
  const [enterpriseForm, setEnterpriseForm] = useState({
    name: '',
    email: '',
    phone: '',
    firmName: '',
    userCount: '',
    message: ''
  })
  const [enterpriseLoading, setEnterpriseLoading] = useState(false)
  const [enterpriseSuccess, setEnterpriseSuccess] = useState(false)
  const [enterpriseError, setEnterpriseError] = useState('')

  // Check if user is an affiliate
  const isAffiliate = session?.user?.role === 'Affiliate' || session?.user?.role === 'affiliate'

  // Check if user has active subscription
  useEffect(() => {
    const checkSubscription = async () => {
      if (session?.user) {
        try {
          setLoadingSubscription(true)
          const [response, ordersResponse, purchasedResponse] = await Promise.all([
            fetch('/api/subscriptions/status'),
            fetch('/api/user/data', { cache: 'no-store' }),
            fetch('/api/user/purchased-addresses', { cache: 'no-store' }),
          ])

          if (purchasedResponse.ok) {
            const purchased = await purchasedResponse.json()
            setHasServerInstallation(!!purchased?.hasServerInstallation)
          }
          const data = await response.json()

          if (ordersResponse.ok) {
            const orders = await ordersResponse.json()
            const history: { planType?: string }[] = orders?.data?.orderHistory || []
            setHasServerPlan(history.some((order) => order.planType === 'server'))
          }

          if (data.subscriptions && data.subscriptions.length > 0) {
            // Find active subscription
            const active = data.subscriptions.find(
              (sub: Subscription) => sub.status === 'active' || sub.status === 'paid'
            )
            setActiveSubscription(active || null)
          }
        } catch (error) {
          console.error('Error checking subscription:', error)
        } finally {
          setLoadingSubscription(false)
        }
      } else {
        setLoadingSubscription(false)
      }
    }
    checkSubscription()
  }, [session])

  const handleOrderClick = async (planType: string, planPrice: number) => {
    if (!session) {
      // Not logged in - redirect to login, then to billing page with plan info
      window.location.href = `/login?callbackUrl=${encodeURIComponent(`/account?tab=billing&paymentType=${planType}&planPrice=${planPrice}`)}`
      return
    }

    // Always go to billing page to select/add address first
    // Store plan info and redirect to billing tab
    window.location.href = `/account?tab=billing&paymentType=${planType}&planPrice=${planPrice}`
  }

  // Handle enterprise inquiry form submission
  const handleEnterpriseSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setEnterpriseLoading(true)
    setEnterpriseError('')

    try {
      const response = await fetch('/api/enterprise-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enterpriseForm)
      })

      const data = await response.json()

      if (data.success) {
        setEnterpriseSuccess(true)
        setEnterpriseForm({
          name: '',
          email: '',
          phone: '',
          firmName: '',
          userCount: '',
          message: ''
        })
        // Close modal after 3 seconds
        setTimeout(() => {
          setShowEnterpriseModal(false)
          setEnterpriseSuccess(false)
        }, 3000)
      } else {
        setEnterpriseError(data.error || 'Failed to submit inquiry')
      }
    } catch (error) {
      console.error('Enterprise inquiry error:', error)
      setEnterpriseError('Something went wrong. Please try again.')
    } finally {
      setEnterpriseLoading(false)
    }
  }

  // Pre-fill form when user is logged in
  useEffect(() => {
    if (session?.user) {
      setEnterpriseForm(prev => ({
        ...prev,
        name: session.user?.name || '',
        email: session.user?.email || '',
        phone: session.user?.phone || '',
        firmName: session.user?.firmName || ''
      }))
    }
  }, [session])

  return (
    <div className="min-h-screen bg-white bg-dot-pattern">
      {/* Hero Section */}
      <PageHero
        backgroundImage="/images/pricing-hero-bg.jpg"
        badge={{
          icon: (
            <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 3H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6 8H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6 13L14.5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6 13H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M9 13C15.667 13 15.667 3 9 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ),
          label: 'Simple Plans, Clear Value',
        }}
        title="Choose Your Perfect"
        accent="Pricing Plan"
        description="Pick a plan that grows with you. Our pricing is straightforward—no hidden charges, just the features you need to succeed."
      />

      {/* Pricing Cards */}
      <div className="relative py-7 sm:py-10 md:py-12 lg:py-[60px]">
        <div className="max-w-[1700px] mx-auto px-3 sm:px-4 md:px-6 lg:px-8">

          {/* Loading state */}
          {loadingSubscription && session && (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#155dfc]"></div>
            </div>
          )}

          {/* User has active subscription - show only their plan */}
          {!loadingSubscription && activeSubscription && !hasServerPlan && (
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-2 rounded-full mb-6">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-medium">You have an active {activeSubscription.plan_type} subscription</span>
              </div>
              <p className="text-gray-600 max-w-2xl mx-auto">
                Your current plan is active. You can manage your subscription from your account dashboard.
              </p>
            </div>
          )}

          {/* Show all plans if no active subscription */}
          {/* Server Installation customers still see the plans, with cards 2-4 disabled */}
          {!loadingSubscription && (!activeSubscription || hasServerPlan) && (
          <>
          {hasServerPlan && !isAffiliate && (
            <div className="mb-6 flex justify-center">
              <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 text-green-800 px-5 py-3 rounded-xl text-center">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-medium">You have the Server Installation &amp; Configuration plan. No subscription charges until March 31st 2027. Renew from your account&apos;s Orders tab.</span>
              </div>
            </div>
          )}
          {/* Affiliate Notice */}
          {isAffiliate && (
            <div className="mb-6 flex justify-center">
              <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-5 py-3 rounded-xl">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="font-medium">As an affiliate partner, you are not eligible to purchase these plans.</span>
              </div>
            </div>
          )}
          {/* Plan cards - plan summary on top, features in an inset panel below (Server Installation featured) */}
          <div className="mx-auto grid max-w-[1480px] grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
            {([
              {
                key: 'server',
                name: 'Server Installation & Configuration',
                highlight: 'Base Server cost',
                tagline: 'Enjoy Zero Subscription Charges Until March 31st 2027!',
                badge: 'One Time Charge',
                mrp: '₹50,000',
                mrpLabel: 'MRP',
                price: '₹10,000',
                unit: 'one time',
                note: '+ Applicable Taxes',
                features: ['One Time Charge', 'Base Server cost - MRP ₹50,000', 'Zero Subscription Charges Until March 31st 2027'],
                featured: true,
                tone: 'amber',
              },
              {
                key: 'annual',
                name: 'Annual License',
                highlight: 'Great Opportunity for Prop. Firms',
                tagline: null,
                badge: null,
                mrp: '₹3,000',
                mrpLabel: null,
                price: '₹1,500',
                unit: '/user/per annum',
                note: '+ Applicable Taxes',
                features: ['Minimum 5 users', 'Add users according to the per-user cost', 'Onsite support available via affiliates, subject to their terms'],
                featured: false,
                tone: 'emerald',
              },
              {
                key: 'lifetime',
                name: '2 Year Plan',
                highlight: 'Economical & Inflation Protector',
                tagline: 'Assured Support for 2 Years',
                badge: null,
                mrp: '₹6,000',
                mrpLabel: null,
                price: '₹3,000',
                unit: '/user/2 year',
                note: '+ Applicable Taxes',
                features: ['Minimum 5 users', 'Add users according to the per-user cost', 'Onsite support available via affiliates, subject to their terms'],
                featured: false,
                tone: 'violet',
              },
              {
                key: 'enterprise',
                name: 'Large Practitioner',
                highlight: 'Customizable & Scalable',
                tagline: 'Your Extended IT Arm',
                badge: '20+ Users',
                mrp: null,
                mrpLabel: null,
                price: 'Custom Pricing',
                unit: null,
                note: 'Tailored for your needs',
                features: ['Priority Support 24/7', 'Customization', 'Unlimited Users'],
                featured: false,
                tone: 'rose',
              },
            ] as const).map((plan, index) => {
              const isSelected = activeCard === plan.key
              const dark = plan.featured

              // Button state per plan - same rules as before
              const isServer = plan.key === 'server'
              const isEnterprise = plan.key === 'enterprise'
              const orderPlan = plan.key === 'lifetime' ? 'onetime' : plan.key
              const isLoading = !isEnterprise && loadingPlan === orderPlan
              const isDisabled = isServer
                ? isLoading || hasServerInstallation
                : isEnterprise
                  ? hasServerPlan
                  : isLoading || hasServerPlan
              const buttonTitle = isServer
                ? (hasServerInstallation ? 'You have already purchased the Server Installation & Configuration' : undefined)
                : (hasServerPlan ? 'Included with your Server Installation plan until March 31st 2027' : undefined)
              const buttonLabel = isLoading
                ? 'Please wait...'
                : isServer
                  ? (hasServerInstallation ? 'Already Purchased' : 'Unlock Now')
                  : isEnterprise ? 'Contact TBS' : 'Order Now'
              const onOrder = () => {
                if (isEnterprise) setShowEnterpriseModal(true)
                else if (isServer) handleOrderClick('server', 10000)
                else if (plan.key === 'annual') handleOrderClick('annual', 1500)
                else handleOrderClick('onetime', 3000)
              }

              const toneClasses = {
                amber: dark ? 'bg-amber-300/15 text-amber-200 ring-amber-300/30' : 'bg-amber-50 text-amber-700 ring-amber-200',
                emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
                violet: 'bg-violet-50 text-violet-700 ring-violet-200',
                rose: 'bg-rose-50 text-rose-700 ring-rose-200',
              }[plan.tone]

              return (
                <Reveal key={plan.key} delay={index * 0.05} className="h-full">
                  <div className="relative h-full">
                    {/* Glow behind the featured card */}
                    {dark && (
                      <div aria-hidden="true" className="pointer-events-none absolute -inset-2 rounded-[32px] bg-[radial-gradient(60%_50%_at_50%_0%,rgba(21,93,252,0.45),transparent_70%),radial-gradient(50%_40%_at_50%_100%,rgba(99,102,241,0.30),transparent_70%)] blur-2xl" />
                    )}

                    <div
                      onClick={() => setActiveCard(plan.key)}
                      className={`relative flex h-full cursor-pointer flex-col rounded-[26px] p-2 transition-all duration-300 ${
                        dark
                          ? 'bg-[#001525] text-white shadow-[0_24px_60px_-24px_rgba(0,21,37,0.65)]'
                          : 'bg-white text-[#001525] ring-1 ring-gray-200 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_16px_40px_-24px_rgba(16,24,40,0.22)] hover:shadow-[0_1px_2px_rgba(16,24,40,0.06),0_24px_48px_-24px_rgba(16,24,40,0.30)]'
                      } ${isSelected ? 'ring-2 ring-[#155dfc]' : ''}`}
                    >
                      {/* Plan summary */}
                      <div className="flex flex-col px-4 pb-5 pt-4 sm:px-5 sm:pt-5">
                        {/* Highlight label with the shimmer glow */}
                        <span className={`relative inline-flex w-fit items-center overflow-hidden rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${toneClasses}`}>
                          <span aria-hidden="true" className={`absolute inset-y-0 w-[40%] animate-shimmer bg-gradient-to-r from-transparent ${dark ? 'via-white/25' : 'via-white/80'} to-transparent`} />
                          <span className="relative">{plan.highlight}</span>
                        </span>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold leading-snug">{plan.name}</h3>
                          {plan.badge && (
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${dark ? 'bg-[#155dfc]/25 text-blue-100' : 'bg-purple-100 text-purple-700'}`}>
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <p className={`mt-1.5 min-h-[48px] text-sm leading-6 ${dark ? 'text-white/60' : 'text-gray-500'}`}>
                          {plan.tagline || ' '}
                        </p>

                        {/* Price */}
                        <div className="mt-5">
                          {plan.mrp ? (
                            <p className={`text-lg font-medium leading-7 ${dark ? 'text-white/50' : 'text-gray-400'}`}>
                              {plan.mrpLabel && <span className="mr-1">{plan.mrpLabel}:</span>}
                              <span className="line-through">{plan.mrp}</span>
                            </p>
                          ) : (
                            <p className="text-lg leading-7">&nbsp;</p>
                          )}
                          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
                            <span className={`font-semibold tracking-tight tabular-nums ${plan.unit ? 'text-4xl' : 'text-3xl'} ${dark ? 'text-white' : 'text-[#001525]'}`}>
                              {plan.price}
                            </span>
                            {plan.unit && (
                              <span className={`text-sm font-medium ${dark ? 'text-blue-200' : 'text-[#155dfc]'}`}>{plan.unit}</span>
                            )}
                          </div>
                          <p className={`mt-1 text-xs ${dark ? 'text-white/50' : 'text-gray-500'}`}>{plan.note}</p>
                        </div>

                        {/* Order button - hidden for affiliates */}
                        {!isAffiliate && (
                          <div className="mt-5">
                            <Button
                              type="button"
                              size="sm"
                              onClick={(e) => { e.stopPropagation(); onOrder() }}
                              disabled={isDisabled}
                              title={buttonTitle}
                              className={
                                dark
                                  ? 'inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] hover:bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)] hover:text-white disabled:opacity-100 disabled:bg-white/10 disabled:text-white/50 disabled:shadow-none'
                                  : 'inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] hover:bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)] hover:text-white disabled:opacity-100 disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none'
                              }
                            >
                              {buttonLabel}
                            </Button>
                            {!session && !isEnterprise && (
                              <p className={`mt-2 text-xs ${dark ? 'text-white/60' : 'text-gray-500'}`}>*Please signin to order</p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Features - inset panel */}
                      <ul className={`mt-auto flex-1 space-y-3 rounded-[20px] px-4 py-5 sm:px-5 ${dark ? 'bg-white text-[#001525]' : 'bg-gray-100/80'}`}>
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-2.5 text-sm leading-6 text-gray-700">
                            <svg className="mt-1 h-4 w-4 shrink-0 text-[#001525]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                            </svg>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </div>

          </>
          )}
        </div>
      </div>

      {/* Enterprise Inquiry Modal */}
      {showEnterpriseModal && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-24 sm:pt-28 px-4 pb-8 bg-black/50 backdrop-blur-sm overflow-y-auto"
          onClick={() => setShowEnterpriseModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-5 rounded-t-2xl relative">
              <h3 className="text-xl font-bold text-white">Enterprise Inquiry</h3>
              <p className="text-white/80 text-sm mt-1">Get custom pricing for 20+ users</p>

              {/* Close Button - Inside Header */}
              <button
                onClick={() => setShowEnterpriseModal(false)}
                className="absolute top-4 right-4 w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {enterpriseSuccess ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h4 className="text-xl font-semibold text-[#001525] mb-2">Submitted!</h4>
                  <p className="text-gray-600">We&apos;ll get back to you within 24 hours.</p>
                </div>
              ) : (
                <form onSubmit={handleEnterpriseSubmit} className="space-y-4">
                  {enterpriseError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                      {enterpriseError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={enterpriseForm.name}
                        onChange={(e) => setEnterpriseForm(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={enterpriseForm.email}
                        onChange={(e) => setEnterpriseForm(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                        placeholder="Your email"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Phone <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={enterpriseForm.phone}
                        onChange={(e) => setEnterpriseForm(prev => ({ ...prev, phone: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                        placeholder="Phone number"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Firm Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={enterpriseForm.firmName}
                        onChange={(e) => setEnterpriseForm(prev => ({ ...prev, firmName: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                        placeholder="Firm name"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Number of Users <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      min="20"
                      value={enterpriseForm.userCount}
                      onChange={(e) => setEnterpriseForm(prev => ({ ...prev, userCount: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                      placeholder="Enter number of users (20+)"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Message <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <textarea
                      value={enterpriseForm.message}
                      onChange={(e) => setEnterpriseForm(prev => ({ ...prev, message: e.target.value }))}
                      rows={3}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all resize-none"
                      placeholder="Tell us about your requirements..."
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={enterpriseLoading}
                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
                  >
                    {enterpriseLoading ? (
                      <>
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Submitting...
                      </>
                    ) : (
                      'Submit'
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <PricingContent />
    </Suspense>
  )
}
