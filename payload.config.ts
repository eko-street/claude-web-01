import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import path from 'path'
import { fileURLToPath } from 'url'

import { Products }    from './payload/collections/Products'
import { Pages }       from './payload/collections/Pages'
import { Media }       from './payload/collections/Media'
import { Orders }      from './payload/collections/Orders'
import { Users }       from './payload/collections/Users'
import { SiteSettings } from './globals/SiteSettings'

const filename = fileURLToPath(import.meta.url)
const dirname  = path.dirname(filename)

export default buildConfig({
  // ── Admin Panel ─────────────────────────────────────────────────────────────
  admin: {
    user: 'users',
    meta: {
      titleSuffix: '— Èkó Street CMS',
    },
    // Payload Studio served at /admin on the same Next.js app
  },

  // ── Collections & Globals ───────────────────────────────────────────────────
  collections: [Products, Pages, Media, Orders, Users],
  globals:     [SiteSettings],

  // ── Rich Text Editor ────────────────────────────────────────────────────────
  editor: lexicalEditor({}),

  // ── Database ────────────────────────────────────────────────────────────────
  // PostgreSQL on the same Ubuntu server. Change connection string in .env.
  // For a lighter single-server setup, swap to sqliteAdapter from @payloadcms/db-sqlite
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI,
    },
  }),

  // ── Secret ──────────────────────────────────────────────────────────────────
  secret: process.env.PAYLOAD_SECRET || '',

  // ── TypeScript output ───────────────────────────────────────────────────────
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },

  // ── Upload directory ────────────────────────────────────────────────────────
  upload: {
    limits: {
      fileSize: 10_000_000, // 10MB
    },
  },

  // ── Email (order confirmations) ─────────────────────────────────────────────
  // Uses nodemailer — same library as the existing power-pull.js
  // but routed through a transactional service (Resend recommended)
  // rather than sendmail, which is unreliable for deliverability.
  email: nodemailerAdapter({
    defaultFromAddress: process.env.MAIL_FROM || 'mailer@eko-street.com',
    defaultFromName:    'Èkó Street',
    skipVerify: true,
    transportOptions: {
      host:   process.env.SMTP_HOST,
      port:   Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    },
  }),

  // ── CORS ────────────────────────────────────────────────────────────────────
  cors: [
    process.env.NEXT_PUBLIC_SITE_URL || 'https://eko-street.com',
  ],

  // ── GraphQL ─────────────────────────────────────────────────────────────────
  graphQL: {
    schemaOutputFile: path.resolve(dirname, 'generated-schema.graphql'),
  },
})
