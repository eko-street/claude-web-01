import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { Resend } from 'resend'
import config from '@/payload.config'

/**
 * POST /api/confirm-order
 *
 * Replaces the /jesu-kristi/confirm-order route in power-pull.js.
 *
 * Key improvements:
 *  1. Validates the order by looking up the paypalOrderId in the Orders
 *     collection — not by comparing to a module-level mutable variable
 *  2. Updates order status and customer details in the database
 *  3. Sends confirmation email via Resend (transactional, reliable)
 *     rather than sendmail (unreliable for deliverability from a VPS)
 *  4. Email template is self-contained — no EJS render step
 */

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(req: NextRequest) {
  try {
    const { orderID, payer, cart } = await req.json()

    if (!orderID || !payer) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    // ── Look up the order by PayPal order ID ─────────────────────────────────
    const { docs } = await payload.find({
      collection: 'orders',
      where: { paypalOrderId: { equals: orderID } },
      limit: 1,
    })

    if (!docs.length) {
      // Order not found — reject. This replaces the fragile orderId !== req.body.orderID check.
      return NextResponse.json({ error: 'Order not found' }, { status: 403 })
    }

    const order = docs[0]

    if (order.status !== 'pending') {
      // Prevent duplicate confirmations
      return NextResponse.json({ error: 'Order already processed' }, { status: 409 })
    }

    // ── Update order record with customer details ─────────────────────────────
    await payload.update({
      collection: 'orders',
      id: order.id,
      data: {
        status:            'confirmed',
        customerFirstName: payer.name?.given_name,
        customerLastName:  payer.name?.surname,
        customerEmail:     payer.email_address,
        paypalPayerRaw:    payer,
      },
    })

    // ── Send confirmation email ───────────────────────────────────────────────
    const firstName = payer.name?.given_name ?? 'Customer'
    const lastName  = payer.name?.surname    ?? ''

    const emailHtml = buildOrderConfirmationEmail({
      firstName,
      lastName,
      orderID,
      cartHTML: cart ?? '',
      items:    (order.items as Array<{ productName: string; quantity: number; unitPrice: number }>) ?? [],
      total:    order.total as number,
      shipping: order.shipping as number,
    })

    await resend.emails.send({
      from:    `Èkó Street <mailer@eko-street.com>`,
      to:      payer.email_address,
      cc:      'orders@eko-street.com',
      subject: `Order Confirmation ${orderID}`,
      html:    emailHtml,
    })

    return NextResponse.json({ orderId: orderID })

  } catch (err) {
    console.error('[confirm-order]', err)
    return NextResponse.json({ error: 'Order confirmation failed' }, { status: 500 })
  }
}

// ── Email template ────────────────────────────────────────────────────────────
// Self-contained HTML — replaces the EJS orderConfirm view in power-pull.js.
// Edit the HTML here to change the email design.

interface OrderEmailProps {
  firstName: string
  lastName:  string
  orderID:   string
  cartHTML:  string
  items:     Array<{ productName: string; quantity: number; unitPrice: number }>
  total:     number
  shipping:  number
}

function buildOrderConfirmationEmail(p: OrderEmailProps): string {
  const itemRows = p.items.map(item =>
    `<tr>
      <td style="padding:8px;border-bottom:1px solid #eee">${item.productName}</td>
      <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${item.quantity}</td>
      <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">£${(item.unitPrice * item.quantity).toFixed(2)}</td>
    </tr>`
  ).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Confirmation</title>
</head>
<body style="font-family:Georgia,serif;color:#333;max-width:600px;margin:0 auto;padding:20px;background:#fff">

  <div style="text-align:center;padding:20px 0;border-bottom:2px solid #c8502a">
    <h1 style="color:#c8502a;font-size:28px;margin:0">èkó street</h1>
    <p style="color:#666;margin:4px 0 0">An essence of Lagos in glass jars</p>
  </div>

  <div style="padding:30px 0">
    <h2 style="color:#333">Thank you, ${p.firstName}!</h2>
    <p>Your order has been confirmed. We'll be in touch when it ships.</p>
    <p style="color:#888;font-size:14px">Order reference: <strong>${p.orderID}</strong></p>
  </div>

  <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
    <thead>
      <tr style="background:#f8f4f0">
        <th style="padding:10px;text-align:left">Item</th>
        <th style="padding:10px;text-align:center">Qty</th>
        <th style="padding:10px;text-align:right">Price</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
      <tr>
        <td colspan="2" style="padding:8px;text-align:right;font-weight:bold">Shipping:</td>
        <td style="padding:8px;text-align:right">£${p.shipping.toFixed(2)}</td>
      </tr>
      <tr style="background:#f8f4f0;font-weight:bold">
        <td colspan="2" style="padding:10px;text-align:right">Total:</td>
        <td style="padding:10px;text-align:right">£${p.total.toFixed(2)}</td>
      </tr>
    </tbody>
  </table>

  <div style="background:#f8f4f0;padding:20px;border-radius:4px;margin-bottom:20px">
    <h3 style="margin-top:0;color:#c8502a">Questions about your order?</h3>
    <p style="margin:0">Email <a href="mailto:orders@eko-street.com" style="color:#c8502a">orders@eko-street.com</a>
    or call 07900 327 789</p>
  </div>

  <div style="text-align:center;padding:20px 0;border-top:1px solid #eee;color:#999;font-size:12px">
    <p>Èkó Street Ltd · Royal Borough of Greenwich · London</p>
    <p>
      <a href="https://eko-street.com" style="color:#c8502a">eko-street.com</a> ·
      <a href="https://www.facebook.com/Eko-Street-106683890838195/" style="color:#c8502a">Facebook</a> ·
      <a href="https://www.instagram.com/eko.street.foods/" style="color:#c8502a">Instagram</a>
    </p>
    <p style="color:#bbb">Products made in London with ingredients of Nigerian origin.<br>
    Non-allergenic. May contain traces of domestic allergens from the processing environment.</p>
  </div>

</body>
</html>`
}
