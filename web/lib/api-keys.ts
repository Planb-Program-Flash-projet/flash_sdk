/**
 * API Key Manager — Gestion des clefs API marchandes
 *
 * Stockage persistant via fichier JSON
 * Emplacement : /tmp/flash-api-keys.json (dev) ou configurable via env
 */

import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import os from 'os'

export interface ApiKey {
  id: string
  key: string
  merchantId: string
  name: string
  environment: 'live' | 'test'
  active: boolean
  lastUsedAt: string | null
  createdAt: string
  revokedAt: string | null
}

interface ApiKeyStore {
  keys: Record<string, ApiKey>
}

// Fichier de stockage persistant
const STORAGE_DIR = process.env.FLASH_KEYS_DIR || os.tmpdir()
const STORAGE_FILE = path.join(STORAGE_DIR, 'flash-api-keys.json')

// Cache en mémoire
let cache: ApiKeyStore | null = null

function loadStore(): ApiKeyStore {
  if (cache) return cache

  try {
    if (fs.existsSync(STORAGE_FILE)) {
      const data = fs.readFileSync(STORAGE_FILE, 'utf-8')
      cache = JSON.parse(data)
    } else {
      cache = { keys: {} }
    }
  } catch {
    cache = { keys: {} }
  }

  return cache!
}

function saveStore(): void {
  if (!cache) return

  try {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(cache, null, 2), 'utf-8')
  } catch (err) {
    console.error('[API Keys] Failed to save store:', err)
  }
}

/**
 * Generer une nouvelle clef API
 */
export function generateApiKey(params: {
  merchantId: string
  name: string
  environment?: 'live' | 'test'
}): ApiKey {
  const prefix = params.environment === 'test' ? 'sk_test' : 'sk_live'
  const randomPart = crypto.randomBytes(24).toString('hex')
  const key = `${prefix}_${randomPart}`

  const apiKey: ApiKey = {
    id: crypto.randomUUID(),
    key,
    merchantId: params.merchantId,
    name: params.name,
    environment: params.environment || 'live',
    active: true,
    lastUsedAt: null,
    createdAt: new Date().toISOString(),
    revokedAt: null,
  }

  const store = loadStore()
  store.keys[apiKey.id] = apiKey
  saveStore()

  return apiKey
}

/**
 * Valider une clef API et retourner les infos du marchand
 */
export function validateApiKey(key: string): ApiKey | null {
  const store = loadStore()

  for (const apiKey of Object.values(store.keys)) {
    if (apiKey.key === key && apiKey.active) {
      apiKey.lastUsedAt = new Date().toISOString()
      store.keys[apiKey.id] = apiKey
      saveStore()
      return apiKey
    }
  }
  return null
}

/**
 * Lister les clefs d'un marchand (sans la clef complete)
 */
export function listApiKeys(merchantId: string): Omit<ApiKey, 'key'>[] {
  const store = loadStore()

  return Object.values(store.keys)
    .filter(k => k.merchantId === merchantId)
    .map(({ key, ...safe }) => safe)
}

/**
 * Revoquer une clef
 */
export function revokeApiKey(keyId: string, merchantId: string): boolean {
  const store = loadStore()
  const apiKey = store.keys[keyId]

  if (!apiKey || apiKey.merchantId !== merchantId) return false

  apiKey.active = false
  apiKey.revokedAt = new Date().toISOString()
  store.keys[keyId] = apiKey
  saveStore()

  return true
}

/**
 * Compter les clefs actives d'un marchand
 */
export function countActiveKeys(merchantId: string): number {
  const store = loadStore()

  return Object.values(store.keys)
    .filter(k => k.merchantId === merchantId && k.active).length
}
