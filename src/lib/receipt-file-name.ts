// The file name a receipt PDF is saved under, named after what was bought, e.g.
//   PowerCA-Server Installation and Configuration-PCA-202612-6514.pdf
//   PowerCA-Annual Subscription-PCA-202612-6514.pdf
// Shared by the account page, the payment success page, the receipt download
// API and the receipt e-mail, so every copy of a receipt has the same name.
const RECEIPT_LABELS: Record<string, string> = {
  server: 'Server Installation and Configuration',
  annual: 'Annual Subscription',
  onetime: '2 Year Pack',
  final_settlement: 'Final Settlement',
}

export function receiptFileName(invoiceNumber: string, planType?: string | null): string {
  const label = (planType && RECEIPT_LABELS[planType]) || 'Receipt'
  return `PowerCA-${label}-${invoiceNumber}.pdf`
}
