import { NextRequest, NextResponse } from "next/server"
import { validateApiKey } from "@/lib/api-keys"

const UPSTREAM = "https://staging.bitcoinflash.xyz/api/v1"

type Context = { params: Promise<{ path: string[] }> }

// Public routes that don't require a token (user has none yet)
const PUBLIC_PREFIXES = [
  "auth/login",
  "auth/register",
  "auth/verify-otp",
  "auth/regenerate-otp",
  "auth/reactivate",
  "auth/password",
]

function isPublicRoute(segments: string[]): boolean {
  const joined = segments.join("/")
  return PUBLIC_PREFIXES.some((prefix) => joined.startsWith(prefix))
}

function authenticateRequest(req: NextRequest): {
  valid: boolean
  merchantId?: string
  authMethod?: 'bearer' | 'api_key'
  error?: string
} {
  const authHeader = req.headers.get("authorization")
  const apiKeyHeader = req.headers.get("x-api-key")

  // Mode 1: Bearer token (X-Staging-User-Id is optional for staging compatibility)
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const userId = req.headers.get("x-staging-user-id") ?? ""
    return { valid: true, merchantId: userId, authMethod: 'bearer' }
  }

  // Mode 2: API Key
  if (apiKeyHeader) {
    const validKey = validateApiKey(apiKeyHeader)
    if (validKey) {
      return { valid: true, merchantId: validKey.merchantId, authMethod: 'api_key' }
    }
  }

  return {
    valid: false,
    error: 'Authentication required. Provide a Bearer token or a valid X-Api-Key header.',
  }
}

async function proxy(req: NextRequest, context: Context) {
  const { path: segments } = await context.params

  // 1. Skip auth check for public routes
  if (!isPublicRoute(segments)) {
    const auth = authenticateRequest(req)
    if (!auth.valid) {
      return NextResponse.json({ error: auth.error }, { status: 401 })
    }
  }

  // 2. Forward vers le backend Flash
  const url = `${UPSTREAM}/${segments.join("/")}`

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }

  // Forward Authorization and staging headers if present
  const authHeader = req.headers.get("authorization")
  if (authHeader) headers["Authorization"] = authHeader

  const stagingUserId = req.headers.get("x-staging-user-id")
  if (stagingUserId) headers["X-Staging-User-Id"] = stagingUserId

  const init: RequestInit = { method: req.method, headers }

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.text()
  }

  try {
    const upstream = await fetch(url, init)
    const text = await upstream.text()
    let body: unknown
    try { body = JSON.parse(text) } catch { body = { message: text } }
    return NextResponse.json(body, { status: upstream.status })
  } catch (err) {
    return NextResponse.json(
      {
        error: "Unable to reach Flash backend",
        detail: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 502 }
    )
  }
}

export async function GET(req: NextRequest, ctx: Context) { return proxy(req, ctx) }
export async function POST(req: NextRequest, ctx: Context) { return proxy(req, ctx) }
export async function PUT(req: NextRequest, ctx: Context) { return proxy(req, ctx) }
export async function PATCH(req: NextRequest, ctx: Context) { return proxy(req, ctx) }
export async function DELETE(req: NextRequest, ctx: Context) { return proxy(req, ctx) }
