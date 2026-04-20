'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Sidebar, { type ActivePage } from '@/components/Sidebar'

interface ApiKey {
  id: string
  name: string
  environment: 'live' | 'test'
  active: boolean
  lastUsedAt: string | null
  createdAt: string
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [newKeyEnv, setNewKeyEnv] = useState<'live' | 'test'>('test')
  const [newKey, setNewKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetchKeys()
  }, [])

  async function fetchKeys() {
    try {
      const userId = localStorage.getItem('flash_user_id')
      if (!userId) return

      const res = await fetch(`/api/keys?merchantId=${userId}`)
      const data = await res.json()
      setKeys(data.keys || [])
    } catch {
      console.error('Erreur chargement des clefs')
    } finally {
      setLoading(false)
    }
  }

  async function createKey() {
    if (!newKeyName) return
    setError('')
    setSaving(true)

    try {
      const userId = localStorage.getItem('flash_user_id')
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantId: userId,
          name: newKeyName,
          environment: newKeyEnv,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setNewKey(data.key || '')
      // Ne pas fermer le formulaire — l'utilisateur doit voir la clef
      // Le bouton changera en "Termine" pour fermer
      fetchKeys()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function revokeKey(id: string) {
    if (!confirm('Revoquer cette clef ? Elle ne pourra plus etre utilisee.')) return

    try {
      const userId = localStorage.getItem('flash_user_id')
      const res = await fetch(`/api/keys/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchantId: userId }),
      })
      if (!res.ok) throw new Error('Echec de la revocation')
      fetchKeys()
    } catch {
      console.error('Erreur revocation')
    }
  }

  function copyKey(key: string) {
    navigator.clipboard.writeText(key)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar active={'webhooks' as ActivePage} />

      <main className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between border-b border-gray-50">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Cles API</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Gere les clefs API pour integrer Flash a vos applications
            </p>
          </div>
          <button
            onClick={() => { setShowForm(true); setNewKey(''); setError('') }}
            className="bg-[#1C28F0] text-white text-sm font-bold py-3 px-5 rounded-xl hover:bg-[#1520C8] transition-colors flex items-center gap-2"
          >
            <span className="text-lg leading-none">+</span>
            Nouvelle clef
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 px-6 py-5">
          <div className="max-w-4xl">
            {/* Formulaire de creation */}
            {showForm && (
              <div className="bg-white border border-gray-100 rounded-2xl p-6 mb-5">
                <h2 className="text-sm font-bold text-gray-900 mb-4">
                  Nouvelle clef API
                </h2>

                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 tracking-wide">
                    NOM DE LA CLEF
                  </label>
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="Ex: WooCommerce, Application mobile..."
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#1C28F0] focus:ring-2 focus:ring-[#1C28F0]/10 transition-all"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 tracking-wide">
                    ENVIRONNEMENT
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setNewKeyEnv('test')}
                      className={`border-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                        newKeyEnv === 'test'
                          ? 'border-[#1C28F0] bg-[#EEF0FE] text-[#1C28F0]'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      Test (sk_test_...)
                    </button>
                    <button
                      onClick={() => setNewKeyEnv('live')}
                      className={`border-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                        newKeyEnv === 'live'
                          ? 'border-[#1C28F0] bg-[#EEF0FE] text-[#1C28F0]'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      Production (sk_live_...)
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-xs text-red-600 mb-4">
                    {error}
                  </div>
                )}

                {newKey && (
                  <div className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl p-4 mb-4">
                    <p className="text-xs font-semibold text-[#1C28F0] mb-2 tracking-wide">
                      CLEF GENREE (COPIEZ-LA MAINTENANT)
                    </p>
                    <div className="flex gap-2 items-center">
                      <code className="flex-1 bg-white rounded-lg px-3 py-2 text-xs font-mono text-gray-800 break-all border border-gray-100">
                        {newKey}
                      </code>
                      <button
                        onClick={() => copyKey(newKey)}
                        className="text-[10px] font-semibold text-[#1C28F0] hover:underline whitespace-nowrap"
                      >
                        {copied ? 'Copie' : 'Copier'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  {newKey ? (
                    <button
                      onClick={() => {
                        setShowForm(false)
                        setNewKey('')
                        setNewKeyName('')
                      }}
                      className="bg-[#1C28F0] text-white text-sm font-bold py-2.5 px-5 rounded-xl hover:bg-[#1520C8] transition-colors"
                    >
                      Termine
                    </button>
                  ) : (
                    <button
                      onClick={createKey}
                      disabled={saving || !newKeyName}
                      className="bg-[#1C28F0] text-white text-sm font-bold py-2.5 px-5 rounded-xl hover:bg-[#1520C8] transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {saving ? 'Generation...' : 'Generer'}
                    </button>
                  )}
                  {!newKey && (
                    <button
                      onClick={() => setShowForm(false)}
                      className="border border-gray-200 text-gray-600 text-sm px-5 py-2.5 rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      Annuler
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Liste des clefs */}
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <svg className="animate-spin w-6 h-6 text-[#1C28F0]" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                </svg>
              </div>
            ) : keys.length === 0 ? (
              <div className="border border-dashed border-gray-200 rounded-xl py-16 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-[#EEF0FE] rounded-xl flex items-center justify-center mb-3">
                  <svg className="w-6 h-6 text-[#1C28F0]" viewBox="0 0 24 24" fill="none">
                    <path d="M15 7H9C6.24 7 4 9.24 4 12C4 14.76 6.24 17 9 17H15C17.76 17 20 14.76 20 12C20 9.24 17.76 7 15 7Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="12" cy="12" r="2" fill="currentColor"/>
                  </svg>
                </div>
                <p className="text-sm font-bold text-gray-900 mb-1">
                  Aucune clef API
                </p>
                <p className="text-xs text-gray-400 max-w-xs">
                  Creer votre premiere clef pour integrer Flash a vos applications.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                {/* Header du tableau */}
                <div className="bg-gray-50/50 border-b border-gray-100 grid grid-cols-12 px-4 py-2.5">
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-3">
                    NOM
                  </span>
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-2">
                    ENVIRONNEMENT
                  </span>
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-2">
                    STATUT
                  </span>
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-3">
                    DERNIERE UTILISATION
                  </span>
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-2 text-right">
                    ACTIONS
                  </span>
                </div>

                {/* Lignes */}
                {keys.map((key) => (
                  <div
                    key={key.id}
                    className="grid grid-cols-12 px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors items-center"
                  >
                    <div className="col-span-3">
                      <span className="text-sm font-semibold text-gray-900">
                        {key.name}
                      </span>
                    </div>

                    <div className="col-span-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        key.environment === 'test'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-green-50 text-green-700'
                      }`}>
                        {key.environment === 'test' ? 'Test' : 'Production'}
                      </span>
                    </div>

                    <div className="col-span-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        key.active
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {key.active ? 'Active' : 'Revoquee'}
                      </span>
                    </div>

                    <div className="col-span-3">
                      <span className="text-xs text-gray-400">
                        {key.lastUsedAt
                          ? new Date(key.lastUsedAt).toLocaleString('fr-FR')
                          : 'Jamais utilisee'}
                      </span>
                    </div>

                    <div className="col-span-2 text-right">
                      {key.active && (
                        <button
                          onClick={() => revokeKey(key.id)}
                          className="text-[10px] font-semibold text-red-600 hover:underline"
                        >
                          Revoquer
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Documentation */}
            <div className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl p-5 mt-5">
              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">
                COMMENT UTILISER VOTRE CLEF API
              </h3>
              <div className="bg-[#0d1b3e] rounded-xl p-4 overflow-x-auto mb-4">
                <pre className="text-xs text-gray-300 font-mono leading-relaxed">
{`// Exemple d'utilisation avec l'API Gateway
const response = await fetch('https://votre-gateway.com/api/proxy/auth/me', {
  headers: {
    'X-Api-Key': 'sk_live_votre_clef_ici',
    'Content-Type': 'application/json'
  }
})

const data = await response.json()
console.log(data) // { name: 'John', email: 'john@example.com', ... }`}
                </pre>
              </div>
              <div className="text-xs text-gray-500 space-y-2">
                <p>
                  <strong className="text-gray-700">Header requis:</strong> X-Api-Key: {'<'}votre_clef{'>'}
                </p>
                <p>
                  <strong className="text-gray-700">Limite:</strong> 5 clefs actives maximum par marchand
                </p>
                <p>
                  <strong className="text-gray-700">Securite:</strong> Les clefs revoquees sont definitivement inactivees
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-6 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <Image unoptimized src="/flash-logo.png" alt="Flash" width={60} height={18} className="h-4 w-auto" />
            <span>© 2024. All rights reserved.</span>
          </div>
          <div className="flex gap-3">
            {['Privacy Policy', 'Terms of Service', 'Status', 'Security'].map((item) => (
              <a key={item} href="#" className="text-[10px] text-gray-400 hover:text-gray-600">{item}</a>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
