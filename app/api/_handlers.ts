// ─────────────────────────────────────────────────────────────────────────────
// app/api/insight/route.ts  — carries over from power-pull.js unchanged
// app/api/insight2/route.ts — carries over from power-pull.js unchanged
// app/api/health/route.ts   — carries over from power-pull.js unchanged
// app/api/log-event/route.ts — PayPal webhook handler
// ─────────────────────────────────────────────────────────────────────────────

// COPY THIS FILE, save as app/api/insight/route.ts

import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

const INSIGHT_FILE  = path.join(process.cwd(), 'data',  'insight.json')
const INSIGHT_FILE2 = path.join(process.cwd(), 'data2', 'insight2.json')

/** GET /api/insight */
export async function GET_insight() {
  try {
    if (!fs.existsSync(INSIGHT_FILE)) {
      return NextResponse.json(
        { error: "No insight available yet. Run 'npm run generate' first." },
        { status: 404 }
      )
    }
    const data    = fs.readFileSync(INSIGHT_FILE, 'utf-8')
    const insight = JSON.parse(data)
    return NextResponse.json(insight)
  } catch (err) {
    console.error('[/api/insight]', err)
    return NextResponse.json({ error: 'Failed to load insight' }, { status: 500 })
  }
}

/** GET /api/insight2 */
export async function GET_insight2() {
  try {
    if (!fs.existsSync(INSIGHT_FILE2)) {
      return NextResponse.json(
        { error: "No insight2 available yet. Run 'npm run generate' first." },
        { status: 404 }
      )
    }
    const data    = fs.readFileSync(INSIGHT_FILE2, 'utf-8')
    const insight = JSON.parse(data)
    return NextResponse.json(insight)
  } catch (err) {
    console.error('[/api/insight2]', err)
    return NextResponse.json({ error: 'Failed to load insight2' }, { status: 500 })
  }
}

/** GET /api/health */
export async function GET_health() {
  return NextResponse.json({
    status:    'ok',
    timestamp: new Date().toISOString(),
    version:   process.env.npm_package_version ?? 'unknown',
  })
}

/** POST /api/log-event  — PayPal webhook events */
export async function POST_logEvent(req: Request) {
  const body = await req.json()

  if (!body?.id || !body?.event_type) {
    return NextResponse.json({ status: 'Bad Request' }, { status: 403 })
  }

  // Log to console (captured by PM2/systemd on the Ubuntu server)
  console.log(`[PayPal webhook] ${body.event_type}`, JSON.stringify(body))

  // Optionally forward to an alerting channel, or store in Payload:
  // await payload.create({ collection: 'webhookEvents', data: body })

  return NextResponse.json({ status: 'OK' })
}

/*
──────────────────────────────────────────────────────────────────────────────
  HOW TO USE THESE FUNCTIONS:
  Each function above maps to its own route file. Create these files:

  app/api/insight/route.ts
  ─────────────────────────
  import { GET_insight as GET } from '../_handlers'
  export { GET }

  app/api/insight2/route.ts
  ──────────────────────────
  import { GET_insight2 as GET } from '../_handlers'
  export { GET }

  app/api/health/route.ts
  ───────────────────────
  import { GET_health as GET } from '../_handlers'
  export { GET }

  app/api/log-event/route.ts
  ──────────────────────────
  import { POST_logEvent as POST } from '../_handlers'
  export { POST }

  OR — just create each file directly with the function body inlined.
──────────────────────────────────────────────────────────────────────────────
*/
