import type { CollectionConfig } from 'payload'

/**
 * Orders Collection
 *
 * Persistent order state store — fixes the critical concurrency bug
 * in power-pull.js where `var orderId = 0` (module-level mutable variable)
 * was used to validate confirm-order requests.
 *
 * Under concurrent orders that approach silently mis-matches order IDs.
 * Here, each order is a proper database record keyed on the PayPal order ID.
 *
 * Flow:
 *   1. /api/create-order  → creates an Order record with status 'pending'
 *   2. /api/confirm-order → looks up the record by paypalOrderId, validates,
 *                           updates status to 'confirmed'
 */
export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'paypalOrderId',
    defaultColumns: ['paypalOrderId', 'customerEmail', 'total', 'status', 'createdAt'],
    description: 'Order records — automatically created when customers checkout.',
    group: 'Shop',
  },
  access: {
    // Orders are never publicly readable
    read:   ({ req }) => Boolean(req.user),
    create: () => true,          // Created by the API route (server-to-server)
    update: () => true,          // Updated by confirm-order API route
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    // ── PayPal Identity ───────────────────────────────────────────────────────
    {
      name: 'paypalOrderId',
      label: 'PayPal Order ID',
      type: 'text',
      required: true,
      unique: true,
      index: true,  // Fast lookup on confirm-order
    },

    // ── Status ────────────────────────────────────────────────────────────────
    {
      name: 'status',
      label: 'Order Status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending',   value: 'pending' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Shipped',   value: 'shipped' },
        { label: 'Cancelled', value: 'cancelled' },
        { label: 'Refunded',  value: 'refunded' },
      ],
    },

    // ── Customer ──────────────────────────────────────────────────────────────
    {
      name: 'customerFirstName', label: 'First Name', type: 'text',
    },
    {
      name: 'customerLastName', label: 'Last Name', type: 'text',
    },
    {
      name: 'customerEmail', label: 'Email', type: 'email', index: true,
    },

    // ── Order Contents ────────────────────────────────────────────────────────
    {
      name: 'destination',
      label: 'Shipping Destination',
      type: 'select',
      options: [
        { label: 'UK',       value: 'uk' },
        { label: 'Europe',   value: 'eu' },
        { label: 'USA',      value: 'us' },
        { label: 'Worldwide', value: 'ww' },
      ],
    },
    {
      name: 'items',
      label: 'Order Items',
      type: 'array',
      fields: [
        { name: 'productId',   label: 'Product ID',   type: 'number' },
        { name: 'productName', label: 'Product Name', type: 'text' },
        { name: 'quantity',    label: 'Quantity',      type: 'number' },
        { name: 'unitPrice',   label: 'Unit Price',   type: 'number' },
      ],
    },
    {
      name: 'subtotal',  label: 'Subtotal (£)',  type: 'number',
    },
    {
      name: 'shipping',  label: 'Shipping (£)',  type: 'number',
    },
    {
      name: 'total',     label: 'Total (£)',     type: 'number',
    },

    // ── Raw PayPal payload (for debugging/auditing) ───────────────────────────
    {
      name: 'paypalPayerRaw',
      label: 'PayPal Payer Data (raw)',
      type: 'json',
      admin: {
        description: 'Full payer object from PayPal — stored for audit purposes.',
        readOnly: true,
      },
    },
  ],
}
