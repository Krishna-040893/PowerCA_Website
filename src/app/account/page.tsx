'use client'

import { useState, useEffect, Suspense, useRef } from 'react'
import Image from 'next/image'
import { useSession, signOut } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import {
  User,
  Mail,
  Phone,
  MapPin,
  ShoppingBag,
  Trash2,
  AlertCircle,
  Download,
  Package,
  Loader2,
  Save,
  Plus,
  Pencil,
  Upload,
  CheckCircle2,
  CreditCard,
  Clock,
  ChevronLeft,
  ChevronRight,
  Building2,
  Star,
  Lock,
  KeyRound
} from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import ProfilePhotoUpload from '@/components/profile-photo-upload'
import ChangePasswordForm from '@/components/account/change-password-form'
import { AccountSidebar } from '@/components/account/account-sidebar'
import { PageErrorBoundary } from '@/components/error-boundary'
import { receiptFileName } from '@/lib/receipt-file-name'

interface BillingAddress {
  name: string
  email: string
  phone?: string
  firmName?: string
  company?: string
  address?: string
  gstNumber?: string
}

interface OrderHistory {
  invoiceNumber: string
  orderId: string
  paymentId: string
  amount: number
  gst: number
  total: number
  status: string
  issuedAt: string
  paidAt: string
  location: string
  discountPercentage: number
  discountAmount: number
  originalAmount: number | null
  paymentType: 'initial_payment' | 'final_settlement'
  planType: string
  userCount: number
  firmName: string
  addressId: string | null
  renewalDate: string | null
}

type AgreementPlanVariant = 'annual' | 'year'

const resolveAgreementPlanVariant = (
  orders: OrderHistory[] | undefined,
  fallbackPlanType: string | null
): AgreementPlanVariant => {
  const normalize = (value: string | null | undefined) => value?.trim().toLowerCase() || ''

  const isYearPlan = (planType: string | null | undefined) => {
    const normalized = normalize(planType)
    return (
      normalized.includes('year') ||
      ['onetime', 'one_time', 'lifetime', '5year', '5years', '5-year', '5_year'].includes(normalized)
    )
  }

  const sortedOrders = [...(orders || [])].sort((a, b) => {
    const aTime = new Date(a.paidAt || a.issuedAt).getTime()
    const bTime = new Date(b.paidAt || b.issuedAt).getTime()
    return bTime - aTime
  })

  const firstPaidOrder =
    sortedOrders.find(order => order.paymentType === 'initial_payment') ||
    sortedOrders[0]

  const sourcePlanType = firstPaidOrder?.planType || fallbackPlanType
  return isYearPlan(sourcePlanType) ? 'year' : 'annual'
}

const getAgreementDocumentForPlan = (
  signingMethod: 'digital' | 'manual',
  planVariant: AgreementPlanVariant
) => {
  if (signingMethod === 'digital') {
    return planVariant === 'annual'
      ? {
          path: '/docs/PowerCA_Pricing_Agreement_DSC_Annual.pdf',
          name: 'PowerCA_Pricing_Agreement_DSC_Annual.pdf'
        }
      : {
          path: '/docs/PowerCA_Pricing_Agreement_DSC_Year.pdf',
          name: 'PowerCA_Pricing_Agreement_DSC_Year.pdf'
        }
  }

  return planVariant === 'annual'
    ? {
        path: '/docs/PowerCA_Pricing_Agreement_Annual.pdf',
        name: 'PowerCA_Pricing_Agreement_Annual.pdf'
      }
    : {
        path: '/docs/PowerCA_Pricing_Agreement_Year.pdf',
        name: 'PowerCA_Pricing_Agreement_Year.pdf'
      }
}

const getLegacyAgreementDocument = (signingMethod: 'digital' | 'manual') => {
  return signingMethod === 'digital'
    ? {
        path: '/docs/PowerCA_Pricing_Agreement_DSC.pdf',
        name: 'PowerCA_Pricing_Agreement_DSC.pdf'
      }
    : {
        path: '/docs/PowerCA_Pricing_Agreement.pdf',
        name: 'PowerCA_Pricing_Agreement.pdf'
      }
}

interface UserData {
  billingAddress: BillingAddress | null
  orderHistory: OrderHistory[]
  totalOrders: number
}

interface ReferralInfo {
  customerId: string
  referralCode: string
  affiliateId: string
  status: string
  createdAt: string
}

interface AgreementStatus {
  hasDownloaded: boolean
  downloadedAt: string | null
  hasUploaded: boolean
  uploadedAt: string | null
  filePath: string | null
  signingMethod: 'digital' | 'manual' | null
  hasCompanySigned: boolean
  companySignedAt: string | null
  companyFilePath: string | null
  hasFinalDownloaded: boolean
  finalDownloadedAt: string | null
}

interface SavedAddress {
  id: string
  full_name: string
  firm_name: string
  gst_no?: string
  address: string
  city: string
  state: string
  postcode: string
  country: string
  phone: string
  email: string
  is_default: boolean
  label?: string
  created_at: string
}

interface AddressPaymentStatus {
  addressId: string
  initialPaymentDate: string | null
  initialPaymentId: string | null
  finalSettlementDate: string | null
  finalSettlementPaymentId: string | null
  isFinalSettlementEnabled: boolean
  daysUntilFinalSettlement: number | null
}

// Common spelling corrections for Indian cities
const citySpellingCorrections: Record<string, string> = {
  // Bangalore variations
  'bangalroe': 'Bangalore',
  'banglore': 'Bangalore',
  'banglaore': 'Bangalore',
  'bengluru': 'Bangalore',
  'bengaluru': 'Bangalore',
  'bangaluru': 'Bangalore',
  'banagalore': 'Bangalore',
  'bangalore': 'Bangalore',
  // Mumbai variations
  'mumbai': 'Mumbai',
  'mubai': 'Mumbai',
  'mumbaii': 'Mumbai',
  'bombay': 'Mumbai',
  // Delhi variations
  'delhi': 'Delhi',
  'dehli': 'Delhi',
  'delli': 'Delhi',
  'newdelhi': 'New Delhi',
  'new delhi': 'New Delhi',
  // Chennai variations
  'chennai': 'Chennai',
  'chenai': 'Chennai',
  'channai': 'Chennai',
  'madras': 'Chennai',
  // Hyderabad variations
  'hyderabad': 'Hyderabad',
  'hydrabad': 'Hyderabad',
  'hiderabad': 'Hyderabad',
  'hyderabd': 'Hyderabad',
  // Kolkata variations
  'kolkata': 'Kolkata',
  'kolkatta': 'Kolkata',
  'calcutta': 'Kolkata',
  'kolkota': 'Kolkata',
  // Pune variations
  'pune': 'Pune',
  'poona': 'Pune',
  'puna': 'Pune',
  // Ahmedabad variations
  'ahmedabad': 'Ahmedabad',
  'ahemdabad': 'Ahmedabad',
  'ahmedabd': 'Ahmedabad',
  'ahmadabad': 'Ahmedabad',
  // Jaipur variations
  'jaipur': 'Jaipur',
  'jaiur': 'Jaipur',
  'jaipure': 'Jaipur',
  // Lucknow variations
  'lucknow': 'Lucknow',
  'luknow': 'Lucknow',
  'luckow': 'Lucknow',
  // Chandigarh variations
  'chandigarh': 'Chandigarh',
  'chandigrah': 'Chandigarh',
  'chandighar': 'Chandigarh',
  // Gurgaon/Gurugram variations
  'gurgaon': 'Gurugram',
  'gurugram': 'Gurugram',
  'gurgoan': 'Gurugram',
  // Noida variations
  'noida': 'Noida',
  'nodia': 'Noida',
  // Coimbatore variations
  'coimbatore': 'Coimbatore',
  'coimbatur': 'Coimbatore',
  'coimbtore': 'Coimbatore',
  // Indore variations
  'indore': 'Indore',
  'indor': 'Indore',
  // Kochi variations
  'kochi': 'Kochi',
  'cochin': 'Kochi',
  'kochin': 'Kochi',
  // Nagpur variations
  'nagpur': 'Nagpur',
  'nagpure': 'Nagpur',
  // Surat variations
  'surat': 'Surat',
  'suart': 'Surat',
  // Vadodara variations
  'vadodara': 'Vadodara',
  'baroda': 'Vadodara',
  'vadodra': 'Vadodara',
  // Visakhapatnam variations
  'visakhapatnam': 'Visakhapatnam',
  'vizag': 'Visakhapatnam',
  'vishakhapatnam': 'Visakhapatnam',
  // Bhopal variations
  'bhopal': 'Bhopal',
  'bhoapl': 'Bhopal',
  // Patna variations
  'patna': 'Patna',
  'panta': 'Patna',
  // Ranchi variations
  'ranchi': 'Ranchi',
  'rachi': 'Ranchi',
  // Thiruvananthapuram variations
  'thiruvananthapuram': 'Thiruvananthapuram',
  'trivandrum': 'Thiruvananthapuram',
  'trivendrum': 'Thiruvananthapuram',
}

