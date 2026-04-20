'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Sidebar, { type ActivePage } from '@/components/Sidebar'

interface Webhook {
  id: string
  merchantId: string
  url: string
  active: boolean
  events: string[]
  createdAt: string
}

export default function WebhooksPage() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [newUrl, setNewUrl] = useState('')
  const [newSecret, setNewSecret] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetchWebhooks()
  }, [])

  async function fetchWebhooks() {
    try {
      const res = await fetch('/api/webhooks/flash')
      const data = await res.json()
      setWebhooks(data.endpoints || [])
    } catch {
      console.error('Erreur chargement webhooks')
    } finally {
      setLoading(false)
    }
  }

  async function registerWebhook() {
    if (!newUrl) return
    setError('')
    setSaving(true)

    try {
      const res = await fetch('/api/webhooks/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantId: 'demo_akossiwa',
          url: newUrl,
          events: ['payment.completed', 'payment.pending', 'payment.failed'],
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setNewSecret(data.secret)
      setShowForm(false)
      setNewUrl('')
      fetchWebhooks()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteWebhook(id: string) {
    if (!confirm('Supprimer ce webhook ?')) return
    try {
      const res = await fetch(`/api/webhooks/register?id=${id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Échec de la suppression')
      fetchWebhooks()
    } catch {
      console.error('Erreur suppression')
    }
  }

  function copySecret(secret: string) {
    navigator.clipboard.writeText(secret)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar active={'webhooks' as ActivePage} />

      <main className="flex-1 flex flex-col min-h-screen">
        {/* ── Top Bar ────────────────────────────────────────── */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between border-b border-gray-50">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Webhooks</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Recevez des notifications en temps réel sur vos paiements
            </p>
          </div>
          <button
            onClick={() => { setShowForm(true); setNewSecret(''); setError('') }}
            className="bg-[#1C28F0] text-white text-sm font-bold py-3 px-5 rounded-xl hover:bg-[#1520C8] transition-colors flex items-center gap-2"
          >
            <span className="text-lg leading-none">+</span>
            Nouveau webhook
          </button>
        </div>

        {/* ── Content ──────────────────────────────────────────── */}
        <div className="flex-1 px-6 py-5">
          <div className="max-w-4xl">
            {/* Formulaire d'ajout */}
            {showForm && (
              <div className="bg-white border border-gray-100 rounded-2xl p-6 mb-5">
                <h2 className="text-sm font-bold text-gray-900 mb-4">
                  Nouveau webhook
                </h2>

                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 tracking-wide">
                    URL DE VOTRE ENDPOINT
                  </label>
                  <input
                    type="url"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://votre-site.com/webhooks/flash"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#1C28F0] focus:ring-2 focus:ring-[#1C28F0]/10 transition-all"
                  />
                  <p className="text-xs text-gray-400 mt-1.5">
                    Cette URL recevra les notifications de paiement
                  </p>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-xs text-red-600 mb-4">
                    {error}
                  </div>
                )}

                {newSecret && (
                  <div className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl p-4 mb-4">
                    <p className="text-xs font-semibold text-[#1C28F0] mb-2 tracking-wide">
                      SECRET HMAC (COPIEZ-LE MAINTENANT)
                    </p>
                    <div className="flex gap-2 items-center">
                      <code className="flex-1 bg-white rounded-lg px-3 py-2 text-xs font-mono text-gray-800 break-all border border-gray-100">
                        {newSecret}
                      </code>
                      <button
                        onClick={() => copySecret(newSecret)}
                        className="text-[10px] font-semibold text-[#1C28F0] hover:underline whitespace-nowrap"
                      >
                        {copied ? '✓ Copié' : 'Copier'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={registerWebhook}
                    disabled={saving || !newUrl}
                    className="bg-[#1C28F0] text-white text-sm font-bold py-2.5 px-5 rounded-xl hover:bg-[#1520C8] transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                          <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                        </svg>
                        Enregistrement...
                      </>
                    ) : newSecret ? 'Terminé' : 'Enregistrer'}
                  </button>
                  {!newSecret && (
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

            {/* Liste des webhooks */}
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <svg className="animate-spin w-6 h-6 text-[#1C28F0]" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                </svg>
              </div>
            ) : webhooks.length === 0 ? (
              <div className="border border-dashed border-gray-200 rounded-xl py-16 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-[#EEF0FE] rounded-xl flex items-center justify-center mb-3">
                  <svg className="w-6 h-6 text-[#1C28F0]" viewBox="0 0 24 24" fill="none">
                    <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className="text-sm font-bold text-gray-900 mb-1">
                  Aucun webhook configuré
                </p>
                <p className="text-xs text-gray-400 max-w-xs">
                  Ajoutez un endpoint pour recevoir les notifications de paiement en temps réel.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                {/* Header du tableau */}
                <div className="bg-gray-50/50 border-b border-gray-100 grid grid-cols-12 px-4 py-2.5">
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-1">
                    STATUT
                  </span>
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-5">
                    URL
                  </span>
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-4">
                    ÉVÉNEMENTS
                  </span>
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide col-span-2 text-right">
                    ACTIONS
                  </span>
                </div>

                {/* Lignes */}
                {webhooks.map((wh) => (
                  <div
                    key={wh.id}
                    className="grid grid-cols-12 px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors items-center"
                  >
                    {/* Statut */}
                    <div className="col-span-1 flex items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          wh.active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {wh.active ? 'Actif' : 'Inactif'}
                      </span>
                    </div>

                    {/* URL */}
                    <div className="col-span-5">
                      <code className="text-xs text-gray-800 font-mono truncate block">
                        {wh.url}
                      </code>
                    </div>

                    {/* Événements */}
                    <div className="col-span-4 flex gap-1.5 flex-wrap">
                      {wh.events.map((ev) => (
                        <span
                          key={ev}
                          className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>

                    {/* Actions */}
                    <div className="col-span-2 text-right">
                      <button
                        onClick={() => deleteWebhook(wh.id)}
                        className="text-[10px] font-semibold text-red-600 hover:underline"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Documentation */}
            <div className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl p-5 mt-5">
              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">
                COMMENT INTÉGRER LES WEBHOOKS
              </h3>
              <div className="bg-[#0d1b3e] rounded-xl p-4 overflow-x-auto">
                <pre className="text-xs text-gray-300 font-mono leading-relaxed">
{`// Exemple de réception de webhook (Node.js/Express)
const crypto = require('crypto')

app.post('/webhooks/flash', (req, res) => {
  const signature = req.headers['x-flash-signature']
  const payload = JSON.stringify(req.body)

  // Vérifier la signature HMAC
  const expected = crypto
    .createHmac('sha256', VOTRE_SECRET_HMAC)
    .update(payload)
    .digest('hex')

  if (signature !== expected) {
    return res.status(401).send('Signature invalide')
  }

  // Traiter le paiement
  const { type, status, reference, amount_xof } = req.body
  if (type === 'payment' && status === 'COMPLETED') {
    console.log('Paiement réussi :', reference, amount_xof)
    // Mettre à jour la commande...
  }

  res.json({ received: true })
})`}
                </pre>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                Payload reçu :{' '}
                <code className="text-xs text-gray-600">
                  {'{'} type, status, reference, amount_xof, created_at {'}'}
                </code>
              </p>
            </div>
          </div>
        </div>

        {/* ── Footer ─────────────────────────────────────────────── */}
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
