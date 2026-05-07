import { RootLayout } from '@payloadcms/next/layouts'
import { importMap } from './admin/importMap'
import { serverFunction } from './serverFunction'
import React from 'react'
import '@payloadcms/next/css'

type Args = {
  children: React.ReactNode
}

export default async function Layout({ children }: Args) {
  const { default: configPromise } = await import('@/payload.config')
  return RootLayout({ config: configPromise, children, importMap, serverFunction })
}
