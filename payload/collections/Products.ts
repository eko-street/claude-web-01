import type { CollectionConfig } from 'payload'

/**
 * Products Collection
 *
 * Single source of truth for the product catalogue.
 * Replaces:
 *   - hardcoded product constants in shoppingCartManager.js (frontend)
 *   - storeItems Map in power-pull.js (backend)
 *
 * Both the Next.js frontend and the PayPal API routes
 * read from this collection, eliminating catalogue drift.
 */
export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['productId', 'name', 'price', 'stockStatus'],
    description: 'Product catalogue — changes here update the shop immediately.',
    group: 'Shop',
  },
  access: {
    // Products are publicly readable (needed by the storefront)
    read: () => true,
    // Only authenticated admins can create/update/delete
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    // ── Identity ──────────────────────────────────────────────────────────────
    {
      name: 'productId',
      label: 'Product ID',
      type: 'number',
      required: true,
      unique: true,
      admin: {
        description: 'Numeric ID used by the shopping cart and PayPal integration (e.g. 11001).',
      },
    },
    {
      name: 'name',
      label: 'Internal Name',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description: 'camelCase key used by the cart (e.g. ikoyiBlend190ml). Do not change for existing products.',
      },
    },
    {
      name: 'displayName',
      label: 'Display Name',
      type: 'text',
      required: true,
      admin: {
        description: 'Customer-facing name shown on product pages and in the cart.',
      },
    },

    // ── Pricing & Shipping ────────────────────────────────────────────────────
    {
      type: 'row',
      fields: [
        {
          name: 'price',
          label: 'Price (£)',
          type: 'number',
          required: true,
          min: 0,
        },
        {
          name: 'ship',
          label: 'Per-unit Shipping Surcharge (£)',
          type: 'number',
          required: true,
          defaultValue: 0.21,
          admin: {
            description: 'Added per unit on top of the base shipping rate. Use 0.51 for 190ml jars, 1.51 for hampers.',
          },
        },
      ],
    },

    // ── Product Details ───────────────────────────────────────────────────────
    {
      name: 'shortDescription',
      label: 'Short Description',
      type: 'text',
      admin: {
        description: 'One-line summary shown on the product listing (e.g. "A sampler jar – bold & sweet: a 2-star chilli strength").',
      },
    },
    {
      name: 'description',
      label: 'Full Description',
      type: 'richText',
      admin: {
        description: 'Full product page description.',
      },
    },
    {
      name: 'chilliRating',
      label: 'Chilli Heat Rating',
      type: 'select',
      options: [
        { label: '1 Star – Mild', value: '1' },
        { label: '2 Star – Medium', value: '2' },
        { label: '3 Star – Hot', value: '3' },
      ],
    },
    {
      name: 'size',
      label: 'Size',
      type: 'select',
      options: [
        { label: '40ml Sampler Jar', value: '40ml-jar' },
        { label: '50ml Pocket Bottle', value: '50ml-bottle' },
        { label: '100g Sachet/Bag', value: '100g-bag' },
        { label: '190ml Family Jar', value: '190ml-jar' },
        { label: 'Hamper', value: 'hamper' },
      ],
    },

    // ── Availability ──────────────────────────────────────────────────────────
    {
      name: 'stockStatus',
      label: 'Stock Status',
      type: 'select',
      required: true,
      defaultValue: 'inStock',
      options: [
        { label: 'In Stock', value: 'inStock' },
        { label: 'Out of Stock', value: 'outOfStock' },
        { label: 'Wholesale Only', value: 'wholesaleOnly' },
        { label: 'Coming Soon', value: 'comingSoon' },
      ],
      admin: {
        description: 'Controls whether the Add to Cart button is shown.',
      },
    },
    {
      name: 'maxPerOrder',
      label: 'Max Items Per Order',
      type: 'number',
      defaultValue: 10,
      admin: {
        description: 'Maximum quantity a customer can add to a single order.',
      },
    },

    // ── Media ─────────────────────────────────────────────────────────────────
    {
      name: 'image',
      label: 'Product Image',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Main product image shown on listing and product pages.',
      },
    },

    // ── Navigation ────────────────────────────────────────────────────────────
    {
      name: 'relativeUrl',
      label: 'Product Page URL',
      type: 'text',
      admin: {
        description: 'Relative URL for the product page (e.g. /ikoyi-blend). Used for cart links.',
      },
    },

    // ── Shipping Notes ────────────────────────────────────────────────────────
    {
      name: 'shippingNote',
      label: 'Packaging & Postage Note',
      type: 'text',
      admin: {
        description: 'Shown on the product listing (e.g. "Packaging & Postage from £3.00 (glass-safe, double-padding)").',
      },
    },
  ],
}
