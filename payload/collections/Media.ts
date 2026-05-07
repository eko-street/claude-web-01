import type { CollectionConfig } from 'payload'

/**
 * Media Collection
 *
 * Central image/asset library used across Products and Pages.
 * Payload handles resizing, format conversion and serving.
 * Images uploaded here are referenced by Products and Pages —
 * no hardcoded image paths in code.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Content',
    description: 'Images and assets. Upload once, reference everywhere.',
  },
  access: {
    read: () => true, // All media is publicly readable
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  upload: {
    staticDir: '../public/media',  // Served by Next.js from /public/media
    imageSizes: [
      // Thumbnail for product listings
      { name: 'thumbnail', width: 400, height: 400, position: 'centre' },
      // Card size for product grids
      { name: 'card', width: 800, height: 800, position: 'centre' },
      // Hero/banner images
      { name: 'hero', width: 2000, height: 1200, position: 'centre' },
      // Open Graph social share
      { name: 'og', width: 1200, height: 630, position: 'centre' },
    ],
    adminThumbnail: 'thumbnail',
    mimeTypes: ['image/*'],
  },
  fields: [
    {
      name: 'alt',
      label: 'Alt Text',
      type: 'text',
      required: true,
      admin: {
        description: 'Describe the image for screen readers and SEO.',
      },
    },
    {
      name: 'caption',
      label: 'Caption',
      type: 'text',
    },
  ],
}
