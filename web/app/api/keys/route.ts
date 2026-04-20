/**
 * Routes API pour la gestion des clefs API dans le dashboard
 *
 * POST /api/keys          — Creer une nouvelle clef
 * GET  /api/keys          — Lister les clefs du marchand
 * DELETE /api/keys/:id    — Revoquer une clef
 */

import { NextRequest, NextResponse } from 'next/server'
import { generateApiKey, listApiKeys, revokeApiKey, countActiveKeys } from '@/lib/api-keys'

// GET /api/keys — Lister les clefs du marchand
export async function GET(request: NextRequest) {
  const merchantId = request.nextUrl.searchParams.get('merchantId')

  if (!merchantId) {
    return NextResponse.json({ error: 'merchantId requis' }, { status: 400 })
  }

  const keys = listApiKeys(merchantId)
  return NextResponse.json({ keys, count: keys.length })
}

// POST /api/keys — Creer une nouvelle clef
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { merchantId, name, environment } = body

    if (!merchantId || !name) {
      return NextResponse.json(
        { error: 'merchantId et name sont requis' },
        { status: 400 }
      )
    }

    // Limite de 5 clefs actives par marchand
    const count = countActiveKeys(merchantId)
    if (count >= 5) {
      return NextResponse.json(
        { error: 'Limite de 5 clefs actives atteinte' },
        { status: 429 }
      )
    }

    const apiKey = generateApiKey({
      merchantId,
      name,
      environment: environment === 'test' ? 'test' : 'live',
    })

    // Retourner la clef complete une seule fois
    return NextResponse.json(
      {
        id: apiKey.id,
        key: apiKey.key,
        name: apiKey.name,
        environment: apiKey.environment,
        createdAt: apiKey.createdAt,
        message: 'Conservez cette clef en securite. Elle ne sera plus jamais affichee.',
      },
      { status: 201 }
    )
  } catch {
    return NextResponse.json(
      { error: 'Erreur lors de la generation de la clef' },
      { status: 500 }
    )
  }
}

// DELETE /api/keys/:id — Revoquer une clef
export async function DELETE(request: NextRequest) {
  const url = new URL(request.url)
  const segments = url.pathname.split('/')
  const id = segments[segments.length - 1]

  try {
    const body = await request.json()
    const { merchantId } = body

    if (!merchantId) {
      return NextResponse.json(
        { error: 'merchantId est requis' },
        { status: 400 }
      )
    }

    const success = revokeApiKey(id, merchantId)
    if (!success) {
      return NextResponse.json(
        { error: 'Clef non trouvee ou deja revoquee' },
        { status: 404 }
      )
    }

    return NextResponse.json({ message: 'Clef revoquee avec succes' })
  } catch {
    return NextResponse.json(
      { error: 'Erreur lors de la revocation' },
      { status: 500 }
    )
  }
}
