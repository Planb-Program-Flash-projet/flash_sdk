/**
 * FlashAPI — Client HTTP léger basé sur fetch()
 * Utilisé uniquement par le build CDN pour éviter le poids d'axios
 */

const BASE_URL = 'https://staging.bitcoinflash.xyz/api/v1'

let authToken: string | null = null
let stagingUserId: string | null = null

export function setToken(token: string): void {
  authToken = token
}

export function setUserId(id: string): void {
  stagingUserId = id
}

async function request<T>(path: string, body?: Record<string, unknown>): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`
  }
  if (stagingUserId) {
    headers['X-Staging-User-Id'] = stagingUserId
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }))
    throw new Error(err.message || `HTTP ${res.status}`)
  }

  const data = await res.json()
  return (data.transaction || data.data?.transaction || data.data || data) as T
}

export interface MockTransaction {
  id: string
  reference: string
  type: 'BUY_BITCOIN' | 'SELL_BITCOIN'
  amount_xof: string
  amount_satoshi: string
  exchange_rate: number
  status: 'PENDING' | 'COMPLETED' | 'FAILED'
  receiver_address: string
  created_at: string
}

export async function createPayment(params: {
  amount: number
  phoneNumber: string
  operator: string
  receiverAddress: string
  description?: string
}): Promise<MockTransaction> {
  return request('/transactions/create', {
    amount: params.amount,
    number: params.phoneNumber,
    type: 'BUY_BITCOIN',
    receiver_address: params.receiverAddress,
  })
}

export async function mockPayment(params: {
  amount: number
  phoneNumber: string
  operator: string
  receiverAddress?: string
  description?: string
}): Promise<MockTransaction> {
  const delay = 1000 + Math.random() * 1000
  await new Promise(r => setTimeout(r, delay))

  const randomId = Math.random().toString(36).substring(2, 10)
  return {
    id: `mock_${randomId}`,
    reference: `FL-${Date.now()}-${randomId.toUpperCase()}`,
    type: 'BUY_BITCOIN',
    amount_xof: params.amount.toString(),
    amount_satoshi: Math.floor(params.amount * 2.6).toString(),
    exchange_rate: 0.384,
    status: 'COMPLETED',
    receiver_address: params.receiverAddress || 'merchant@bitcoinflash.xyz',
    created_at: new Date().toISOString(),
  }
}
