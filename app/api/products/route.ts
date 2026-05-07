// ─────────────────────────────────────────────────────────────────────────────
// app/api/products/route.ts
//
// GET /api/products
// Returns the product catalogue from Payload.
// The frontend shoppingCartManager.js fetches this once on load
// instead of using hardcoded constants — single source of truth.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function GET() {
  try {
    const payload = await getPayload({ config })

    const { docs } = await payload.find({
      collection: 'products',
      limit: 100,
      sort: 'productId',
    })

    // Return in the shape shoppingCartManager.js expects
    const catalogue = docs.map(p => ({
      id:          p.productId,
      name:        p.name,
      displayName: p.displayName,
      price:       p.price,
      ship:        p.ship,
      desc:        p.displayName,
      relUrl:      p.relativeUrl,
      stockStatus: p.stockStatus,
      maxPerOrder: p.maxPerOrder ?? 10,
      image:       (p.image as { url?: string })?.url ?? null,
    }))

    // Cache for 60 seconds — products don't change frequently
    return NextResponse.json(catalogue, {
      headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' },
    })
  } catch (err) {
    console.error('[/api/products]', err)
    return NextResponse.json({ error: 'Failed to load products' }, { status: 500 })
  }
}
