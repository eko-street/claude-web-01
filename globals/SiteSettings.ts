import { GlobalConfig } from 'payload'

const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  fields: [
    {
      name: 'siteName',
      type: 'text',
      required: true,
      defaultValue: 'Eko Street',
    },
    {
      name: 'siteDescription',
      type: 'textarea',
    },
  ],
}

export { SiteSettings }
export default SiteSettings
