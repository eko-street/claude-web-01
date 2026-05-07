import type { CollectionConfig } from 'payload'

/**
 * Users Collection
 *
 * Admin users for the Payload CMS dashboard.
 * Content editors and developers have accounts here.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  auth: true, // Enables Payload's built-in auth (JWT, sessions, password reset)
  admin: {
    useAsTitle: 'email',
    group: 'Configuration',
    description: 'CMS admin users.',
  },
  fields: [
    {
      name: 'firstName', label: 'First Name', type: 'text',
    },
    {
      name: 'lastName', label: 'Last Name', type: 'text',
    },
    {
      name: 'role',
      label: 'Role',
      type: 'select',
      options: [
        { label: 'Admin',          value: 'admin' },
        { label: 'Content Editor', value: 'editor' },
      ],
      defaultValue: 'editor',
      required: true,
    },
  ],
}
