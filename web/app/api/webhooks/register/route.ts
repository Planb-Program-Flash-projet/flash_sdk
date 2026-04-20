/**
 * Webhook Admin API — Enregistrer/supprimer des endpoints webhook
 *
 * POST /api/webhooks/register
 * DELETE /api/webhooks/delete/:id
 */

import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { webhookEndpoints } from '../flash/route'

// ── POST /api/webhooks/register ─────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { merchantId, url, events = ['payment.completed'] } = body

  if (!merchantId || !url) {
    return NextResponse.json(
      { error: 'merchantId et url requis' },
      { status: 400 }
    )
  }

  // Générer un secret HMAC
  const secret = crypto.randomBytes(32).toString('hex')

  const endpoint = {
    id: `wh_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    merchantId,
    url,
    secret,
    active: true,
    events,
    createdAt: new Date().toISOString(),
  }

  webhookEndpoints.set(endpoint.id, endpoint)

  // Retourner le secret une seule fois
  return NextResponse.json({
    id: endpoint.id,
    url: endpoint.url,
    secret,
    events: endpoint.events,
    message: 'Webhook enregistré. Gardez le secret en sécurité !',
  })
}

// ── DELETE /api/webhooks/:id ────────────────────────────────────────────────

export async function DELETE(request: NextRequest) {
  const url = new URL(request.url)
  const id = url.pathname.split('/').pop()

  if (!id) {
    return NextResponse.json(
      { error: 'ID webhook requis' },
      { status: 400 }
    )
  }

  const deleted = webhookEndpoints.delete(id)
  if (!deleted) {
    return NextResponse.json(
      { error: 'Webhook non trouvé' },
      { status: 404 }
    )
  }

  return NextResponse.json({ deleted: true })
}
