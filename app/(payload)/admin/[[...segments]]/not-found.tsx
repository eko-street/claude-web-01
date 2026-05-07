import { NotFoundPage } from '@payloadcms/next/views'
import { importMap } from '../importMap'

export default async function NotFound() {
  const { default: config } = await import('@/payload.config')
  return NotFoundPage({
    config,
    importMap,
    params: Promise.resolve({ segments: [] }),
    searchParams: Promise.resolve({}),
  })
}
