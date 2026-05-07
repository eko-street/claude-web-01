import { CollectionConfig } from 'payload'

const Orders: CollectionConfig = {
  slug: 'orders',
  fields: [
    {
      name: 'status',
      type: 'text',
    },
  ],
}

export default Orders
