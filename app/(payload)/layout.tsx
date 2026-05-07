import { RootLayout } from '@payloadcms/next/layouts'
import configPromise from '@/payload.config'
import { importMap } from './admin/importMap'
import { serverFunction } from './serverFunction'
import React from 'react'
import '@payloadcms/next/css'

type Args = {
  children: React.ReactNode
}

export default function Layout({ children }: Args) {
  return RootLayout({ config: configPromise, children, importMap, serverFunction })
}