// Helper function to normalize location name (Title Case + Spelling Correction)
const normalizeLocation = (location: string): string => {
  if (!location) return ''

  const trimmed = location.trim().toLowerCase()

  // Check if there's a spelling correction available
  if (citySpellingCorrections[trimmed]) {
    return citySpellingCorrections[trimmed]
  }

  // If no correction found, just apply title case
  return trimmed
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

// States/Provinces by country
const statesByCountry: Record<string, string[]> = {
  'India': [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
    'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
  ],
  'United States': [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
    'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
    'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
    'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
    'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
    'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
    'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
    'Wisconsin', 'Wyoming', 'District of Columbia'
  ],
  'United Kingdom': [
    'England', 'Scotland', 'Wales', 'Northern Ireland'
  ],
  'Canada': [
    'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
    'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island',
    'Quebec', 'Saskatchewan', 'Yukon'
  ],
  'Australia': [
    'Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland',
    'South Australia', 'Tasmania', 'Victoria', 'Western Australia'
  ],
  'Germany': [
    'Baden-Württemberg', 'Bavaria', 'Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hesse',
    'Lower Saxony', 'Mecklenburg-Vorpommern', 'North Rhine-Westphalia', 'Rhineland-Palatinate',
    'Saarland', 'Saxony', 'Saxony-Anhalt', 'Schleswig-Holstein', 'Thuringia'
  ],
  'United Arab Emirates': [
    'Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al Quwain'
  ],
  'France': [
    'Auvergne-Rhône-Alpes', 'Bourgogne-Franche-Comté', 'Brittany', 'Centre-Val de Loire',
    'Corsica', 'Grand Est', 'Hauts-de-France', 'Île-de-France', 'Normandy', 'Nouvelle-Aquitaine',
    'Occitanie', 'Pays de la Loire', 'Provence-Alpes-Côte d\'Azur'
  ],
  'China': [
    'Anhui', 'Beijing', 'Chongqing', 'Fujian', 'Gansu', 'Guangdong', 'Guangxi', 'Guizhou',
    'Hainan', 'Hebei', 'Heilongjiang', 'Henan', 'Hong Kong', 'Hubei', 'Hunan', 'Inner Mongolia',
    'Jiangsu', 'Jiangxi', 'Jilin', 'Liaoning', 'Macau', 'Ningxia', 'Qinghai', 'Shaanxi',
    'Shandong', 'Shanghai', 'Shanxi', 'Sichuan', 'Taiwan', 'Tianjin', 'Tibet', 'Xinjiang',
    'Yunnan', 'Zhejiang'
  ],
  'Japan': [
    'Aichi', 'Akita', 'Aomori', 'Chiba', 'Ehime', 'Fukui', 'Fukuoka', 'Fukushima', 'Gifu',
    'Gunma', 'Hiroshima', 'Hokkaido', 'Hyogo', 'Ibaraki', 'Ishikawa', 'Iwate', 'Kagawa',
    'Kagoshima', 'Kanagawa', 'Kochi', 'Kumamoto', 'Kyoto', 'Mie', 'Miyagi', 'Miyazaki',
    'Nagano', 'Nagasaki', 'Nara', 'Niigata', 'Oita', 'Okayama', 'Okinawa', 'Osaka', 'Saga',
    'Saitama', 'Shiga', 'Shimane', 'Shizuoka', 'Tochigi', 'Tokushima', 'Tokyo', 'Tottori',
    'Toyama', 'Wakayama', 'Yamagata', 'Yamaguchi', 'Yamanashi'
  ],
  'Brazil': [
    'Acre', 'Alagoas', 'Amapá', 'Amazonas', 'Bahia', 'Ceará', 'Distrito Federal',
    'Espírito Santo', 'Goiás', 'Maranhão', 'Mato Grosso', 'Mato Grosso do Sul', 'Minas Gerais',
    'Pará', 'Paraíba', 'Paraná', 'Pernambuco', 'Piauí', 'Rio de Janeiro', 'Rio Grande do Norte',
    'Rio Grande do Sul', 'Rondônia', 'Roraima', 'Santa Catarina', 'São Paulo', 'Sergipe', 'Tocantins'
  ],
  'Mexico': [
    'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua',
    'Coahuila', 'Colima', 'Durango', 'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'México',
    'Mexico City', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro',
    'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala',
    'Veracruz', 'Yucatán', 'Zacatecas'
  ],
  'Spain': [
    'Andalusia', 'Aragon', 'Asturias', 'Balearic Islands', 'Basque Country', 'Canary Islands',
    'Cantabria', 'Castile and León', 'Castile-La Mancha', 'Catalonia', 'Ceuta', 'Extremadura',
    'Galicia', 'La Rioja', 'Madrid', 'Melilla', 'Murcia', 'Navarre', 'Valencia'
  ],
  'Italy': [
    'Abruzzo', 'Aosta Valley', 'Apulia', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna',
    'Friuli Venezia Giulia', 'Lazio', 'Liguria', 'Lombardy', 'Marche', 'Molise', 'Piedmont',
    'Sardinia', 'Sicily', 'Trentino-South Tyrol', 'Tuscany', 'Umbria', 'Veneto'
  ]
}

function AccountPageContent() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  // Local testing only: /account?tab=orders&testRenewal=1 on `npm run dev` enables a
  // Server Installation order's Pay Now before 1 April, to try the renewal flow.
  // Never active in a production build, so customers can't renew early.
  const allowEarlyRenewalTest = process.env.NODE_ENV !== 'production' && searchParams.get('testRenewal') === '1'
  const [, setIsDeleting] = useState(false)
  const [userData, setUserData] = useState<UserData | null>(null)
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState(() => {
    // Check URL param for initial tab
    const tabParam = searchParams.get('tab')
    return tabParam && ['profile', 'billing', 'orders'].includes(tabParam)
      ? tabParam
      : 'profile'
  })

  // Check if coming from pricing page with a plan selected
  const paymentType = searchParams.get('paymentType')
  const planPrice = searchParams.get('planPrice')

  // Subscription state
  interface SubscriptionData {
    id: string
    plan_type: string
    status: string
    created_at: string
    current_period_start?: string
    current_period_end?: string
    next_due_date?: string
    address_id?: string
    user_addresses?: {
      id: string
      firm_name: string
      city: string
      label?: string
    }
  }
  const [subscriptions, setSubscriptions] = useState<SubscriptionData[]>([])
  const [_loadingSubscription, setLoadingSubscription] = useState(false)

  const [currentProfilePhotoUrl, setCurrentProfilePhotoUrl] = useState<string | null>(null)
  const [referralInfo, setReferralInfo] = useState<ReferralInfo | null>(null)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([])
  const [loadingAddresses, setLoadingAddresses] = useState(false)
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [purchasedAddressIds, setPurchasedAddressIds] = useState<string[]>([])
  const [addressPaymentStatus, setAddressPaymentStatus] = useState<AddressPaymentStatus[]>([])
  const [selectedLocationTab, setSelectedLocationTab] = useState<string>('')
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)
  const [_expandedAddresses, setExpandedAddresses] = useState<string[]>([])

  // Pagination state for all tabs (pagination shows when entries exceed this limit)
  const ITEMS_PER_PAGE = 10
  const [orderHistoryPage, setOrderHistoryPage] = useState(1)
  const [billingAddressPage, setBillingAddressPage] = useState<Record<string, number>>({}) // Per-location pagination
  // Agreement document state
  const [agreementStatus, setAgreementStatus] = useState<AgreementStatus | null>(null)
  const [isLoadingAgreement, setIsLoadingAgreement] = useState(false)
  const [isUploadingAgreement, setIsUploadingAgreement] = useState(false)
  const [signingMethod, setSigningMethod] = useState<'digital' | 'manual' | null>(null)
  const agreementFileInputRef = useRef<HTMLInputElement>(null)
  const agreementPlanVariant = resolveAgreementPlanVariant(userData?.orderHistory, paymentType)
  const agreementPlanLabel = agreementPlanVariant === 'annual' ? 'Annual' : 'Year'

  // Handle tab change - update both state and URL
  const handleTabChange = (value: string) => {
    setActiveTab(value)
    // Reset pagination when switching tabs
    if (value === 'orders') {
      setOrderHistoryPage(1)
    } else if (value === 'billing') {
      setBillingAddressPage({}) // Reset all location pages
    }
    // Update URL without full page reload
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', value)
    router.replace(`/account?${params.toString()}`, { scroll: false })
  }

  // Check if user is a student (students use Full Name instead of Firm Name)
  // Role may be 'student' at runtime even though TS type is narrower
  const userRole = session?.user?.role as string | undefined
  const isStudent = userRole === 'student' || userRole === 'Student'

  // Billing form state
  const [isSavingBilling, setIsSavingBilling] = useState(false)
  const [billingForm, setBillingForm] = useState({
    firmName: '',
    gstNo: '',
    address: '',
    city: '',
    country: 'India',
    state: '',
    postcode: ''
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (session?.user?.email) {
      fetchUserData()
      fetchProfilePhoto()
      fetchReferralInfo()
      fetchSavedAddresses()
      fetchAgreementStatus()
      fetchSubscription()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.email])

  // Fetch subscription data
  const fetchSubscription = async () => {
    setLoadingSubscription(true)
    try {
      const response = await fetch('/api/subscriptions/status')
      const data = await response.json()

      if (data.subscriptions && data.subscriptions.length > 0) {
        setSubscriptions(data.subscriptions)
      }
    } catch (error) {
      console.error('Error fetching subscription:', error)
    } finally {
      setLoadingSubscription(false)
    }
  }

  const fetchSavedAddresses = async () => {
    setLoadingAddresses(true)
    try {
      const response = await fetch('/api/user/addresses')
      const result = await response.json()

      if (result.success && result.addresses) {
        setSavedAddresses(result.addresses)
        // Show form automatically if no addresses exist
        if (result.addresses.length === 0) {
          setShowAddressForm(true)
        }
      }

      // Fetch purchased address IDs
      const purchasedResponse = await fetch('/api/user/purchased-addresses')
      const purchasedResult = await purchasedResponse.json()
      if (purchasedResult.success && purchasedResult.purchasedAddressIds) {
        setPurchasedAddressIds(purchasedResult.purchasedAddressIds)
      }

      // Fetch address payment status (for two-stage payment tracking)
      const paymentStatusResponse = await fetch('/api/user/address-payment-status')
      const paymentStatusResult = await paymentStatusResponse.json()
      if (paymentStatusResult.success && paymentStatusResult.addressPaymentStatus) {
        setAddressPaymentStatus(paymentStatusResult.addressPaymentStatus)
      }
    } catch (error) {
      console.error('Error fetching addresses:', error)
    } finally {
      setLoadingAddresses(false)
    }
  }

  // Helper function to get payment status for an address
  const getAddressPaymentStatus = (addressId: string): AddressPaymentStatus | undefined => {
    return addressPaymentStatus.find(status => status.addressId === addressId)
  }

  // Helper function to get subscription for an address
  const getAddressSubscription = (addressId: string): SubscriptionData | undefined => {
    return subscriptions.find(sub => sub.address_id === addressId)
  }

  // Helper function to format next due date
  const _formatNextDueDate = (dateStr: string | undefined): string => {
    if (!dateStr) return 'N/A'
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return 'N/A'
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  // Helper function to check if due date is past
  const isDueDatePast = (dateStr: string | undefined): boolean => {
    if (!dateStr) return false
    const dueDate = new Date(dateStr)
    return dueDate < new Date()
  }

  // Helper function to group orders by location
  const groupOrdersByLocation = (orders: OrderHistory[]): Record<string, OrderHistory[]> => {
    return orders.reduce((groups, order) => {
      // Use location, then firmName as fallback, then 'Other' as last resort
      const location = order.location || order.firmName || 'Other'
      if (!groups[location]) {
        groups[location] = []
      }
      groups[location].push(order)
      return groups
    }, {} as Record<string, OrderHistory[]>)
  }

  const _handleDeleteAddress = async (addressId: string) => {
    if (!confirm('Are you sure you want to delete this address?')) {
      return
    }

    try {
      const response = await fetch(`/api/user/addresses/${addressId}`, {
        method: 'DELETE'
      })

      const result = await response.json()

      if (result.success) {
        toast.success('Address deleted successfully')
        await fetchSavedAddresses()
      } else {
        toast.error(result.error || 'Failed to delete address')
      }
    } catch (error) {
      console.error('Error deleting address:', error)
      toast.error('An error occurred while deleting address')
    }
  }

  const handleEditAddress = (address: SavedAddress) => {
    // Load address data into form - use label as city if available for consistency
    // For students, the input value is stored in full_name; for professionals, in firm_name
    // Fallback handles old data where students had their name in firm_name
    setBillingForm({
      firmName: address.firm_name || address.full_name,
      gstNo: address.gst_no || '',
      address: address.address,
      city: address.label || address.city,
      country: address.country,
      state: address.state,
      postcode: address.postcode
    })
    setEditingAddressId(address.id)
    setShowAddressForm(true)
  }

  const fetchProfilePhoto = async () => {
    if (!session?.user?.id) return

    try {
      const response = await fetch('/api/user/profile-photo')
      if (response.ok) {
        const data = await response.json()
        setCurrentProfilePhotoUrl(data.photoUrl)
      }
    } catch (error) {
      console.error('Error fetching profile photo:', error)
    }
  }

  const fetchUserData = async () => {
    try {
      setIsLoadingData(true)
      const response = await fetch(`/api/user/data?t=${Date.now()}`, { cache: 'no-store' })
      const result = await response.json()

      if (result.success) {
        setUserData(result.data)
      }
    } catch (error) {
      console.error('Error fetching user data:', error)
    } finally {
      setIsLoadingData(false)
    }
  }

  const fetchReferralInfo = async () => {
    try {
      const response = await fetch('/api/user/referral-info')
      const result = await response.json()

      if (result.hasReferral) {
        setReferralInfo(result.referralInfo)
      }
    } catch (error) {
      console.error('Error fetching referral info:', error)
    }
  }

  const fetchAgreementStatus = async () => {
    setIsLoadingAgreement(true)
    try {
      const response = await fetch('/api/user/agreement')
      const result = await response.json()

      if (result.success) {
        setAgreementStatus(result.data)
        // Restore the signing method if user has already downloaded
        if (result.data.signingMethod) {
          setSigningMethod(result.data.signingMethod)
        }
      }
    } catch (error) {
      console.error('Error fetching agreement status:', error)
    } finally {
      setIsLoadingAgreement(false)
    }
  }

  const handleAgreementDownload = async () => {
    if (!signingMethod) {
      toast.error('Please select a signing method first')
      return
    }

    try {
      const selectedDocument = getAgreementDocumentForPlan(signingMethod, agreementPlanVariant)
      const legacyDocument = getLegacyAgreementDocument(signingMethod)
      let documentToDownload = selectedDocument

      // Record the download action with signing method
      await fetch('/api/user/agreement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'download',
          signingMethod,
          planVariant: agreementPlanVariant
        })
      })

      // Fall back to legacy filename if the new plan-specific file is not available yet.
      try {
        const checkResponse = await fetch(selectedDocument.path, { method: 'HEAD' })
        if (!checkResponse.ok) {
          documentToDownload = legacyDocument
        }
      } catch {
        documentToDownload = legacyDocument
      }

      // Trigger the actual download
      const link = document.createElement('a')
      link.href = documentToDownload.path
      link.download = documentToDownload.name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      // Refresh agreement status
      await fetchAgreementStatus()
      toast.success('Agreement downloaded successfully!')
    } catch (error) {
      console.error('Error downloading agreement:', error)
      toast.error('Failed to download agreement. Please try again.')
    }
  }

  const handleAgreementUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file only')
      return
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB')
      return
    }

    setIsUploadingAgreement(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('signingMethod', signingMethod || 'manual')

      const response = await fetch('/api/user/agreement', {
        method: 'POST',
        body: formData
      })

      const result = await response.json()

      if (result.success) {
        await fetchAgreementStatus()
        toast.success('Signed agreement uploaded successfully!')
      } else {
        if (result.code === 'DOWNLOAD_REQUIRED') {
          toast.error('Please download the agreement first before uploading')
        } else {
          toast.error(result.error || 'Failed to upload agreement')
        }
      }
    } catch (error) {
      console.error('Error uploading agreement:', error)
      toast.error('Failed to upload agreement. Please try again.')
    } finally {
      setIsUploadingAgreement(false)
      // Reset the input
      if (agreementFileInputRef.current) {
        agreementFileInputRef.current.value = ''
      }
    }
  }

  const handleFinalDownload = async () => {
    try {
      // Record the final download action
      await fetch('/api/user/agreement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'final_download' })
      })

      // Download the company-signed document
      const response = await fetch('/api/user/agreement/download-company-signed')
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'PowerCA_Agreement_Company_Signed.pdf'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)

        await fetchAgreementStatus()
        toast.success('Company-signed agreement downloaded successfully!')
      } else {
        toast.error('Failed to download company-signed agreement.')
      }
    } catch (error) {
      console.error('Error downloading company-signed agreement:', error)
      toast.error('Failed to download agreement. Please try again.')
    }
  }

  const handleProfilePhotoUpdate = (newUrl: string) => {
    setCurrentProfilePhotoUrl(newUrl)
  }

  const handleProfilePhotoDelete = () => {
    setCurrentProfilePhotoUrl(null)
  }

  const _handleDeleteAccount = async () => {
    setIsDeleting(true)
    try {
      const response = await fetch('/api/user/delete', {
        method: 'DELETE',
      })

      const result = await response.json()

      if (result.success) {
        await signOut({ callbackUrl: '/' })
      } else {
        throw new Error(result.error || 'Failed to delete account')
      }
    } catch (error) {
      console.error('Error deleting account:', error)
      alert('Failed to delete account. Please try again or contact support.')
      setIsDeleting(false)
    }
  }

  const handleBillingFormChange = (field: string, value: string) => {
    // Reset state when country changes
    if (field === 'country') {
      setBillingForm(prev => ({ ...prev, [field]: value, state: '' }))
    } else {
      setBillingForm(prev => ({ ...prev, [field]: value }))
    }
  }

  // Normalize city/location when user leaves the field
  const handleLocationBlur = () => {
    const normalized = normalizeLocation(billingForm.city)
    if (normalized !== billingForm.city) {
      setBillingForm(prev => ({ ...prev, city: normalized }))
    }
  }

  const handleSaveBillingAddress = async () => {
    // Normalize city/location before validation and saving
    const normalizedCity = normalizeLocation(billingForm.city)

    // Validate required fields
    if (!billingForm.firmName || !billingForm.address || !normalizedCity || !billingForm.country || !billingForm.state || !billingForm.postcode) {
      toast.error('Please fill all required fields')
      return
    }

    setIsSavingBilling(true)
    try {
      const isEditing = !!editingAddressId
      const url = isEditing
        ? `/api/user/addresses/${editingAddressId}`
        : '/api/user/addresses'

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: isStudent ? billingForm.firmName : (session?.user?.name || ''),
          firm_name: isStudent ? '' : billingForm.firmName,
          gst_no: billingForm.gstNo || null,
          address: billingForm.address,
          city: normalizedCity,
          state: billingForm.state,
          postcode: billingForm.postcode,
          country: billingForm.country,
          phone: session?.user?.phone || '',
          email: session?.user?.email || '',
          is_default: false,
          is_student: isStudent,
          label: normalizedCity
        }),
      })

      const result = await response.json()

      if (result.success) {
        toast.success(isEditing ? 'Address updated successfully!' : 'Billing address saved successfully!')

        // For new addresses, redirect to pricing page so user can select a subscription plan
        // Only redirect to checkout if a specific plan is already selected (paymentType exists)
        if (!isEditing && result.address?.id) {
          if (paymentType && planPrice) {
            // If coming from pricing page with a plan already selected, go to checkout
            const checkoutUrl = `/checkout?addressId=${result.address.id}&planType=${paymentType}&planPrice=${planPrice}`
            router.push(checkoutUrl)
            return
          } else {
            // First time user - redirect to pricing page to select a plan
            // Store the new address ID so pricing page can pass it to checkout
            sessionStorage.setItem('pendingAddressId', result.address.id)
            localStorage.setItem('pendingAddressId', result.address.id)
            toast.success('Now select your subscription plan!')
            router.push('/pricing')
            return
          }
        }

        // Stay on the page for both new addresses and edits
        // Store the address ID and location before resetting
        const addressId = isEditing ? editingAddressId : result.address?.id
        const addressLocation = normalizedCity

        // Fetch updated addresses list
        await fetchSavedAddresses()

        // Reset form
        setBillingForm({
          firmName: '',
          gstNo: '',
          address: '',
          city: '',
          country: 'India',
          state: '',
          postcode: ''
        })

        // Hide form
        setShowAddressForm(false)
        setEditingAddressId(null)

        // Set the current location tab to the address's location
        if (addressLocation) {
          setSelectedLocationTab(addressLocation)
        }

        // Expand the address accordion to show it's been created/updated
        if (addressId) {
          setExpandedAddresses(prev =>
            prev.includes(addressId) ? prev : [...prev, addressId]
          )
        }
      } else {
        if (result.error === 'DUPLICATE_ADDRESS') {
          toast.error(
            isStudent
              ? 'An address with the same name and location already exists'
              : 'An address with the same firm name and location already exists'
          )
        } else {
          toast.error(result.error || 'Failed to save billing address')
        }
      }
    } catch (error) {
      console.error('Error saving billing address:', error)
      toast.error('An error occurred. Please try again.')
    } finally {
      setIsSavingBilling(false)
    }
  }

  const handleDownloadInvoice = async (invoiceNumber: string, planType?: string) => {
    try {
      const response = await fetch(`/api/invoice/download/${invoiceNumber}?regenerate=true`)

      if (!response.ok) {
        throw new Error('Failed to download invoice')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = receiptFileName(invoiceNumber, planType)
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Failed to download invoice:', error)
      alert('Failed to download invoice. Please try again or contact support.')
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
    if (!dateStr) return 'N/A'
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return 'N/A'
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  // Pagination component
  const PaginationControls = ({
    currentPage,
    totalPages,
    onPageChange,
    totalItems,
    itemsPerPage
  }: {
    currentPage: number
    totalPages: number
    onPageChange: (page: number) => void
    totalItems: number
    itemsPerPage: number
  }) => {
    if (totalPages <= 1) return null

    const startItem = (currentPage - 1) * itemsPerPage + 1
    const endItem = Math.min(currentPage * itemsPerPage, totalItems)

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t border-gray-200">
        <p className="text-sm text-gray-600">
          Showing <span className="font-medium">{startItem}</span> to <span className="font-medium">{endItem}</span> of <span className="font-medium">{totalItems}</span> entries
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="h-8 px-3 text-sm"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
              // Show first, last, current, and adjacent pages
              const showPage = page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1
              const showEllipsis = page === 2 && currentPage > 3 || page === totalPages - 1 && currentPage < totalPages - 2

              if (showEllipsis && !showPage) {
                return <span key={page} className="px-1 text-gray-400">...</span>
              }

              if (!showPage) return null

              return (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => onPageChange(page)}
                  className={`h-8 w-8 p-0 text-sm ${
                    currentPage === page
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {page}
                </Button>
              )
            })}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="h-8 px-3 text-sm"
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div className="min-h-full flex items-center justify-center bg-gradient-to-b from-blue-50 to-white">
        <div className="text-center">
          <Loader2 className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your account...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }
  return (
    <div className="h-full bg-gray-50">
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        orientation="vertical"
        className="grid h-full w-full gap-0 grid-rows-[auto_minmax(0,1fr)] lg:grid-rows-1 lg:grid-cols-[248px_minmax(0,1fr)]"
      >
        {/* Sidebar navigation */}
        <AccountSidebar
          sectionLabel="Account"
          items={[
            { tab: 'profile', label: 'My details', icon: User },
            { tab: 'billing', label: 'Billing', icon: MapPin },
            { tab: 'orders', label: 'Orders', icon: ShoppingBag, badge: userData?.totalOrders ?? 0 },
          ]}
        />

        <div className="min-w-0 min-h-0 overflow-y-auto space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

          {/* Profile card: cover, avatar, identity and stats */}
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="relative h-24 sm:h-28 w-full bg-[linear-gradient(115deg,#dbe8ff_0%,#eef1ff_30%,#fde4d0_68%,#f9c9a3_100%)]">
              <Image
                src="/images/hero-mosaic-bg.jpg"
                alt=""
                fill
                priority
                className="object-cover opacity-25 mix-blend-multiply"
                sizes="(max-width: 1280px) 100vw, 1060px"
              />
            </div>

            <div className="px-5 sm:px-8 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
                <div className="-mt-12 sm:-mt-14 shrink-0">
                  <ProfilePhotoUpload
                    currentPhotoUrl={currentProfilePhotoUrl}
                    onPhotoUpdate={handleProfilePhotoUpdate}
                    onPhotoDelete={handleProfilePhotoDelete}
                    size="md"
                    editable={true}
                    compact
                  />
                </div>

                <div className="min-w-0 flex-1 sm:pt-3">
                  <h1 className="flex items-center gap-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-[#001525]">
                    <span className="truncate">{session.user?.name || 'Welcome'}</span>
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#155dfc]" aria-label="Verified" />
                  </h1>
                  {(session.user?.firmName || userData?.billingAddress?.firmName) && (
                    <p className="mt-0.5 truncate text-sm font-medium text-gray-600">
                      {session.user?.firmName || userData?.billingAddress?.firmName}
                    </p>
                  )}
                </div>

                <div className="shrink-0 sm:pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPasswordDialogOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-full border-gray-200 bg-white hover:bg-gray-50 px-6 py-5 text-sm font-medium text-[#001525] shadow-[0_1px_2px_rgba(16,24,40,0.06)] transition-colors duration-200 hover:text-[#001525]"
                  >
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    Change password
                  </Button>
                </div>
              </div>

              <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
                <DialogContent className="sm:max-w-[480px] gap-6 rounded-3xl p-7 sm:p-8">
                  <DialogHeader>
                    <DialogTitle className="text-lg font-semibold text-[#001525]">Change password</DialogTitle>
                    <DialogDescription className="text-sm text-gray-500">
                      Enter your current password, then choose a new one.
                    </DialogDescription>
                  </DialogHeader>
                  <ChangePasswordForm onDone={() => setPasswordDialogOpen(false)} />
                </DialogContent>
              </Dialog>

              {/* Stats - centred value over label, hairline dividers */}
              <dl className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-4 border-t border-gray-100 pt-4">
                {[
                  { label: 'Account status', value: 'Active' },
                  { label: 'Role', value: session.user?.role ? session.user.role.charAt(0).toUpperCase() + session.user.role.slice(1) : 'User' },
                  { label: 'Total orders', value: String(userData?.totalOrders ?? 0) },
                  { label: 'Mobile', value: session.user?.phone || userData?.billingAddress?.phone || '—' },
                  { label: 'Email', value: session.user?.email || '—' },
                ].map((stat, i) => (
                  <div
                    key={stat.label}
                    className={`flex min-w-0 flex-col-reverse items-center px-3 text-center ${i > 0 ? 'lg:border-l lg:border-gray-200' : ''}`}
                  >
                    <dt className="mt-0.5 text-sm text-gray-500">{stat.label}</dt>
                    <dd title={stat.value} className="truncate max-w-full text-base font-semibold text-[#001525] tabular-nums">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <div className="w-full min-w-0">
            {/* Profile Tab */}
            <TabsContent value="profile" className="mt-0 space-y-4">
            {/* Affiliate Referral Info - Only show if pending */}
            {referralInfo && referralInfo.status === 'pending' && (
              <div className="py-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                  <Package className="h-4 w-4" />
                  Affiliate Referral Information
                </h3>
                <p className="text-xs text-gray-500 mb-2">
                  You were referred by an affiliate partner. Complete your payment to activate your account!
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
                  <div className="flex items-center gap-4 text-xs text-gray-700 mb-1.5">
                    <div>
                      <span className="text-gray-600">Customer ID:</span>{' '}
                      <span className="font-semibold text-gray-900">{referralInfo.customerId}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Referral Code:</span>{' '}
                      <span className="font-semibold text-gray-900">{referralInfo.referralCode}</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    <span>This information will be hidden once your payment is completed</span>
                  </p>
                </div>
              </div>
            )}

            <Card className="border border-gray-200 bg-white shadow-sm rounded-2xl overflow-hidden p-0 py-0 gap-0 min-w-0">
              <CardHeader className="border-b border-gray-200 bg-white px-5 sm:px-7 py-4 sm:py-5">
                <CardTitle className="text-base sm:text-lg font-semibold text-[#001525]">Account information</CardTitle>
                <CardDescription className="text-sm text-gray-500">Your personal details and account information</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 px-5 sm:px-7">
                {/* Account fields - login card form style */}
                <div className="-mx-5 sm:-mx-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 bg-gray-50/60 px-5 sm:px-7 pt-5 sm:pt-6 pb-6 sm:pb-7">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-[15px] font-medium text-[#001525]">
                      Full name
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="name"
                        value={session.user?.name || 'Not provided'}
                        readOnly
                        className="h-12 md:h-12 pl-10 pr-10 rounded-xl border-gray-200 bg-gray-50 text-sm text-gray-500 placeholder:text-gray-400 focus-visible:ring-0 cursor-not-allowed select-none"
                        tabIndex={-1}
                        aria-readonly="true"
                      />
                      <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    </div>
                    <p className="text-xs text-gray-400">This is displayed on your profile</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-[15px] font-medium text-[#001525]">
                      Email address
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="email"
                        value={session.user?.email || 'Not provided'}
                        readOnly
                        className="h-12 md:h-12 pl-10 pr-10 rounded-xl border-gray-200 bg-gray-50 text-sm text-gray-500 placeholder:text-gray-400 focus-visible:ring-0 cursor-not-allowed select-none"
                        tabIndex={-1}
                        aria-readonly="true"
                      />
                      <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    </div>
                    <p className="text-xs text-gray-400">Used to sign in and receive invoices</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-[15px] font-medium text-[#001525]">
                      Phone number
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="phone"
                        value={session.user?.phone || userData?.billingAddress?.phone || 'Not provided'}
                        readOnly
                        className="h-12 md:h-12 pl-10 pr-10 rounded-xl border-gray-200 bg-gray-50 text-sm text-gray-500 placeholder:text-gray-400 focus-visible:ring-0 cursor-not-allowed select-none"
                        tabIndex={-1}
                        aria-readonly="true"
                      />
                      <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    </div>
                    <p className="text-xs text-gray-400">For account and support contact</p>
                  </div>
                </div>

                {/* Pricing Agreement Section - affiliate register form style */}
                <div className="-mx-5 sm:-mx-7 border-t border-gray-200">
                  <div className="border-b border-gray-200 px-5 sm:px-7 py-4 sm:py-5">
                    <h3 className="text-base sm:text-lg font-semibold text-[#001525]">
                      Pricing Agreement
                    </h3>
                    <p className="text-sm text-gray-500">
                      Download, sign and upload your pricing agreement document
                    </p>
                  </div>

                  {isLoadingAgreement ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-[#001525] mr-2" />
                      <span className="text-sm text-gray-600">Loading agreement status...</span>
                    </div>
                  ) : (
                    <div>
                      {/* Progress Steps */}
                      <div className="border-b border-gray-100 bg-gray-50/60 px-6 py-5 sm:px-8">
                        <div className="mx-auto flex max-w-2xl items-start justify-between">
                          {[
                            { title: 'Download', icon: Download, done: !!agreementStatus?.hasDownloaded },
                            { title: 'Upload', icon: Upload, done: !!agreementStatus?.hasUploaded },
                            {
                              title: agreementStatus?.hasCompanySigned ? 'Approved' : 'Approval',
                              icon: Building2,
                              done: !!agreementStatus?.hasCompanySigned,
                            },
                            { title: 'Completed', icon: CheckCircle2, done: !!agreementStatus?.hasCompanySigned },
                          ].map((step, index, steps) => {
                            const isCurrent = !step.done && steps.slice(0, index).every((s) => s.done)
                            return (
                              <div key={step.title} className="flex flex-1 items-start last:flex-none">
                                <div className="flex flex-col items-center">
                                  <div
                                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-300 ${
                                      step.done
                                        ? 'bg-emerald-500 text-white'
                                        : isCurrent
                                        ? 'bg-[#001525] text-white'
                                        : 'border border-gray-200 bg-white text-gray-300'
                                    }`}
                                  >
                                    {step.done ? <CheckCircle2 className="h-4 w-4" /> : <step.icon className="h-4 w-4" />}
                                  </div>
                                  <div className="mt-2.5 text-center">
                                    <p
                                      className={`whitespace-nowrap text-[11px] sm:text-xs font-medium leading-tight ${
                                        step.done || isCurrent ? 'text-[#001525]' : 'text-gray-400'
                                      }`}
                                    >
                                      {step.title}
                                    </p>
                                  </div>
                                </div>

                                {index < steps.length - 1 && (
                                  <div
                                    className={`mx-2 mt-5 h-px flex-1 transition-colors duration-300 sm:mx-4 ${
                                      step.done ? 'bg-emerald-500' : 'bg-gray-200'
                                    }`}
                                  />
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      <div className="px-5 pt-6 pb-2 sm:px-7">

                      {/* Step Content */}
                      {!agreementStatus?.hasDownloaded ? (
                        /* Step 1 Content: Choose & Download */
                        <div className="mx-auto max-w-xl">
                          <div className="mb-5 flex items-center justify-center gap-2">
                            <span className="text-sm text-gray-500">Agreement type</span>
                            <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-[#001525]">
                              {agreementPlanLabel}
                            </span>
                          </div>

                          <fieldset>
                            <legend className="sr-only">Choose how you want to sign</legend>
                            <div className="grid gap-3 sm:grid-cols-2">
                              {[
                                {
                                  value: 'digital' as const,
                                  title: 'Digital Signature',
                                  description: 'Use DSC token to sign digitally',
                                  icon: Pencil,
                                },
                                {
                                  value: 'manual' as const,
                                  title: 'Manual Signature',
                                  description: 'Print, sign & scan as PDF',
                                  icon: Upload,
                                },
                              ].map((option) => {
                                const isSelected = signingMethod === option.value
                                return (
                                  <label
                                    key={option.value}
                                    className={`relative flex cursor-pointer gap-3 rounded-xl border p-4 text-left transition-all ${
                                      isSelected
                                        ? 'border-[#001525] bg-white ring-2 ring-[#001525]/10'
                                        : 'border-gray-200 bg-white hover:border-gray-300'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name="signing-method"
                                      value={option.value}
                                      checked={isSelected}
                                      onChange={() => setSigningMethod(option.value)}
                                      className="sr-only"
                                    />
                                    <span
                                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                        isSelected ? 'bg-[#001525] text-white' : 'bg-gray-100 text-gray-500'
                                      }`}
                                    >
                                      <option.icon className="h-4 w-4" />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block text-sm font-medium text-[#001525]">{option.title}</span>
                                      <span className="mt-0.5 block text-xs text-gray-500">{option.description}</span>
                                    </span>
                                    {/* Radio dot, so the choice reads as a radio group */}
                                    <span
                                      aria-hidden="true"
                                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                        isSelected ? 'border-[#001525]' : 'border-gray-300'
                                      }`}
                                    >
                                      {isSelected && <span className="h-2 w-2 rounded-full bg-[#001525]" />}
                                    </span>
                                  </label>
                                )
                              })}
                            </div>
                          </fieldset>

                          {/* Download Button */}
                          <div className="mt-6 flex justify-center">
                            <Button
                              onClick={handleAgreementDownload}
                              disabled={!signingMethod}
                              className="h-12 md:h-12 w-auto rounded-full px-8 has-[>svg]:px-8 text-sm font-medium transition-colors bg-[#001525] text-white hover:bg-[#00223a] disabled:bg-gray-200 disabled:text-gray-400"
                            >
                              <Download className="w-4 h-4 mr-2" />
                              Download Agreement
                            </Button>
                          </div>

                          {!signingMethod && (
                            <p className="mt-3 text-center text-xs text-gray-400">
                              Select a signing method to continue
                            </p>
                          )}

                          <div className="h-6 sm:h-8" />
                        </div>
                      ) : !agreementStatus?.hasUploaded ? (
                        /* Step 2 Content: Upload signed document */
                        <div>
                          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 max-w-md mx-auto">
                            <div
                              className="flex flex-col items-center justify-center h-[100px] border-2 border-dashed border-gray-300 rounded-lg bg-white hover:border-purple-400 transition-colors cursor-pointer"
                              onClick={() => agreementFileInputRef.current?.click()}
                            >
                              <Upload className="w-8 h-8 text-gray-400 mb-2" />
                              <p className="text-xs text-gray-600">Click to upload signed document</p>
                              <p className="text-[10px] text-gray-400">PDF only, max 5MB</p>
                            </div>
                            <input
                              ref={agreementFileInputRef}
                              type="file"
                              accept="application/pdf"
                              onChange={handleAgreementUpload}
                              className="hidden"
                              id="agreement-upload"
                            />
                            <Button
                              onClick={() => agreementFileInputRef.current?.click()}
                              disabled={isUploadingAgreement}
                              className={`w-full mt-3 ${
                                signingMethod === 'digital'
                                  ? 'bg-purple-600 hover:bg-purple-700'
                                  : 'bg-blue-600 hover:bg-blue-700'
                              } text-white`}
                              size="sm"
                            >
                              {isUploadingAgreement ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Uploading...
                                </>
                              ) : (
                                <>
                                  <Upload className="w-4 h-4 mr-2" />
                                  Select PDF File
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      ) : !agreementStatus?.hasCompanySigned ? (
                        /* Step 3 Content: Waiting for company to sign */
                        <div className="text-center">
                          <div className="inline-flex items-center gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200">
                            <Clock className="w-6 h-6 text-blue-600" />
                            <div className="text-left">
                              <p className="font-semibold text-blue-800">Waiting for Company Signature</p>
                              <p className="text-sm text-blue-700">
                                Your signed document has been submitted. The company will review and sign it.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Step 4 Content: Completed with download */
                        <div className="text-center">
                          <div className="inline-flex items-center gap-3 p-4 rounded-lg bg-green-100 border border-green-300 mb-4">
                            <CheckCircle2 className="w-6 h-6 text-green-600" />
                            <div className="text-left">
                              <p className="font-semibold text-green-800">Agreement Completed</p>
                              <p className="text-sm text-green-700">
                                Approved on {formatDate(agreementStatus.companySignedAt || '')}
                              </p>
                            </div>
                          </div>
                          <div>
                            <Button
                              onClick={handleFinalDownload}
                              className="px-8 bg-blue-600 hover:bg-blue-700 text-white"
                            >
                              <Download className="w-4 h-4 mr-2" />
                              Download Agreement
                            </Button>
                          </div>
                        </div>
                      )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Billing Address Tab */}
          <TabsContent value="billing">
            <style jsx global>{`
              .billing-form input::placeholder,
              .billing-form textarea::placeholder {
                color: #9ca3af;
                opacity: 1;
              }
            `}</style>

            {/* Show selected plan banner when coming from pricing page */}
            {paymentType && planPrice && (
              <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                    <CreditCard className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-blue-900">
                      Selected Plan: {paymentType === 'annual' ? 'Annual License' : paymentType === 'onetime' ? '2 Years Pack' : paymentType === 'server' ? 'Server Installation & Configuration' : 'Subscription'}
                    </p>
                    <p className="text-sm text-blue-700">
                      ₹{parseInt(planPrice).toLocaleString()} {paymentType === 'annual' ? '/user/year' : paymentType === 'onetime' ? '/user/2 years' : paymentType === 'server' ? 'one time' : ''}
                    </p>
                  </div>
                  <div className="text-sm text-blue-600">
                    Select an address below to continue
                  </div>
                </div>
              </div>
            )}

            <div className={`grid gap-6 ${savedAddresses.length === 0 ? 'grid-cols-1' : showAddressForm ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
              {/* Left Column - Saved Addresses (only show if user has addresses) */}
              {savedAddresses.length > 0 && (
              <Card className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden p-0 py-0 gap-0 h-fit">
                <CardHeader className="border-b border-gray-200 bg-white px-5 sm:px-7 py-4 sm:py-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-semibold text-[#001525]">
                        Saved Billing Addresses
                      </CardTitle>
                      <CardDescription className="text-sm text-gray-500">Your saved billing addresses for purchases</CardDescription>
                    </div>
                    <Button
                      onClick={() => {
                        setShowAddressForm(true)
                        setEditingAddressId(null)
                        setBillingForm({
                          firmName: '',
                          gstNo: '',
                          address: '',
                          city: '',
                          country: 'India',
                          state: '',
                          postcode: ''
                        })
                      }}
                      size="sm"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] hover:bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)] hover:text-white shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      Add Billing Address
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="bg-gray-50/60 px-5 sm:px-7 py-5 sm:py-6">
                  {loadingAddresses ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-600 mr-2" />
                      <span className="text-gray-600">Loading addresses...</span>
                    </div>
                  ) : savedAddresses.length > 0 ? (
                    <div className="space-y-2">
                      {/* Location Tabs - One tab per unique location */}
                      {(() => {
                        // Get unique locations
                        const uniqueLocations = [...new Set(savedAddresses.map(addr => addr.label || addr.city))]

                        // Find the first location with "Not Ordered" addresses
                        const firstNotOrderedLocation = uniqueLocations.find(location => {
                          return savedAddresses.some(
                            a => (a.label || a.city) === location && !purchasedAddressIds.includes(a.id)
                          )
                        })

                        // Default to first location with "Not Ordered", or first location if all are ordered
                        const currentLocation = selectedLocationTab || firstNotOrderedLocation || uniqueLocations[0]

                        return (
                          <>
                            <div className="max-w-full overflow-x-auto">
                              <div className="inline-flex gap-1 rounded-full border border-gray-200 bg-white p-1 shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
                              {uniqueLocations.map((location) => {
                                const isSelected = currentLocation === location
                                const count = savedAddresses.filter(a => (a.label || a.city) === location).length
                                return (
                                  <button
                                    key={location}
                                    type="button"
                                    onClick={() => setSelectedLocationTab(location)}
                                    aria-pressed={isSelected}
                                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all ${
                                      isSelected
                                        ? 'bg-[#155dfc] text-white shadow-[0_6px_16px_-8px_rgba(21,93,252,0.7)]'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-[#001525]'
                                    }`}
                                  >
                                    <MapPin className="h-4 w-4" />
                                    {location}
                                    <span className={`min-w-[20px] rounded-full px-1.5 text-center text-xs font-semibold leading-5 ${isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                                      {count}
                                    </span>
                                  </button>
                                )
                              })}
                              </div>
                            </div>

                            {/* Show Addresses for Selected Location - Flat card view with pagination */}
                            <div className="space-y-4 mt-4">
                              {(() => {
                                const locationAddresses = savedAddresses.filter(
                                  address => (address.label || address.city) === currentLocation
                                )

                                // Pagination for addresses within this location
                                const currentPageForLocation = billingAddressPage[currentLocation] || 1
                                const totalAddresses = locationAddresses.length
                                const totalPages = Math.ceil(totalAddresses / ITEMS_PER_PAGE)
                                const paginatedAddresses = locationAddresses.slice(
                                  (currentPageForLocation - 1) * ITEMS_PER_PAGE,
                                  currentPageForLocation * ITEMS_PER_PAGE
                                )

                                return (
                                  <>
                                    {paginatedAddresses.map((address) => {
                                  const isBeingEdited = editingAddressId === address.id
                                  const addrPaymentStatus = getAddressPaymentStatus(address.id)
                                  const hasInitialPayment = !!addrPaymentStatus?.initialPaymentDate

                                  // Get plan type from order history — match by addressId first, fallback to location
                                  const addressLocation = address.label || address.city
                                  const addressOrders = userData?.orderHistory?.filter(
                                    order => order.addressId
                                      ? order.addressId === address.id
                                      : order.location === addressLocation
                                  ) || []
                                  const addressPlanType = addressOrders.length > 0 ? addressOrders[0].planType : null

                                  // Get subscription for this address
                                  const addressSubscription = getAddressSubscription(address.id)
                                  const nextDueDate = addressSubscription?.next_due_date
                                  const isOverdue = isDueDatePast(nextDueDate)

                                  const planName =
                                    addressPlanType === 'onetime' ? '2 Years Pack'
                                    : addressPlanType === 'server' ? 'Server Installation & Configuration'
                                    : 'Annual'
                                  const planPriceLabel =
                                    addressPlanType === 'onetime' ? '₹6,000/user/5yrs'
                                    : addressPlanType === 'server' ? '₹10,000 one time'
                                    : '₹1,500/user/yr'
                                  const headingPlan = hasInitialPayment ? addressPlanType : paymentType
                                  const headingName =
                                    headingPlan === 'server' ? 'Server Installation & Configuration'
                                    : headingPlan === 'annual' ? 'Annual License'
                                    : headingPlan === 'onetime' ? '2 Years Pack'
                                    : null
                                  const validUpTo = addressOrders.length > 0 ? addressOrders[0].renewalDate : null
                                  const userCount = addressOrders.length > 0 ? addressOrders[0].userCount : 0

                                  // Validity progress - share of the subscription period still remaining
                                  const DAY_MS = 24 * 60 * 60 * 1000
                                  const periodStart = addressOrders.length > 0 && addressOrders[0].paidAt ? new Date(addressOrders[0].paidAt).getTime() : null
                                  const periodEnd = validUpTo ? new Date(validUpTo).getTime() : null
                                  const daysLeft = periodEnd ? Math.ceil((periodEnd - Date.now()) / DAY_MS) : null
                                  const remainingPct = periodStart && periodEnd && periodEnd > periodStart
                                    ? Math.min(100, Math.max(0, ((periodEnd - Date.now()) / (periodEnd - periodStart)) * 100))
                                    : null
                                  const expiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 30

                                  return (
                                    <div
                                      key={address.id}
                                      className={`overflow-hidden rounded-2xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.12)] transition-all ${
                                        isBeingEdited
                                          ? 'border-[#155dfc] ring-4 ring-[#155dfc]/10'
                                          : 'border-gray-200 hover:border-gray-300'
                                      }`}
                                    >
                                      <div className="p-5 sm:p-6">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                          {/* Identity - firm tile, name with status, then address and GST */}
                                          <div className="flex min-w-0 items-start gap-4">
                                            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${hasInitialPayment ? 'bg-[#155dfc]/[0.08] text-[#155dfc]' : 'bg-gray-100 text-gray-400'}`}>
                                              <Building2 className="h-6 w-6" strokeWidth={1.75} />
                                            </span>
                                            <div className="min-w-0">
                                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                <h3 className="truncate text-lg font-semibold tracking-tight text-[#001525]">
                                                  {address.firm_name || address.full_name}
                                                </h3>
                                                {hasInitialPayment ? (
                                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                                    Active
                                                  </span>
                                                ) : (
                                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-200">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
                                                    Not ordered
                                                  </span>
                                                )}
                                                {/* Plan label only before purchase; once paid the plan shows in the details below */}
                                                {!hasInitialPayment && headingName && (
                                                  <span className="text-xs font-medium text-[#155dfc]">{headingName}</span>
                                                )}
                                              </div>
                                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-gray-500">
                                                <span className="inline-flex min-w-0 items-center gap-1.5">
                                                  <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                                                  <span>{address.address}, {address.city}, {address.state} - {address.postcode}</span>
                                                </span>
                                                {address.gst_no && (
                                                  <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-600">
                                                    GST {address.gst_no}
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          </div>

                                          {/* Actions - only before purchase */}
                                          <div className="flex shrink-0 items-center gap-2">
                                            {!hasInitialPayment && (
                                              <>
                                                <Button
                                                  type="button"
                                                  size="sm"
                                                  variant="outline"
                                                  onClick={() => handleEditAddress(address)}
                                                  className="inline-flex items-center justify-center gap-2 rounded-full border-gray-200 bg-white hover:bg-gray-50 px-6 py-5 text-sm font-medium text-[#001525] shadow-[0_1px_2px_rgba(16,24,40,0.06)] transition-colors duration-200 hover:text-[#001525]"
                                                >
                                                  <Pencil className="h-4 w-4" />
                                                  Edit
                                                </Button>
                                                <Button
                                                  type="button"
                                                  size="sm"
                                                  onClick={() => {
                                                    if (paymentType && planPrice) {
                                                      sessionStorage.setItem('checkoutAddressId', address.id)
                                                      localStorage.setItem('checkoutAddressId', address.id)
                                                      router.push(`/checkout?addressId=${address.id}&planType=${paymentType}&planPrice=${planPrice}`)
                                                    } else {
                                                      sessionStorage.setItem('pendingAddressId', address.id)
                                                      localStorage.setItem('pendingAddressId', address.id)
                                                      router.push('/pricing')
                                                    }
                                                  }}
                                                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#155dfc] hover:bg-[#155dfc] px-6 py-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_10px_24px_-10px_rgba(21,93,252,0.55)] transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_16px_32px_-10px_rgba(21,93,252,0.65)] hover:text-white"
                                                >
                                                  <ShoppingBag className="h-4 w-4" />
                                                  {paymentType ? 'Go to Checkout' : 'Order Now'}
                                                </Button>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      {/* Subscription details - plan, price, users and validity with time remaining */}
                                      {hasInitialPayment && addressPlanType && (
                                        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-gray-100 bg-gray-50/60 px-5 py-5 sm:px-6 lg:grid-cols-[1fr_1fr_0.6fr_1.4fr]">
                                          <div className="min-w-0">
                                            <dt className="text-sm text-gray-500">Plan</dt>
                                            <dd className="mt-1 truncate text-base font-semibold text-[#001525]" title={planName}>{planName}</dd>
                                          </div>
                                          <div className="min-w-0 lg:border-l lg:border-gray-200 lg:pl-6">
                                            <dt className="text-sm text-gray-500">Price</dt>
                                            <dd className="mt-1 truncate text-base font-semibold text-[#001525] tabular-nums">{planPriceLabel}</dd>
                                          </div>
                                          <div className="min-w-0 lg:border-l lg:border-gray-200 lg:pl-6">
                                            <dt className="text-sm text-gray-500">Users</dt>
                                            <dd className="mt-1 text-base font-semibold text-[#001525] tabular-nums">{userCount > 0 ? userCount : '—'}</dd>
                                          </div>
                                          <div className="min-w-0 lg:border-l lg:border-gray-200 lg:pl-6">
                                            <div className="flex items-baseline justify-between gap-3">
                                              <dt className="text-sm text-gray-500">Valid up to</dt>
                                              {daysLeft !== null && (
                                                <span className={`text-xs font-medium ${isOverdue ? 'text-red-600' : expiringSoon ? 'text-amber-600' : 'text-gray-500'}`}>
                                                  {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)} days ago` : daysLeft === 0 ? 'Expires today' : `${daysLeft} days left`}
                                                </span>
                                              )}
                                            </div>
                                            <dd className={`mt-1 truncate text-base font-semibold tabular-nums ${isOverdue ? 'text-red-600' : 'text-[#001525]'}`}>
                                              {validUpTo ? formatDate(validUpTo) : '—'}
                                            </dd>
                                            {remainingPct !== null && (
                                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-valuenow={Math.round(remainingPct)} aria-valuemin={0} aria-valuemax={100} aria-label="Validity remaining">
                                                <div
                                                  className={`h-full rounded-full ${isOverdue ? 'bg-red-500' : expiringSoon ? 'bg-amber-500' : 'bg-[#155dfc]'}`}
                                                  style={{ width: `${remainingPct}%` }}
                                                />
                                              </div>
                                            )}
                                          </div>
                                        </dl>
                                      )}
                                    </div>
                                  )
                                })}
                                    <PaginationControls
                                      currentPage={currentPageForLocation}
                                      totalPages={totalPages}
                                      onPageChange={(page) => {
                                        setBillingAddressPage(prev => ({
                                          ...prev,
                                          [currentLocation]: page
                                        }))
                                      }}
                                      totalItems={totalAddresses}
                                      itemsPerPage={ITEMS_PER_PAGE}
                                    />
                                  </>
                                )
                              })()}
                            </div>
                          </>
                        )
                      })()}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-base text-gray-500 mb-3">No addresses saved yet</p>
                      <p className="text-sm text-gray-400">Add your first billing address to get started</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              )}

              {/* Right Column - Add/Edit Form */}
              {(showAddressForm || savedAddresses.length === 0) && (
              <Card className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden p-0 py-0 gap-0 billing-form h-fit">
                <CardHeader className="border-b border-gray-200 bg-white px-5 sm:px-7 py-4 sm:py-5">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-semibold text-[#001525]">
                      {editingAddressId ? 'Edit Address' : 'New Address'}
                    </CardTitle>
                    <CardDescription className="text-sm text-gray-500">
                      {editingAddressId
                        ? 'Update address details'
                        : 'Enter billing information'
                      }
                    </CardDescription>
                  </div>
                  {savedAddresses.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowAddressForm(false)
                        setEditingAddressId(null)
                        setBillingForm({
                          firmName: '',
                          gstNo: '',
                          address: '',
                          city: '',
                          country: 'India',
                          state: '',
                          postcode: ''
                        })
                      }}
                      className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 h-8 w-8 p-0 rounded-full border border-gray-300 hover:border-gray-400 transition-all font-bold text-lg"
                    >
                      ×
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="bg-gray-50/60 px-5 sm:px-7 py-5 sm:py-6">
                {isLoadingData ? (
                  <div className="flex items-center justify-center py-8 sm:py-12">
                    <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-purple-600" />
                    <span className="ml-3 text-sm sm:text-base text-gray-600">Loading billing information...</span>
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                      {/* Firm Name / Full Name (for students) */}
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-[#001525]">
                          {isStudent ? 'Full Name' : 'Firm Name'} <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            value={billingForm.firmName}
                            onChange={(e) => handleBillingFormChange('firmName', e.target.value)}
                            placeholder={isStudent ? 'Enter your full name' : 'Enter your firm'}
                            className="h-12 md:h-12 rounded-xl border-gray-200 bg-white text-sm text-[#001525] placeholder:text-gray-400 focus:border-[#001525] focus:ring-2 focus:ring-[#001525]/10"
                          />
                      </div>

                      {/* GST No */}
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-[#001525]">
                          GST No <span className="text-red-400 text-xs">*</span>
                        </Label>
                        <Input
                            value={billingForm.gstNo}
                            onChange={(e) => handleBillingFormChange('gstNo', e.target.value)}
                            placeholder="GST No"
                            className="h-12 md:h-12 rounded-xl border-gray-200 bg-white text-sm text-[#001525] placeholder:text-gray-400 focus:border-[#001525] focus:ring-2 focus:ring-[#001525]/10"
                            maxLength={20}
                          />
                      </div>

                      {/* Street Address */}
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-[#001525]">
                          Street Address <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            value={billingForm.address}
                            onChange={(e) => handleBillingFormChange('address', e.target.value)}
                            placeholder="Enter your street address"
                            className="h-12 md:h-12 rounded-xl border-gray-200 bg-white text-sm text-[#001525] placeholder:text-gray-400 focus:border-[#001525] focus:ring-2 focus:ring-[#001525]/10"
                          />
                      </div>

                      {/* City/Location */}
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-[#001525]">
                          City/Location <span className="text-red-500">*</span>
                          <span className="text-gray-400 text-xs ml-1">(Branch location)</span>
                        </Label>
                        <Input
                          value={billingForm.city}
                          onChange={(e) => handleBillingFormChange('city', e.target.value)}
                          onBlur={handleLocationBlur}
                          placeholder="Enter city/location"
                          className="h-12 md:h-12 rounded-xl border-gray-200 bg-white text-sm text-[#001525] placeholder:text-gray-400 focus:border-[#001525] focus:ring-2 focus:ring-[#001525]/10"
                        />
                      </div>

                      {/* Postcode/Zip */}
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-[#001525]">
                          Postcode/Zip <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={billingForm.postcode}
                          onChange={(e) => handleBillingFormChange('postcode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Enter postcode"
                          className="h-12 md:h-12 rounded-xl border-gray-200 bg-white text-sm text-[#001525] placeholder:text-gray-400 focus:border-[#001525] focus:ring-2 focus:ring-[#001525]/10"
                          maxLength={6}
                        />
                      </div>

                      {/* Country */}
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-[#001525]">
                          Country <span className="text-red-500">*</span>
                        </Label>
                        <select
                          value={billingForm.country}
                          onChange={(e) => handleBillingFormChange('country', e.target.value)}
                          className="w-full h-12 rounded-xl border border-gray-200 bg-white px-3 text-sm text-[#001525] outline-none transition-colors focus:border-[#001525] focus:ring-2 focus:ring-[#001525]/10"
                        >
                          <option value="India">India</option>
                          <option value="United States">United States</option>
                          <option value="United Kingdom">United Kingdom</option>
                          <option value="Canada">Canada</option>
                          <option value="Australia">Australia</option>
                          <option value="Germany">Germany</option>
                          <option value="United Arab Emirates">United Arab Emirates</option>
                          <option value="France">France</option>
                          <option value="China">China</option>
                          <option value="Japan">Japan</option>
                          <option value="Brazil">Brazil</option>
                          <option value="Mexico">Mexico</option>
                          <option value="Spain">Spain</option>
                          <option value="Italy">Italy</option>
                        </select>
                      </div>

                      {/* State */}
                      <div className="space-y-2">
                        <Label className="text-[13px] font-medium text-[#001525]">
                          State/Province <span className="text-red-500">*</span>
                        </Label>
                        <select
                          value={billingForm.state}
                          onChange={(e) => handleBillingFormChange('state', e.target.value)}
                          className="w-full h-12 rounded-xl border border-gray-200 bg-white px-3 text-sm text-[#001525] outline-none transition-colors focus:border-[#001525] focus:ring-2 focus:ring-[#001525]/10"
                        >
                          <option value="">Select State</option>
                          {(statesByCountry[billingForm.country] || []).map((state) => (
                            <option key={state} value={state}>
                              {state}
                            </option>
                          ))}
                        </select>
                      </div>

                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-3 pt-4 border-t">
                      {/* Only show Clear button when adding new address, not when editing */}
                      {!editingAddressId && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setBillingForm({
                              firmName: '',
                              gstNo: '',
                              address: '',
                              city: '',
                              country: 'India',
                              state: '',
                              postcode: ''
                            })
                          }}
                          className="h-12 md:h-12 w-auto rounded-full px-8 has-[>svg]:px-8 text-sm font-medium transition-colors border border-gray-300 bg-white text-[#001525] hover:bg-gray-50 hover:text-[#001525]"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Clear
                        </Button>
                      )}
                      <Button
                        onClick={handleSaveBillingAddress}
                        disabled={isSavingBilling}
                        className="h-12 md:h-12 w-auto rounded-full px-8 has-[>svg]:px-8 text-sm font-medium transition-colors bg-[#001525] text-white hover:bg-[#00223a] disabled:bg-gray-200 disabled:text-gray-400"
                      >
                        {isSavingBilling ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            {editingAddressId ? 'Update' : 'Save'}
                          </>
                        )}
                      </Button>
                    </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              )}
            </div>
          </TabsContent>

          {/* Order History Tab */}
          <TabsContent value="orders" className="space-y-6">
            <Card className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden p-0 py-0 gap-0">
              <CardHeader className="border-b border-gray-200 bg-white px-5 sm:px-7 py-4 sm:py-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-semibold text-[#001525]">
                      Order History
                    </CardTitle>
                    <CardDescription className="text-sm text-gray-500">View and download your invoices</CardDescription>
                  </div>
                  {userData && userData.totalOrders > 0 && (
                    <Badge className="bg-green-100 text-green-800 border-green-200 text-xs">
                      {userData.totalOrders} {userData.totalOrders === 1 ? 'Order' : 'Orders'}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoadingData ? (
                  <div className="flex items-center justify-center px-5 py-8 sm:py-12">
                    <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-green-600" />
                    <span className="ml-3 text-sm sm:text-base text-gray-600">Loading order history...</span>
                  </div>
                ) : userData && userData.orderHistory.length > 0 ? (
                  <div className="space-y-3">
                    {(() => {
                      const groupedOrders = groupOrdersByLocation(userData.orderHistory)
                      const locationKeys = Object.keys(groupedOrders)
                      const totalLocations = locationKeys.length
                      const totalPages = Math.ceil(totalLocations / ITEMS_PER_PAGE)
                      const paginatedLocationKeys = locationKeys.slice(
                        (orderHistoryPage - 1) * ITEMS_PER_PAGE,
                        orderHistoryPage * ITEMS_PER_PAGE
                      )

                      return (
                        <>
                          {/* One table for all locations: a single header row, each location a slim group row */}
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead className="border-b border-gray-200 bg-gray-50/80 text-left text-sm font-medium text-gray-500">
                                <tr>
                                  <th className="py-3 pl-5 pr-4 font-medium sm:pl-7">Firm</th>
                                  <th className="px-4 py-3 font-medium">Plan</th>
                                  <th className="hidden px-4 py-3 text-center font-medium sm:table-cell">Users</th>
                                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Subscribed</th>
                                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Valid up to</th>
                                  <th className="hidden px-4 py-3 text-right font-medium sm:table-cell" title="Including GST">Amount</th>
                                  <th className="py-3 pl-4 pr-5 sm:pr-7"><span className="sr-only">Actions</span></th>
                                </tr>
                              </thead>
                              {paginatedLocationKeys.map((location) => {
                                const orders = groupedOrders[location]
                                const locationTotal = orders.reduce((sum, order) => sum + order.total, 0)

                                return (
                                  <tbody key={location} className="divide-y divide-gray-100 border-b border-gray-200 last:border-b-0">
                                    {/* Location group row */}
                                    <tr className="bg-[#155dfc]/[0.03]">
                                      <td colSpan={7} className="px-5 py-2.5 sm:px-7">
                                        <div className="flex items-center justify-between gap-3">
                                          <div className="flex min-w-0 items-center gap-2.5">
                                            <MapPin className="h-4 w-4 shrink-0 text-[#155dfc]" />
                                            <span className="truncate text-sm font-semibold text-[#001525]">{location}</span>
                                            <span className="shrink-0 rounded-full border border-gray-200 bg-white px-2 text-xs leading-5 text-gray-500">
                                              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                                            </span>
                                            {/* Not for the 2 Years Pack or the one-time Server Installation plan */}
                                            {orders.some(o => !['onetime', 'server'].includes(o.planType)) && (
                                              <span className="hidden items-center gap-1 text-xs text-amber-700 md:inline-flex">
                                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                                Renewal available 15 days before expiry
                                              </span>
                                            )}
                                          </div>
                                          <span className="shrink-0 text-sm font-semibold text-[#001525] tabular-nums">
                                            <span className="mr-1.5 text-xs font-normal text-gray-500">Total</span>
                                            ₹{formatCurrency(locationTotal).replace('₹', '')}
                                          </span>
                                        </div>
                                      </td>
                                    </tr>

                                    {orders.map((order) => {
                                      // Find matching saved address for this order's firm
                                      const matchingAddress = order.addressId
                                        ? savedAddresses.find(addr => addr.id === order.addressId)
                                        : order.firmName
                                          ? savedAddresses.find(addr => addr.firm_name === order.firmName)
                                          : null

                                      return (
                                        <tr key={order.invoiceNumber} className="transition-colors hover:bg-gray-50/60">
                                          <td className="py-3 pl-5 pr-4 sm:pl-7">
                                            <span className="block truncate font-medium text-[#001525]">{order.firmName || '-'}</span>
                                            <span className="mt-0.5 block text-xs text-gray-500 tabular-nums sm:hidden">
                                              {formatCurrency(order.total)} · {formatDate(order.paidAt)}
                                              {order.planType !== 'server' && ` · ${order.userCount} users`}
                                            </span>
                                          </td>
                                          <td className="px-4 py-3">
                                            <span className="inline-block whitespace-nowrap rounded-full bg-[#155dfc]/[0.08] px-2.5 py-0.5 text-xs font-medium text-[#155dfc]">
                                              {order.planType === 'annual' && 'Annual'}
                                              {order.planType === 'onetime' && '2 Years'}
                                              {order.planType === 'server' && 'Server Installation'}
                                              {!['annual', 'onetime', 'server'].includes(order.planType) && 'Annual'}
                                            </span>
                                          </td>
                                          <td className="hidden px-4 py-3 text-center text-gray-700 tabular-nums sm:table-cell">
                                            {/* The Server Installation plan isn't priced per user */}
                                            {order.planType === 'server' ? <span className="text-gray-400">—</span> : order.userCount}
                                          </td>
                                          <td className="hidden whitespace-nowrap px-4 py-3 text-gray-700 tabular-nums sm:table-cell">{formatDate(order.paidAt)}</td>
                                          <td className="hidden whitespace-nowrap px-4 py-3 text-gray-700 tabular-nums sm:table-cell">
                                            {order.planType === 'onetime' ? (
                                              <span className="inline-block whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">2 Years</span>
                                            ) : order.renewalDate ? (
                                              formatDate(order.renewalDate)
                                            ) : (
                                              <span className="text-gray-400">—</span>
                                            )}
                                          </td>
                                          {/* What this order cost, GST included - the location total above adds these up */}
                                          <td className="hidden whitespace-nowrap px-4 py-3 text-right font-semibold text-[#001525] tabular-nums sm:table-cell">
                                            {formatCurrency(order.total)}
                                          </td>
                                          <td className="py-3 pl-4 pr-5 text-right sm:pr-7">
                                            <div className="flex items-center justify-end gap-2">
                                              <button
                                                type="button"
                                                onClick={() => handleDownloadInvoice(order.invoiceNumber, order.planType)}
                                                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 text-[13px] font-medium text-[#001525] shadow-[0_1px_2px_rgba(16,24,40,0.06)] transition-colors hover:bg-gray-50"
                                                title="Download receipt"
                                              >
                                                <Download className="h-3.5 w-3.5" />
                                                <span className="hidden sm:inline">Receipt</span>
                                              </button>
                                              {matchingAddress && order.planType !== 'onetime' && (() => {
                                                // Server Installation plan: free until its offer ends (31 March), so
                                                // its Pay Now is shown disabled until then and enabled from 1 April.
                                                // Once the address has been renewed by a later order it is hidden.
                                                const isServerOrder = order.planType === 'server'
                                                if (isServerOrder) {
                                                  const renewedSince = orders.some(o =>
                                                    o.invoiceNumber !== order.invoiceNumber &&
                                                    (o.addressId ? o.addressId === order.addressId : o.firmName === order.firmName) &&
                                                    new Date(o.paidAt) > new Date(order.paidAt)
                                                  )
                                                  if (renewedSince) return null
                                                }
                                                const disabledTitle = isServerOrder
                                                  ? 'Renewal available from 1 April 2027'
                                                  : 'Renewal available 15 days before expiry'
                                                const isWithinRenewalWindow = isServerOrder
                                                  ? allowEarlyRenewalTest || (order.renewalDate ? new Date() > new Date(order.renewalDate) : false)
                                                  : order.renewalDate
                                                  ? (() => {
                                                      const renewal = new Date(order.renewalDate)
                                                      const now = new Date()
                                                      const diffDays = Math.ceil((renewal.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
                                                      return diffDays <= 15
                                                    })()
                                                  : false
                                                return (
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      sessionStorage.setItem('checkoutAddressId', matchingAddress.id)
                                                      localStorage.setItem('checkoutAddressId', matchingAddress.id)
                                                      const renewPlanPrice = 1500
                                                      // Minimum 5 users; a server order is stored with 1
                                                      const renewUserCount = Math.max(order.userCount || 0, 5)
                                                      // renewal=1: checkout must not add the one-time Server Installation charge
                                                      router.push(`/checkout?addressId=${matchingAddress.id}&planType=annual&planPrice=${renewPlanPrice}&userCount=${renewUserCount}&renewal=1`)
                                                    }}
                                                    disabled={!isWithinRenewalWindow}
                                                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-shadow ${
                                                      isWithinRenewalWindow
                                                        ? 'bg-[#155dfc] text-white shadow-[0_1px_2px_rgba(16,24,40,0.06),0_8px_18px_-8px_rgba(21,93,252,0.55)] hover:shadow-[0_1px_2px_rgba(16,24,40,0.08),0_12px_24px_-8px_rgba(21,93,252,0.65)]'
                                                        : 'cursor-not-allowed border border-gray-200 bg-gray-50 text-gray-400'
                                                    }`}
                                                    title={!isWithinRenewalWindow ? disabledTitle : 'Renew your subscription'}
                                                  >
                                                    <CreditCard className="h-3.5 w-3.5" />
                                                    <span className="hidden sm:inline">Pay Now</span>
                                                  </button>
                                                )
                                              })()}
                                            </div>
                                          </td>
                                        </tr>
                                      )
                                    })}
                                  </tbody>
                                )
                              })}
                            </table>
                          </div>
                          <div className="px-5 pb-4 sm:px-7 empty:hidden">
                          <PaginationControls
                            currentPage={orderHistoryPage}
                            totalPages={totalPages}
                            onPageChange={setOrderHistoryPage}
                            totalItems={totalLocations}
                            itemsPerPage={ITEMS_PER_PAGE}
                          />
                          </div>
                        </>
                      )
                    })()}
                  </div>
                ) : (
                  <div className="text-center px-5 py-8 sm:py-12">
                    <ShoppingBag className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-sm sm:text-base text-gray-600 mb-2">No orders yet</p>
                    <p className="text-xs sm:text-sm text-gray-500 mb-4">Your purchase history will appear here</p>
                    <Button asChild variant="outline" className="border-green-200 text-green-600 hover:bg-green-50 text-sm">
                      <Link href="/pricing">Browse Pricing</Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          </div>
        </div>
      </Tabs>
    </div>
  )
}

export default function AccountPage() {
  return (
    <PageErrorBoundary>
      <Suspense fallback={
        <div className="min-h-full flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading account...</p>
          </div>
        </div>
      }>
        <AccountPageContent />
      </Suspense>
    </PageErrorBoundary>
  )
}
