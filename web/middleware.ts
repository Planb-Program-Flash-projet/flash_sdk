import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware -- desactive pour l'instant car le token est dans localStorage
 * et le middleware ne peut pas lire localStorage (cote serveur).
 *
 * L'AuthGuard cote client gere la protection des pages.
 *
 * Pour une vraie protection serveur, il faudrait :
 * 1. Stocker le token dans un cookie httpOnly lors du login
 * 2. Verifier ce cookie ici
 */
export function middleware(request: NextRequest) {
  return NextResponse.next()
}

export const config = {
  // Matcher vide -- aucune interception
  matcher: [],
}
