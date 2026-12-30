import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '')
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || ''

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
)

const UUID_REGEX =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

function normalizeUserId(raw: string | null | undefined): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed === 'guest_sub' || trimmed === 'not_provided') {
    return null
  }
  return UUID_REGEX.test(trimmed) ? trimmed : null
}

async function findUserIdByEmail(email: string): Promise<string | null> {
  const target = email.trim().toLowerCase()
  let page = 1
  const perPage = 200

  while (page <= 10) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage })
    if (error || !data?.users?.length) break

    const match = data.users.find((u) => u.email?.toLowerCase() === target)
    if (match) return match.id

    if (data.users.length < perPage) break
    page += 1
  }

  return null
}

async function resolveUserId(params: {
  explicitUserId?: string | null
  customerId?: string | null
  subscriptionId: string
}): Promise<string | null> {
  const direct = normalizeUserId(params.explicitUserId)
  if (direct) return direct

  const { data: existingSub } = await supabase
    .from('subscriptions')
    .select('user_id')
    .eq('stripe_subscription_id', params.subscriptionId)
    .not('user_id', 'is', null)
    .maybeSingle()

  const fromSub = normalizeUserId(existingSub?.user_id)
  if (fromSub) return fromSub

  if (params.customerId) {
    const { data: existingCustomerRow } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_customer_id', params.customerId)
      .not('user_id', 'is', null)
      .order('created_at', { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle()

    const fromCustomer = normalizeUserId(existingCustomerRow?.user_id)
    if (fromCustomer) return fromCustomer

    const customer = await stripe.customers.retrieve(params.customerId)
    if (!customer.deleted && customer.email) {
      return findUserIdByEmail(customer.email)
    }
  }

  return null
}

async function syncSubscription(params: {
  subscription: Stripe.Subscription
  customerId: string | null
  explicitUserId?: string | null
}) {
  const { subscription, customerId, explicitUserId } = params

  const userId = await resolveUserId({
    explicitUserId,
    customerId,
    subscriptionId: subscription.id,
  })

  // Se arriva una subscription attiva/trialing per un utente già noto,
  // chiude eventuali altre righe attive diverse prima della RPC (evita conflitti sull'indice unico).
  if (userId && (subscription.status === 'active' || subscription.status === 'trialing')) {
    await supabase
      .from('subscriptions')
      .update({ status: 'canceled' })
      .eq('user_id', userId)
      .in('status', ['active', 'trialing'])
      .neq('stripe_subscription_id', subscription.id)
  }

  const { error } = await supabase.rpc('handle_stripe_subscription', {
    p_user_id: userId,
    p_stripe_customer_id: customerId,
    p_stripe_subscription_id: subscription.id,
    p_status: subscription.status,
    p_price_id: subscription.items.data[0]?.price.id || null,
    p_created_at: new Date(subscription.created * 1000).toISOString(),
  })

  if (error) {
    throw error
  }
}

export async function POST(req: Request) {
  const body = await req.text()
  const signature = (await headers()).get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature' }, { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err: any) {
    console.error(`Errore firma webhook: ${err.message}`)
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 })
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session
      const subscriptionId =
        typeof session.subscription === 'string'
          ? session.subscription
          : session.subscription?.id

      if (!subscriptionId) {
        return NextResponse.json({ received: true })
      }

      const subscription = await stripe.subscriptions.retrieve(subscriptionId)
      const customerId =
        typeof session.customer === 'string'
          ? session.customer
          : session.customer?.id || null

      const explicitUserId =
        session.metadata?.supabase_user_id ||
        session.metadata?.userId ||
        session.client_reference_id ||
        null

      await syncSubscription({ subscription, customerId, explicitUserId })
    }

    if (
      event.type === 'customer.subscription.updated' ||
      event.type === 'customer.subscription.deleted'
    ) {
      const subscription = event.data.object as Stripe.Subscription
      const customerId =
        typeof subscription.customer === 'string'
          ? subscription.customer
          : subscription.customer?.id || null

      await syncSubscription({ subscription, customerId })
    }

    return NextResponse.json({ received: true })
  } catch (err: any) {
    console.error('Errore sincronizzazione subscription webhook:', err)
    return NextResponse.json({ error: err.message || 'Webhook sync error' }, { status: 500 })
  }
}