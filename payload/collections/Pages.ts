import type { CollectionConfig } from 'payload'

/**
 * Pages Collection
 *
 * Manages all site pages: Home, Alchemist, Celebrate,
 * Just Tæsting, Contact, and any new pages added in future.
 *
 * The content editor creates/edits pages here.
 * The Next.js frontend fetches and renders them.
 * No developer involvement needed for new pages.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'status', 'updatedAt'],
    description: 'Site pages — create new pages here without touching code.',
    group: 'Content',
    preview: (doc) => {
      if (doc?.slug) return `${process.env.NEXT_PUBLIC_SITE_URL}/${doc.slug}`
      return null
    },
  },
  versions: {
    drafts: true, // Enable draft/publish workflow
  },
  access: {
    read: ({ req }) => {
      // Published pages are public; drafts require authentication
      if (req.user) return true
      return { _status: { equals: 'published' } }
    },
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    // ── Identity ──────────────────────────────────────────────────────────────
    {
      name: 'title',
      label: 'Page Title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      label: 'URL Slug',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description: 'URL path for this page (e.g. "alchemist" → /alchemist). Use "home" for the homepage.',
      },
    },

    // ── SEO ───────────────────────────────────────────────────────────────────
    {
      name: 'seo',
      label: 'SEO',
      type: 'group',
      fields: [
        {
          name: 'metaTitle',
          label: 'Meta Title',
          type: 'text',
          admin: {
            description: 'Defaults to page title if left blank.',
          },
        },
        {
          name: 'metaDescription',
          label: 'Meta Description',
          type: 'textarea',
          admin: {
            description: 'Shown in search engine results. Keep under 160 characters.',
          },
        },
        {
          name: 'ogImage',
          label: 'Social Share Image',
          type: 'upload',
          relationTo: 'media',
        },
      ],
    },

    // ── Hero ──────────────────────────────────────────────────────────────────
    {
      name: 'hero',
      label: 'Hero Section',
      type: 'group',
      fields: [
        {
          name: 'heroImage',
          label: 'Hero Image',
          type: 'upload',
          relationTo: 'media',
        },
        {
          name: 'heroHeading',
          label: 'Heading',
          type: 'text',
        },
        {
          name: 'heroSubheading',
          label: 'Subheading',
          type: 'text',
        },
      ],
    },

    // ── Content Blocks ────────────────────────────────────────────────────────
    {
      name: 'layout',
      label: 'Page Content',
      type: 'blocks',
      admin: {
        description: 'Build the page by adding and arranging content blocks below.',
      },
      blocks: [
        // Rich text block
        {
          slug: 'content',
          labels: { singular: 'Rich Text', plural: 'Rich Text Blocks' },
          fields: [
            {
              name: 'richText',
              type: 'richText',
            },
          ],
        },
        // Product grid block (for the Products/HotStuff page)
        {
          slug: 'productGrid',
          labels: { singular: 'Product Grid', plural: 'Product Grids' },
          fields: [
            {
              name: 'heading',
              type: 'text',
            },
            {
              name: 'products',
              label: 'Products to Show',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              admin: {
                description: 'Leave empty to show all in-stock products.',
              },
            },
            {
              name: 'showOutOfStock',
              label: 'Show Out-of-Stock Products',
              type: 'checkbox',
              defaultValue: true,
            },
          ],
        },
        // Image + text block
        {
          slug: 'imageText',
          labels: { singular: 'Image + Text', plural: 'Image + Text Blocks' },
          fields: [
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
            },
            {
              name: 'imagePosition',
              label: 'Image Position',
              type: 'select',
              options: [
                { label: 'Left', value: 'left' },
                { label: 'Right', value: 'right' },
              ],
              defaultValue: 'right',
            },
            {
              name: 'text',
              type: 'richText',
            },
          ],
        },
        // Call to action block
        {
          slug: 'cta',
          labels: { singular: 'Call to Action', plural: 'Call to Action Blocks' },
          fields: [
            {
              name: 'heading',
              type: 'text',
            },
            {
              name: 'body',
              type: 'textarea',
            },
            {
              name: 'buttonLabel',
              label: 'Button Label',
              type: 'text',
            },
            {
              name: 'buttonUrl',
              label: 'Button URL',
              type: 'text',
            },
          ],
        },
        // AI Chilli Insight widget block
        {
          slug: 'chilliInsight',
          labels: { singular: 'Chilli Insight Widget', plural: 'Chilli Insight Widgets' },
          fields: [
            {
              name: 'insightEndpoint',
              label: 'Insight API Endpoint',
              type: 'select',
              options: [
                { label: 'Insight Feed 1', value: '/api/insight' },
                { label: 'Insight Feed 2', value: '/api/insight2' },
              ],
            },
          ],
        },
      ],
    },
  ],
}
