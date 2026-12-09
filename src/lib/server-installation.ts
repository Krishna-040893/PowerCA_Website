import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Business rule: a client pays the Server Installation & Configuration charge only once.
 *
 * It is paid either
 *   - on its own, by buying the 'server' plan, or
 *   - bundled, as the one-time installation charge added to a client's first plan purchase
 *     (any initial payment that isn't a renewal or a final settlement).
 *
 * Once a client has paid it either way, they can't buy the server plan again and
 * later purchases never add the installation charge.
 */

export const PAID_ORDER_STATUSES = ['paid', 'captured', 'success', 'SUCCESS', 'completed', 'COMPLETED']

interface OrderLike {
  plan_type?: string | null
  payment_type?: string | null
}

/** Whether a paid order covered the server installation (bought alone or bundled with a plan) */
export function orderCoversServerInstallation(order: OrderLike): boolean {
  if (order.plan_type === 'server') return true
  const paymentType = order.payment_type || 'initial_payment'
  return paymentType === 'initial_payment' && order.plan_type !== 'final_settlement'
}

/**
 * Whether the user has already paid for the server installation.
 * excludeOrderId / before limit the check to orders placed before a given order -
 * used for invoices, to decide whether that order is the one that carried the charge.
 */
export async function hasPaidServerInstallation(
  supabase: SupabaseClient,
  userId: string,
  options: { excludeOrderId?: string; before?: string | null } = {}
): Promise<boolean> {
  let query = supabase
    .from('payment_orders')
    .select('order_id, plan_type, payment_type, created_at')
    .eq('user_id', userId)
    .in('status', PAID_ORDER_STATUSES)

  if (options.before) {
    query = query.lt('created_at', options.before)
  }

  const { data, error } = await query
  if (error || !data) return false

  return data.some(order =>
    order.order_id !== options.excludeOrderId && orderCoversServerInstallation(order)
  )
}
