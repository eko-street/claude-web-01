import type { GlobalConfig } from 'payload'

/**
 * SiteSettings Global
 *
 * Site-wide settings that don't belong to a specific page or product.
 * Editing here updates every page that references these values.
 *
 * Covers:
 *  - Navigation menu structure
 *  - Shipping rate tables (currently hardcoded in both frontend and backend)
 *  - Social media links
 *  - Contact details
 *  - Cart/checkout configuration
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  admin: {
    group: 'Configuration',
    description: 'Global settings — navigation, shipping rates, contact info, social links.',
  },
  access: {
    read: () => true,           // Public — the frontend reads this at build time
    update: ({ req }) => Boolean(req.user),
  },
  fields: [
    // ── Identity ──────────────────────────────────────────────────────────────
    {
      name: 'siteName', label: 'Site Name', type: 'text',
      defaultValue: 'èkó street',
    },
    {
      name: 'siteTagline', label: 'Tagline', type: 'text',
      defaultValue: 'An essence of Lagos in glass jars',
    },
    {
      name: 'logo', label: 'Logo Image', type: 'upload', relationTo: 'media',
    },

    // ── Navigation ────────────────────────────────────────────────────────────
    {
      name: 'navigation',
      label: 'Main Navigation',
      type: 'array',
      admin: { description: 'Drag to reorder. Add new menu items here — no code changes needed.' },
      fields: [
        { name: 'label', label: 'Menu Label', type: 'text', required: true },
        {
          name: 'type',
          label: 'Link Type',
          type: 'select',
          options: [
            { label: 'Internal Page', value: 'page' },
            { label: 'External URL',  value: 'external' },
          ],
          defaultValue: 'page',
        },
        {
          name: 'page',
          label: 'Page',
          type: 'relationship',
          relationTo: 'pages',
          admin: { condition: (_, { type }) => type === 'page' },
        },
        {
          name: 'url',
          label: 'External URL',
          type: 'text',
          admin: { condition: (_, { type }) => type === 'external' },
        },
        {
          name: 'children',
          label: 'Submenu Items',
          type: 'array',
          fields: [
            { name: 'label', label: 'Label', type: 'text', required: true },
            {
              name: 'page',
              label: 'Page',
              type: 'relationship',
              relationTo: 'pages',
            },
          ],
        },
      ],
    },

    // ── Shipping Rates ────────────────────────────────────────────────────────
    // These currently live as hardcoded Maps in both shoppingCartManager.js
    // and power-pull.js. Moving them here makes them editable without a deploy.
    {
      name: 'shipping',
      label: 'Shipping Rates',
      type: 'group',
      admin: {
        description: 'Base rate + per-unit surcharges by destination. Both the cart and the PayPal backend read these values.',
      },
      fields: [
        {
          name: 'baseRates',
          label: 'Base Shipping Rates (£)',
          type: 'group',
          fields: [
            { name: 'uk', label: 'UK',        type: 'number', defaultValue: 3.00 },
            { name: 'eu', label: 'Europe',     type: 'number', defaultValue: 5.00 },
            { name: 'us', label: 'USA',        type: 'number', defaultValue: 12.00 },
            { name: 'ww', label: 'Worldwide',  type: 'number', defaultValue: 14.00 },
          ],
        },
        {
          name: 'unitSurcharges',
          label: 'Per-Unit Shipping Surcharges (£)',
          type: 'group',
          fields: [
            { name: 'uk', label: 'UK',        type: 'number', defaultValue: 0.00 },
            { name: 'eu', label: 'Europe',     type: 'number', defaultValue: 0.30 },
            { name: 'us', label: 'USA',        type: 'number', defaultValue: 0.50 },
            { name: 'ww', label: 'Worldwide',  type: 'number', defaultValue: 0.50 },
          ],
        },
        {
          name: 'maxItemsPerOrder',
          label: 'Max Items Per Order (global default)',
          type: 'number',
          defaultValue: 10,
        },
      ],
    },

    // ── Contact & Social ──────────────────────────────────────────────────────
    {
      name: 'contact',
      label: 'Contact Details',
      type: 'group',
      fields: [
        { name: 'email',  label: 'Contact Email',  type: 'email', defaultValue: 'info@eko-street.com' },
        { name: 'orders', label: 'Orders Email',   type: 'email', defaultValue: 'orders@eko-street.com' },
        { name: 'phone',  label: 'Phone Number',   type: 'text',  defaultValue: '07900 327 789' },
      ],
    },
    {
      name: 'social',
      label: 'Social Media Links',
      type: 'group',
      fields: [
        { name: 'facebook',  label: 'Facebook URL',  type: 'text' },
        { name: 'instagram', label: 'Instagram URL', type: 'text' },
      ],
    },

    // ── Analytics ─────────────────────────────────────────────────────────────
    {
      name: 'analytics',
      label: 'Analytics',
      type: 'group',
      admin: {
        description: 'Replaces the Perl pixel tracker from newnigeria.com.',
      },
      fields: [
        {
          name: 'provider',
          label: 'Analytics Provider',
          type: 'select',
          options: [
            { label: 'None',             value: 'none' },
            { label: 'Plausible',        value: 'plausible' },
            { label: 'Google Analytics', value: 'ga4' },
            { label: 'Fathom',           value: 'fathom' },
          ],
          defaultValue: 'plausible',
        },
        {
          name: 'trackingId',
          label: 'Tracking ID / Site Key',
          type: 'text',
          admin: {
            description: 'Plausible: your domain. GA4: G-XXXXXXXX. Fathom: site ID.',
          },
        },
        {
          name: 'plausibleDomain',
          label: 'Plausible Domain',
          type: 'text',
          admin: {
            description: 'e.g. eko-street.com — only needed for Plausible.',
            condition: (_, { provider }) => provider === 'plausible',
          },
        },
      ],
    },
  ],
}
