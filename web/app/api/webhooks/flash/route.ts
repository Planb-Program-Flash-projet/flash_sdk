/**
 * Webhook Handler — Reçoit les notifications de paiement du backend Flash
 * et les transmet au site marchand
 *
 * Le backend Flash appelle : https://votre-site.com/api/webhooks/flash
 * Ce handler vérifie la signature, puis notifie le marchand via callbacks
 */

import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

// ── Configuration ───────────────────────────────────────────────────────────

interface WebhookEndpoint {
  id: string
  merchantId: string
  url: string
  secret: string
  active: boolean
  events: string[]
  createdAt: string
}

// Stockage en mémoire (en prod : base de données)
const webhookEndpoints = new Map<string, WebhookEndpoint>()

// ── Signature Verification ──────────────────────────────────────────────────

function verifySignature(
  payload: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature) return false

  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex')

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  )
}

// ── Webhook Relay ───────────────────────────────────────────────────────────

async function relayWebhook(
  merchantUrl: string,
  payload: any,
  signature: string,
  attempt = 1
): Promise<boolean> {
  if (attempt > 3) {
    console.error(`[Webhook] Échec après 3 tentatives : ${merchantUrl}`)
    return false
  }

  try {
    const res = await fetch(merchantUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Flash-Signature': signature,
        'X-Flash-Attempt': attempt.toString(),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    })

    if (res.ok) {
      console.log(`[Webhook] Livré : ${merchantUrl} (tentative ${attempt})`)
      return true
    }

    if (res.status >= 400 && res.status < 500) {
      console.warn(`[Webhook] Erreur client ${res.status} : ${merchantUrl}`)
      return false
    }

    console.warn(
      `[Webhook] Erreur ${res.status}, retry ${attempt}/3 : ${merchantUrl}`
    )
    await new Promise((r) => setTimeout(r, attempt * 2000))
    return relayWebhook(merchantUrl, payload, signature, attempt + 1)
  } catch (err) {
    console.error(
      `[Webhook] Erreur réseau, retry ${attempt}/3 : ${merchantUrl}`,
      err
    )
    await new Promise((r) => setTimeout(r, attempt * 2000))
    return relayWebhook(merchantUrl, payload, signature, attempt + 1)
  }
}

// Exposer pour les routes admin
export { webhookEndpoints, verifySignature, relayWebhook }
export type { WebhookEndpoint }

// ── GET — Lister les webhooks ───────────────────────────────────────────────

export async function GET() {
  const endpoints = Array.from(webhookEndpoints.values()).map(
    ({ secret, ...safe }) => safe
  )
  return NextResponse.json({ endpoints })
}

// ── POST — Recevoir un webhook du backend Flash ─────────────────────────────

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('X-Flash-Signature')
  const webhookId = request.headers.get('X-Webhook-Id')

  // Vérifier la signature
  const endpoint = webhookId
    ? webhookEndpoints.get(webhookId)
    : null

  if (endpoint && !verifySignature(body, signature, endpoint.secret)) {
    console.error('[Webhook] Signature invalide')
    return NextResponse.json({ error: 'Signature invalide' }, { status: 401 })
  }

  // Parser le payload
  let payload: any
  try {
    payload = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'JSON invalide' }, { status: 400 })
  }

  console.log('[Webhook] Reçu :', {
    type: payload.type,
    status: payload.status,
    reference: payload.reference,
  })

  // Transmettre au marchand
  if (endpoint && endpoint.active) {
    const sig = crypto
      .createHmac('sha256', endpoint.secret)
      .update(body)
      .digest('hex')

    relayWebhook(endpoint.url, payload, sig)
  }

  return NextResponse.json({ received: true })
}
