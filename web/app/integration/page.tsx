"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api, getToken, getUserId, clearToken } from "@/lib/api";
import Sidebar from "@/components/Sidebar";

// ── Small reusable components ────────────────────────────────────────────────

function CopyBtn({ getText }: { getText: () => string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(getText()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1.5 text-xs font-semibold text-[#1C28F0] hover:text-[#1520C8] transition-colors"
    >
      {copied ? (
        <>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M2 7L5 10L11 3" stroke="#16A34A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-green-600">Copié !</span>
        </>
      ) : (
        <>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
            <path d="M4 3V2a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          Copier
        </>
      )}
    </button>
  );
}

function CodeBlock({
  code,
  lang,
  getCopyText,
}: {
  code: string;
  lang: string;
  getCopyText: () => string;
}) {
  return (
    <div className="relative">
      <div className="absolute top-3 right-3 z-10">
        <CopyBtn getText={getCopyText} />
      </div>
      <pre className="bg-gray-950 text-gray-100 rounded-xl p-5 text-xs leading-relaxed overflow-x-auto font-mono whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

// ── Code templates ────────────────────────────────────────────────────────────

function cdnCode(token: string, userId: string) {
  return `<!-- Flash SDK -->
<script src="https://cdn.bitcoinflash.xyz/flash-sdk.min.js"></script>

<!--
  Configuration Flash SDK
  Obtenez votre token sur : dashboard.flash.xyz
-->
<div id="flash-pay"></div>
<script>
  const flash = new FlashSDK({
    apiKey: '${token}',
    userId: '${userId}'
  })

  new FlashSDK.PaymentButton({
    sdk: flash,
    container: '#flash-pay',
    amount: 5000,
    onSuccess: (tx) => console.log('Paiement reçu !', tx)
  })
</script>`;
}

function npmCode(token: string, userId: string) {
  return `import FlashSDK from 'flash-sdk'

const flash = new FlashSDK({
  apiKey: '${token}',
  userId: '${userId}'
})

// Résoudre la Lightning Address automatiquement
const lightningAddress = await flash.resolveLightningAddress()

// Créer un paiement
const tx = await flash.createPayment({
  amount: 5000,          // montant en XOF
  phoneNumber: '+22997000000',
  operator: 'mtn',       // 'mtn' | 'moov' | 'celtiis'
  onSuccess: (tx) => console.log('Paiement reçu !', tx),
  onError:   (err) => console.error('Erreur :', err),
})`;
}

function wooCode(token: string, userId: string) {
  return `<?php
// Installer le plugin Flash WooCommerce
// Entrez vos credentials dans :
// WooCommerce → Réglages → Paiements → Flash

define('FLASH_API_KEY', '${token}');
define('FLASH_USER_ID', '${userId}');

// Le plugin gère automatiquement :
// - La création des transactions Mobile Money
// - Les webhooks de confirmation
// - La mise à jour des statuts commandes WooCommerce`;
}

// ── Payment test modal ────────────────────────────────────────────────────────

const OPERATORS = [
  { value: "MTN", label: "MTN MoMo", color: "bg-yellow-400" },
  { value: "MOOV", label: "Moov", color: "bg-blue-500" },
  { value: "CELTIIS", label: "Celtiis", color: "bg-green-500" },
] as const;

type Operator = "MTN" | "MOOV" | "CELTIIS";

type TestState =
  | { phase: "form" }
  | { phase: "loading" }
  | { phase: "success"; ref: string; sats: string }
  | { phase: "error"; msg: string };

function TestModal({ onClose }: { onClose: () => void }) {
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("5000");
  const [operator, setOperator] = useState<Operator>("MTN");
  const [state, setState] = useState<TestState>({ phase: "form" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseInt(amount, 10);
    if (!amt || amt <= 0) return;
    if (!phone.trim()) return;
    setState({ phase: "loading" });
    try {
      const res = await api.transactions.create({
        amount: amt,
        phone: phone.trim(),
        operator,
        type: "BUY_BITCOIN",
      });
      const tx = res.transaction ?? res.data?.transaction;
      setState({
        phase: "success",
        ref: tx?.id ?? "—",
        sats: tx?.amount_satoshi ? String(tx.amount_satoshi) : "—",
      });
    } catch (err) {
      setState({ phase: "error", msg: (err as Error).message });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-7 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-gray-900">Tester un paiement</h3>
            <p className="text-xs text-gray-400 mt-0.5">Paiement réel via Flash API</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors text-sm"
          >
            ✕
          </button>
        </div>

        {state.phase === "form" && (
          <form onSubmit={submit} className="space-y-4">
            {/* Operator */}
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-2">
                Opérateur
              </label>
              <div className="grid grid-cols-3 gap-2">
                {OPERATORS.map((op) => (
                  <button
                    key={op.value}
                    type="button"
                    onClick={() => setOperator(op.value)}
                    className={`flex flex-col items-center gap-1.5 border-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
                      operator === op.value
                        ? "border-[#1C28F0] bg-[#EEF0FE] text-[#1C28F0]"
                        : "border-gray-100 text-gray-500 hover:border-gray-200"
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${op.color}`} />
                    {op.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-2">
                Numéro Mobile Money
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="22997000000"
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-[#1C28F0] focus:ring-2 focus:ring-[#1C28F0]/10 transition-all"
              />
            </div>

            {/* Amount */}
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-2">
                Montant (XOF)
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="100"
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#1C28F0] focus:ring-2 focus:ring-[#1C28F0]/10 transition-all"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#1C28F0] text-white font-bold py-3 rounded-xl hover:bg-[#1520C8] transition-colors text-sm"
            >
              Confirmer le paiement →
            </button>
          </form>
        )}

        {state.phase === "loading" && (
          <div className="text-center py-10">
            <div className="w-10 h-10 border-2 border-[#1C28F0] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-gray-500 font-medium">Traitement en cours…</p>
            <p className="text-xs text-gray-400 mt-1">En attente de confirmation Mobile Money</p>
          </div>
        )}

        {state.phase === "success" && (
          <div className="text-center py-6">
            <div className="w-14 h-14 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <path d="M6 14.5L11 19.5L22 8.5" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="font-bold text-gray-900 mb-1">Paiement réussi !</p>
            <p className="text-xs text-gray-400 mb-1">Réf : <span className="font-mono text-gray-700">{state.ref}</span></p>
            {state.sats !== "—" && (
              <p className="text-xs text-gray-400">
                <span className="font-semibold text-[#1C28F0]">{parseInt(state.sats).toLocaleString("fr-FR")} sats</span> reçus
              </p>
            )}
            <button
              onClick={onClose}
              className="mt-5 text-sm text-gray-400 hover:text-gray-600 underline"
            >
              Fermer
            </button>
          </div>
        )}

        {state.phase === "error" && (
          <div className="text-center py-6">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 8v5M12 16h.01" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
                <circle cx="12" cy="12" r="9" stroke="#EF4444" strokeWidth="1.5" />
              </svg>
            </div>
            <p className="font-bold text-red-600 mb-1">Échec du paiement</p>
            <p className="text-xs text-gray-400 max-w-xs mx-auto">{state.msg}</p>
            <div className="flex gap-3 justify-center mt-5">
              <button
                onClick={() => setState({ phase: "form" })}
                className="text-sm font-semibold text-[#1C28F0] hover:underline"
              >
                Réessayer
              </button>
              <button
                onClick={onClose}
                className="text-sm text-gray-400 hover:text-gray-600"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

type Tab = "cdn" | "npm" | "woo";

export default function IntegrationPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<{ name?: string; kyc_status?: string; kyc_verified?: boolean } | null>(null);

  const [token, setToken] = useState("");
  const [userId, setUserId] = useState("");
  const [lightningAddress, setLightningAddress] = useState("");
  const [addrLoading, setAddrLoading] = useState(true);
  const [tokenVisible, setTokenVisible] = useState(false);

  const [tab, setTab] = useState<Tab>("cdn");
  const [showTest, setShowTest] = useState(false);

  useEffect(() => {
    const t = getToken();
    const u = getUserId();
    setToken(t);
    setUserId(u);

    // Resolve lightning address from /auth/me
    api.auth.me()
      .then((me) => {
        setProfile(me);
        const tag = me.flash_tag ?? me.tag ?? "";
        if (tag) setLightningAddress(`${tag}@bitcoinflash.xyz`);
      })
      .catch(() => {})
      .finally(() => setAddrLoading(false));
  }, []);

  function maskedToken(t: string) {
    if (!t) return "—";
    if (t.length <= 16) return "•".repeat(t.length);
    return t.slice(0, 8) + "•".repeat(20) + t.slice(-6);
  }

  // Code with real values injected
  const filledToken = token || "VOTRE_JWT_TOKEN";
  const filledUserId = userId || "VOTRE_USER_ID";

  const CODE: Record<Tab, { display: string; copy: () => string; lang: string }> = {
    cdn: {
      display: cdnCode(
        token ? maskedToken(token) : "VOTRE_JWT_TOKEN",
        userId || "VOTRE_USER_ID"
      ),
      copy: () => cdnCode(filledToken, filledUserId),
      lang: "html",
    },
    npm: {
      display: npmCode(
        token ? maskedToken(token) : "VOTRE_JWT_TOKEN",
        userId || "VOTRE_USER_ID"
      ),
      copy: () => npmCode(filledToken, filledUserId),
      lang: "js",
    },
    woo: {
      display: wooCode(
        token ? maskedToken(token) : "VOTRE_JWT_TOKEN",
        userId || "VOTRE_USER_ID"
      ),
      copy: () => wooCode(filledToken, filledUserId),
      lang: "php",
    },
  };

  const TAB_LABELS: { id: Tab; label: string }[] = [
    { id: "cdn", label: "CDN" },
    { id: "npm", label: "npm / ES Module" },
    { id: "woo", label: "WooCommerce" },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar active="integration" profile={profile ?? undefined} />

      <main className="flex-1 p-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Intégration SDK</h1>
          <p className="text-sm text-gray-400 mt-1">
            Copiez vos credentials et intégrez Flash en quelques lignes de code.
          </p>
        </div>

        {/* ── Section 1 : Credentials ──────────────────────────────────────── */}
        <section className="bg-white border border-gray-100 rounded-2xl mb-6">
          <div className="px-6 py-4 border-b border-gray-50">
            <h2 className="text-sm font-bold text-gray-800">Vos credentials</h2>
            <p className="text-xs text-gray-400 mt-0.5">Ces valeurs sont lues depuis votre session locale.</p>
          </div>

          <div className="px-6 divide-y divide-gray-50">
            {/* JWT Token */}
            <div className="py-4 flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">JWT Bearer Token</p>
                <p className="text-xs font-mono text-gray-800 truncate">
                  {token
                    ? tokenVisible
                      ? token
                      : maskedToken(token)
                    : <span className="text-gray-300 italic">Non connecté</span>
                  }
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {token && (
                  <button
                    onClick={() => setTokenVisible((v) => !v)}
                    className="text-xs font-semibold text-gray-400 hover:text-gray-700 transition-colors"
                  >
                    {tokenVisible ? "Masquer" : "Afficher"}
                  </button>
                )}
                {token && <CopyBtn getText={() => token} />}
              </div>
            </div>

            {/* User ID */}
            <div className="py-4 flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">User ID</p>
                <p className="text-xs font-mono text-gray-800 truncate">
                  {userId || <span className="text-gray-300 italic">—</span>}
                </p>
              </div>
              <div className="shrink-0">
                {userId && <CopyBtn getText={() => userId} />}
              </div>
            </div>

            {/* Lightning Address */}
            <div className="py-4 flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">
                  Lightning Address
                </p>
                <div className="flex items-center gap-2">
                  {addrLoading ? (
                    <div className="w-32 h-3 bg-gray-100 rounded animate-pulse" />
                  ) : lightningAddress ? (
                    <>
                      <span className="text-xs font-mono text-[#1C28F0] font-semibold">
                        ⚡ {lightningAddress}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-gray-300 italic">Résolution échouée</span>
                  )}
                </div>
              </div>
              <div className="shrink-0">
                {lightningAddress && <CopyBtn getText={() => lightningAddress} />}
              </div>
            </div>
          </div>
        </section>

        {/* ── Section 2 : Code d'intégration ───────────────────────────────── */}
        <section className="bg-white border border-gray-100 rounded-2xl mb-6">
          <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-800">Code d'intégration</h2>
              <p className="text-xs text-gray-400 mt-0.5">Vos credentials sont injectés automatiquement dans chaque snippet.</p>
            </div>
            {/* Tab switcher */}
            <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
              {TAB_LABELS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    tab === t.id
                      ? "bg-white text-[#1C28F0] shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {tab === "cdn" && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs bg-[#EEF0FE] text-[#1C28F0] font-bold px-2.5 py-1 rounded-full">
                    Recommandé · Débutants
                  </span>
                </div>
                <CodeBlock
                  code={CODE.cdn.display}
                  lang="html"
                  getCopyText={CODE.cdn.copy}
                />
                <p className="text-xs text-gray-400">
                  Aucune installation requise. Collez ce code dans votre page HTML et le bouton de paiement apparaît.
                </p>
              </div>
            )}

            {tab === "npm" && (
              <div className="space-y-3">
                <div className="flex items-start gap-3 mb-1">
                  <code className="text-xs bg-gray-100 text-gray-700 font-mono px-3 py-2 rounded-lg inline-block">
                    npm install flash-sdk
                  </code>
                </div>
                <CodeBlock
                  code={CODE.npm.display}
                  lang="js"
                  getCopyText={CODE.npm.copy}
                />
                <p className="text-xs text-gray-400">
                  Compatible React, Vue, Next.js, Svelte. TypeScript types inclus.
                </p>
              </div>
            )}

            {tab === "woo" && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <a
                    href="https://github.com/PlanBNetwork/flash-sdk/tree/main/plugins/woocommerce"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#1C28F0] hover:underline flex items-center gap-1"
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 2H5M2 2V5M2 2L10 10M7 2H10V5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Télécharger le plugin WordPress
                  </a>
                </div>
                <CodeBlock
                  code={CODE.woo.display}
                  lang="php"
                  getCopyText={CODE.woo.copy}
                />
                <p className="text-xs text-gray-400">
                  Installez le plugin depuis votre back-office WP, puis entrez vos credentials dans{" "}
                  <span className="font-mono">WooCommerce → Réglages → Paiements → Flash</span>.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ── Section 3 : Tester l'intégration ─────────────────────────────── */}
        <section className="bg-white border border-gray-100 rounded-2xl">
          <div className="px-6 py-4 border-b border-gray-50">
            <h2 className="text-sm font-bold text-gray-800">Tester l'intégration</h2>
            <p className="text-xs text-gray-400 mt-0.5">Envoyez un vrai paiement pour vérifier que vos credentials sont corrects.</p>
          </div>

          <div className="p-6 flex items-center justify-between gap-6 flex-wrap">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-gray-700">
                Test de paiement Mobile Money → Lightning
              </p>
              <p className="text-xs text-gray-400 max-w-sm">
                Entrez un numéro MTN/Moov/Celtiis et un montant. Un vrai appel API est effectué.
              </p>
              {lightningAddress && (
                <p className="text-xs text-gray-400">
                  Les sats seront envoyés sur{" "}
                  <span className="font-mono text-[#1C28F0] font-semibold">{lightningAddress}</span>
                </p>
              )}
            </div>

            <button
              onClick={() => setShowTest(true)}
              className="flex items-center gap-2.5 bg-[#1C28F0] text-white text-sm font-bold px-5 py-3 rounded-xl hover:bg-[#1520C8] transition-colors shrink-0"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M2 8h3.5L7 4l2 8 1.5-4H14" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Faire un test de paiement
            </button>
          </div>

          {/* Live result display placeholder */}
          <div className="px-6 pb-6">
            <div className="bg-gray-50 border border-dashed border-gray-200 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-300 font-mono">
                Le résultat de la transaction apparaîtra ici…
              </p>
            </div>
          </div>
        </section>
      </main>

      {showTest && <TestModal onClose={() => setShowTest(false)} />}
    </div>
  );
}
