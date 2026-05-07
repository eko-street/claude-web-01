import type { Metadata } from 'next'
import { RootPage, generatePageMetadata } from '@payloadcms/next/views'
import { importMap } from '../importMap'

type Args = {
  params: Promise<{ segments: string[] }>
  searchParams: Promise<{ [key: string]: string | string[] }>
}

export async function generateMetadata({ params, searchParams }: Args): Promise<Metadata> {
  const { default: configPromise } = await import('@/payload.config')
  return generatePageMetadata({ config: configPromise, params, searchParams })
}

async function Page({ params, searchParams }: Args) {
  const { default: configPromise } = await import('@/payload.config')
  return RootPage({ config: configPromise, params, searchParams, importMap })
}

export default Page
