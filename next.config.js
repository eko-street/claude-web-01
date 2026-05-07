const path = require('path');
const { withPayload } = require('@payloadcms/next/withPayload');

/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [
    'payload',
    '@payloadcms/db-postgres',
    '@payloadcms/richtext-lexical',
    '@payloadcms/email-nodemailer',
    'tsx',
  ],
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname),
    };
    return config;
  },
};

module.exports = withPayload(nextConfig);
