import { NextRequest, NextResponse } from 'next/server'
import * as paypal from '@paypal/paypal-server-sdk'
import { CheckoutPaymentIntent } from '@paypal/paypal-server-sdk'
import { getPayload } from 'payload'
import config from '@/payload.config'

/**
 * POST /api/create-order
 *
 * Replaces the /jesu-kristi/create-order route in power-pull.js.
 *
 * Key improvements:
 *  1. Uses @paypal/paypal-server-sdk (replaces deprecated @paypal/checkout-server-sdk)
 *  2. Reads product prices from the Payload database (not a hardcoded Map)
 *  3. Reads shipping rates from SiteSettings global (not hardcoded Maps)
 *  4. Stores order in the Orders collection (fixes the module-level orderId bug)
 *  5. Validates item IDs against the database — unknown IDs are rejected
 */

// Initialise PayPal client (lazily, once per cold start)
let paypalClient: paypal.Client | null = null

function getPayPalClient() {
  if (paypalClient) return paypalClient

  const isProduction = process.env.ENV_CODE === 'PROD'
  const clientId     = isProduction
    ? process.env.EKO_PAYPAL_CLIENT_ID!
    : process.env.DEV_PAYPAL_CLIENT_ID!
  const clientSecret = isProduction
    ? process.env.EKO_PAYPAL_CLIENT_SECRET!
    : process.env.DEV_PAYPAL_CLIENT_SECRET!

  paypalClient = new paypal.Client({
    clientCredentialsAuthCredentials: {
      oAuthClientId:     clientId,
      oAuthClientSecret: clientSecret,
    },
    environment: isProduction
      ? paypal.Environment.Production
      : paypal.Environment.Sandbox,
  })

  return paypalClient
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { items, destination } = body

    // ── Validate input ──────────────────────────────────────────────────────
    if (!items?.length || !destination) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    // ── Load catalogue & shipping from Payload (single source of truth) ──────
    const payload = await getPayload({ config })

    // Fetch all products matching the submitted IDs in one query
    const productIds: number[] = items.map((i: { id: number }) => i.id)
    const { docs: products } = await payload.find({
      collection: 'products',
      where: { productId: { in: productIds } },
      limit: productIds.length,
    })

    // Map productId → product for fast lookup
    const productMap = new Map(products.map(p => [p.productId as number, p]))

    // Reject if any submitted ID is not in the catalogue
    for (const id of productIds) {
      if (!productMap.has(id)) {
        return NextResponse.json(
          { error: `Unknown product ID: ${id}` },
          { status: 400 }
        )
      }
    }

    // Fetch shipping rates from SiteSettings global
    const settings = await payload.findGlobal({ slug: 'site-settings' })
    const baseRates     = settings.shipping?.baseRates     as Record<string, number>
    const unitSurcharge = settings.shipping?.unitSurcharges as Record<string, number>

    // ── Calculate totals ─────────────────────────────────────────────────────
    const dest       = destination as string
    const baseShip   = baseRates[dest]     ?? 3.00
    const unitShip   = unitSurcharge[dest] ?? 0.00

    let itemsTotal    = 0
    let shippingItems = 0

    const lineItems = items.map((item: { id: number; quantity: number; ship: number }) => {
      const product = productMap.get(item.id)!
      const price   = product.price as number
      itemsTotal    += price * item.quantity
      shippingItems += (item.ship + unitShip) * item.quantity

      return {
        name:       product.displayName as string,
        unit_amount: { currency_code: 'GBP', value: price.toFixed(2) },
        quantity:   String(item.quantity),
      }
    })

    const shippingTotal = baseShip + shippingItems
    const grandTotal    = itemsTotal + shippingTotal

    // ── Create PayPal order ──────────────────────────────────────────────────
    const ordersController = new paypal.OrdersController(getPayPalClient())

    const { body: orderResult } = await ordersController.ordersCreate({
      body: {
        intent: CheckoutPaymentIntent.Capture,
        purchaseUnits: [{
          amount: {
            currencyCode: 'GBP',
            value: grandTotal.toFixed(2),
            breakdown: {
              itemTotal: { currencyCode: 'GBP', value: itemsTotal.toFixed(2) },
              shipping:  { currencyCode: 'GBP', value: shippingTotal.toFixed(2) },
            },
          },
          items: lineItems,
        }],
      },
      prefer: 'return=representation',
    })

    const paypalOrderId = (orderResult as unknown as { id: string }).id

    // ── Persist order record in Payload ──────────────────────────────────────
    // Fixes the module-level `var orderId` concurrency bug in power-pull.js.
    // Each order is a database row keyed on the PayPal order ID.
    await payload.create({
      collection: 'orders',
      data: {
        paypalOrderId,
        status:      'pending',
        destination: dest,
        subtotal:    itemsTotal,
        shipping:    shippingTotal,
        total:       grandTotal,
        items: items.map((item: { id: number; quantity: number }) => {
          const product = productMap.get(item.id)!
          return {
            productId:   item.id,
            productName: product.displayName as string,
            quantity:    item.quantity,
            unitPrice:   product.price as number,
          }
        }),
      },
    })

    return NextResponse.json({ id: paypalOrderId })

  } catch (err) {
    console.error('[create-order]', err)
    return NextResponse.json({ error: 'Order creation failed' }, { status: 500 })
  }
}
