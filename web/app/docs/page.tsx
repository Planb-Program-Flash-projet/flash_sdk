"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────

type SectionId =
  | "introduction"
  | "installation"
  | "auth"
  | "transactions"
  | "payment-button"
  | "errors";

// ─── Code examples (plain strings — exact SDK API) ────────────────────────────

const CODE = {
  npm: `# npm
npm install flash-sdk

# yarn
yarn add flash-sdk

# pnpm
pnpm add flash-sdk`,

  cdn: `<!-- Inclure le SDK via CDN -->
<script src="https://staging.bitcoinflash.xyz/sdk/flash-sdk.min.js"></script>

<script>
  // Les exports sont disponibles dans window.FlashSDK
  const { FlashSDK, PaymentButton } = window.FlashSDK;
</script>`,

  init: `import FlashSDK from 'flash-sdk';

const flash = new FlashSDK({
  baseUrl: 'https://staging.bitcoinflash.xyz/api/v1',
  currency: 'XOF',          // Devise par défaut
  operator: 'mtn',          // Opérateur par défaut
});`,

  login: `// 1. Connexion avec email + mot de passe
await flash.login('marchand@example.com', 'motdepasse');

// Le token Bearer est automatiquement attaché aux requêtes suivantes`,

  register: `// 2. Inscription (crée un compte marchand)
const { userId, tag } = await flash.register({
  name: 'Koffi Mensah',
  email: 'koffi@example.com',
  password: 'motdepasse123',
  whatsapp: '22997000000',
  country: 'BJ',             // Bénin
});

// Lightning Address générée : koffi@bitcoinflash.xyz
const lightningAddress = flash.getLightningAddress(tag);
console.log(lightningAddress); // "koffi@bitcoinflash.xyz"

// 3. Vérifier l'OTP reçu par WhatsApp
await flash.verifyOtp(userId, '847291');

console.log('Compte vérifié ✓');`,

  buyBitcoin: `// Acheter des sats avec Mobile Money (XOF → Bitcoin Lightning)
const tx = await flash.buyBitcoin({
  amount: 5000,                              // Montant en XOF
  phoneNumber: '97000000',                   // Numéro Mobile Money
  operator: 'mtn',                           // 'mtn' | 'moov' | 'celtiis'
  lightningAddress: 'alice@bitcoinflash.xyz', // Adresse Lightning destinataire
  description: 'Achat Bitcoin #1234',

  onSuccess: (tx) => {
    console.log('Transaction confirmée :', tx.id);
    console.log('Sats reçus :', tx.amount_satoshi);
    console.log('Statut :', tx.status); // 'COMPLETED'
  },
  onError: (err) => {
    console.error('Erreur :', err.message);
  },
});

// Résultat Transaction :
// tx.id             → "uuid-..."
// tx.type           → "BUY_BITCOIN"
// tx.amount_xof     → "5000XOF"
// tx.amount_satoshi → "1305"
// tx.status         → "PENDING" | "COMPLETED" | "FAILED"
// tx.exchange_rate  → 3.83 (XOF/sat)
// tx.created_at     → "16 novembre 2025"`,

  sellBitcoin: `// Vendre des sats contre Mobile Money (Bitcoin Lightning → XOF)
const tx = await flash.sellBitcoin({
  amount: 5000,                    // Montant en XOF à recevoir
  phoneNumber: '97000000',
  operator: 'moov',

  onSuccess: (tx) => {
    console.log('XOF envoyés :', tx.amount_xof); // "5000XOF"
    console.log('Sats débités :', tx.amount_satoshi);
  },
});`,

  listTransactions: `// Récupérer toutes les transactions
const transactions = await flash.getTransactions();

transactions.forEach((tx) => {
  console.log(\`\${tx.type} — \${tx.amount_xof} — \${tx.status}\`);
});

// Récupérer une transaction par ID
const tx = await flash.getTransaction('uuid-...');

// Convertir XOF ↔ Sats (taux calculé depuis la dernière transaction)
const sats = await flash.xofToSats(5000);  // ex : 1305 sats
const xof  = await flash.satsToXof(1305);  // ex : 5000 XOF
console.log(\`5 000 XOF ≈ \${sats} sats\`);`,

  paymentButton: `<!-- HTML -->
<div id="flash-pay"></div>

<script src="https://staging.bitcoinflash.xyz/sdk/flash-sdk.min.js"></script>
<script>
  const { FlashSDK, PaymentButton } = window.FlashSDK;

  const flash = new FlashSDK({
    baseUrl: 'https://staging.bitcoinflash.xyz/api/v1',
  });

  // Connexion préalable
  await flash.login('marchand@example.com', 'motdepasse');

  // Monter le widget
  new PaymentButton({
    sdk: flash,
    container: '#flash-pay',          // Sélecteur CSS ou HTMLElement
    amount: 5000,                      // Montant en XOF
    phoneNumber: '97000000',
    operator: 'mtn',                   // 'mtn' | 'moov' | 'celtiis'
    label: 'Payer 5 000 XOF',
    description: 'Commande #1234 — Boutique Flash',

    // Thème optionnel
    theme: {
      primaryColor: '#1C28F0',
      borderRadius: '12px',
      fontSize: '14px',
    },

    // Callbacks
    onSuccess: (tx) => {
      console.log('Paiement réussi !', tx.id);
      window.location.href = '/merci?tx=' + tx.id;
    },
    onError: (err) => {
      console.error('Paiement échoué :', err.message);
    },
    onPending: () => {
      console.log('Traitement en cours...');
    },
  });
</script>`,

  errors: `import FlashSDK from 'flash-sdk';

const flash = new FlashSDK({
  baseUrl: 'https://staging.bitcoinflash.xyz/api/v1',
});

async function pay() {
  try {
    await flash.login('marchand@example.com', 'motdepasse');

    const tx = await flash.buyBitcoin({
      amount: 5000,
      phoneNumber: '97000000',
      operator: 'mtn',
    });

    switch (tx.status) {
      case 'COMPLETED':
        console.log('✓ Transaction confirmée :', tx.id);
        break;
      case 'PENDING':
        console.log('⏳ En attente de confirmation :', tx.id);
        break;
      case 'FAILED':
        console.warn('✗ Transaction échouée :', tx.id);
        break;
    }

  } catch (error) {
    // Erreurs HTTP de l'API Flash
    if (error.response) {
      const status = error.response.status;
      const msg    = error.response.data?.message;

      if (status === 401) {
        // Token expiré ou invalide
        console.error('Non authentifié — reconnectez-vous');
        await flash.login('marchand@example.com', 'motdepasse');
      } else if (status === 422) {
        // Données invalides (montant, numéro, opérateur...)
        console.error('Validation :', msg);
      } else if (status === 429) {
        // Limite KYC journalière atteinte
        console.error('Limite KYC atteinte :', msg);
      } else {
        console.error(\`Erreur \${status} :\`, msg);
      }
    } else {
      // Réseau ou serveur injoignable
      console.error('Hors ligne ou serveur indisponible :', error.message);
    }
  }
}`,
};

// ─── Sections meta ────────────────────────────────────────────────────────────

const SECTIONS: { id: SectionId; label: string; icon: React.ReactNode }[] = [
  {
    id: "introduction",
    label: "Introduction",
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M7 5V7.5M7 9.5V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "installation",
    label: "Installation",
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M7 1V9M7 9L4 6M7 9L10 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 11H12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "auth",
    label: "Authentification",
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="3" y="6" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M5 6V4.5C5 3.12 5.9 2 7 2C8.1 2 9 3.12 9 4.5V6" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
  },
  {
    id: "transactions",
    label: "Transactions",
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M2 4H12M2 7H9M2 10H7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "payment-button",
    label: "PaymentButton",
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="1" y="3.5" width="12" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M1 6H13" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
  },
  {
    id: "errors",
    label: "Gestion des erreurs",
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M7 1L13 12H1L7 1Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M7 6V8M7 10V10.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
];

const TOC: Record<SectionId, { label: string; sub?: string[] }> = {
  introduction: {
    label: "Introduction",
    sub: ["Présentation", "Cas d'usage", "Prérequis"],
  },
  installation: {
    label: "Installation",
    sub: ["npm / yarn", "CDN (browser)", "Initialisation"],
  },
  auth: {
    label: "Authentification",
    sub: ["Connexion", "Inscription", "Vérification OTP"],
  },
  transactions: {
    label: "Transactions",
    sub: ["Acheter (BUY_BITCOIN)", "Vendre (SELL_BITCOIN)", "Lister / Convertir"],
  },
  "payment-button": {
    label: "PaymentButton",
    sub: ["Intégration HTML", "Options", "Thème & callbacks"],
  },
  errors: {
    label: "Gestion des erreurs",
    sub: ["Codes HTTP", "Reconnexion auto", "Limites KYC"],
  },
};

// ─── CodeBlock ────────────────────────────────────────────────────────────────

function CodeBlock({ code, lang = "js" }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(code).catch(() => {
      // fallback: select all in a textarea
      const el = document.createElement("textarea");
      el.value = code;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="bg-[#0d1117] rounded-xl my-3 overflow-hidden border border-white/5 group">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-[#161b22]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
          <span className="ml-2 text-[10px] text-gray-600 uppercase tracking-widest font-mono">
            {lang === "html" ? "html" : lang === "bash" ? "bash" : "javascript"}
          </span>
        </div>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1 rounded-md transition-all
            text-gray-500 hover:text-white hover:bg-white/10 active:scale-95"
        >
          {copied ? (
            <>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M1.5 5L4 7.5L8.5 2" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-green-400">Copié !</span>
            </>
          ) : (
            <>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <rect x="3.5" y="3.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.1" />
                <path d="M3.5 6.5H2C1.45 6.5 1 6.05 1 5.5V2C1 1.45 1.45 1 2 1H5.5C6.05 1 6.5 1.45 6.5 2V3.5" stroke="currentColor" strokeWidth="1.1" />
              </svg>
              Copier
            </>
          )}
        </button>
      </div>
      {/* Code */}
      <pre className="px-5 py-4 text-[11px] font-mono leading-[1.7] overflow-x-auto text-[#e6edf3] scrollbar-thin scrollbar-thumb-white/10">
        <code>{code}</code>
      </pre>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({
  id,
  title,
  subtitle,
  children,
}: {
  id: SectionId;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mb-14 scroll-mt-8">
      <div className="mb-5">
        <h2 className="text-xl font-black text-gray-900 mb-1">{title}</h2>
        <p className="text-sm text-gray-500 leading-relaxed">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
        <span className="w-1 h-4 bg-[#1C28F0] rounded-full inline-block" />
        {title}
      </h3>
      {children}
    </div>
  );
}

function Badge({ color, children }: { color: "blue" | "green" | "orange" | "gray"; children: React.ReactNode }) {
  const cls = {
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    green: "bg-green-50 text-green-700 border-green-200",
    orange: "bg-orange-50 text-orange-700 border-orange-200",
    gray: "bg-gray-50 text-gray-600 border-gray-200",
  }[color];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cls}`}>
      {children}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DocsPage() {
  const [activeSection, setActiveSection] = useState<SectionId>("introduction");
  const contentRef = useRef<HTMLDivElement>(null);

  // IntersectionObserver — track active section while scrolling
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as SectionId);
          }
        }
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
    );

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  function scrollTo(id: SectionId) {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const toc = TOC[activeSection];

  return (
    <div className="bg-white min-h-screen flex">
      {/* ── Left docs sidebar ─────────────────────────────────────────────── */}
      <aside className="w-52 bg-white border-r border-gray-100 flex flex-col shrink-0 min-h-screen sticky top-0 h-screen">
        {/* Logo */}
        <div className="p-5 pb-4 border-b border-gray-100">
          <Link href="/dashboard" className="flex items-center gap-2 mb-1">
            <Image unoptimized src="/flash-logo.png" alt="Flash" width={110} height={32} className="h-8 w-auto" />
          </Link>
          <div className="flex items-center gap-1 mt-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
            <span className="text-[10px] text-green-600 font-semibold uppercase tracking-wide">
              v1 · Staging
            </span>
          </div>
        </div>

        {/* Section nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <div className="px-3 mb-2">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
              SDK Reference
            </span>
          </div>
          {SECTIONS.map(({ id, label, icon }) => {
            const isActive = id === activeSection;
            return (
              <button
                key={id}
                onClick={() => scrollTo(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
                  isActive
                    ? "bg-[#EEF0FE] text-[#1C28F0] font-semibold"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                }`}
              >
                <span className={isActive ? "text-[#1C28F0]" : "text-gray-400"}>{icon}</span>
                {label}
              </button>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="px-3 pb-5 space-y-1 border-t border-gray-100 pt-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-3 py-2 text-xs text-gray-400 hover:text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M5 2H2V11H5M8 9L11 6.5L8 4M11 6.5H5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Retour au dashboard
          </Link>
        </div>
      </aside>

      {/* ── Main ──────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Breadcrumb */}
        <div className="px-6 py-3 border-b border-gray-100 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <span className="text-[#1C28F0] font-semibold">Documentation</span>
            <span>/</span>
            <span className="text-[#1C28F0] font-semibold">SDK</span>
            <span>/</span>
            <span className="capitalize">{activeSection.replace("-", " ")}</span>
          </div>
          <div className="flex items-center gap-3 ml-auto">
            <div className="relative">
              <input
                type="text"
                placeholder="Recherche..."
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs w-44 pr-7 focus:outline-none focus:border-[#1C28F0]"
              />
              <svg className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400" width="11" height="11" viewBox="0 0 11 11" fill="none">
                <circle cx="4.5" cy="4.5" r="3.5" stroke="currentColor" strokeWidth="1.2" />
                <path d="M7.5 7.5L10 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </div>
            <button
              onClick={() => scrollTo("installation")}
              className="bg-[#1C28F0] text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-[#1520C8] transition-colors"
            >
              Démarrer
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Article */}
          <div ref={contentRef} className="flex-1 overflow-y-auto px-8 py-6 scrollbar-thin">

            {/* ── Introduction ───────────────────────────────────────────── */}
            <Section
              id="introduction"
              title="Flash SDK"
              subtitle="Intégrez les paiements Bitcoin Lightning et Mobile Money dans votre application en quelques lignes de code."
            >
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                  { icon: "Lightning", title: "Lightning Network", desc: "Settlement en 2.5 secondes via Bitcoin Lightning" },
                  { icon: "Mobile", title: "Mobile Money", desc: "MTN, Moov et Celtiis — Bénin, Togo, Côte d'Ivoire" },
                  { icon: "🔐", title: "Authentification JWT", desc: "Token Bearer + header X-Staging-User-Id" },
                ].map((c) => (
                  <div key={c.title} className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl p-3.5">
                    <div className="text-xl mb-2">{c.icon}</div>
                    <div className="text-xs font-bold text-gray-900 mb-1">{c.title}</div>
                    <div className="text-[11px] text-gray-500 leading-relaxed">{c.desc}</div>
                  </div>
                ))}
              </div>

              <SubSection title="API de base">
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-3.5 text-xs font-mono text-gray-700">
                  <span className="text-gray-400">Base URL</span>{" "}
                  <span className="text-[#1C28F0] font-semibold">https://staging.bitcoinflash.xyz/api/v1</span>
                </div>
              </SubSection>

              <SubSection title="Prérequis">
                <ul className="space-y-1.5 text-sm text-gray-600">
                  {[
                    "Node.js ≥ 18 (pour npm) ou navigateur moderne (pour CDN)",
                    "Un compte marchand Flash (staging.bitcoinflash.xyz)",
                    "Un numéro WhatsApp pour la vérification OTP",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <svg className="mt-0.5 shrink-0" width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <circle cx="7" cy="7" r="6" fill="#EEF0FE" />
                        <path d="M4 7L6.5 9.5L10 5" stroke="#1C28F0" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
              </SubSection>
            </Section>

            {/* ── Installation ───────────────────────────────────────────── */}
            <Section
              id="installation"
              title="Installation"
              subtitle="Deux façons d'intégrer le SDK : npm pour les projets Node.js / bundler, ou CDN pour HTML direct."
            >
              <SubSection title="npm / yarn / pnpm">
                <CodeBlock code={CODE.npm} lang="bash" />
              </SubSection>

              <SubSection title="CDN (navigateur)">
                <p className="text-xs text-gray-500 mb-2">
                  Inclure le bundle minifié depuis le serveur Flash staging :
                </p>
                <CodeBlock code={CODE.cdn} lang="html" />
              </SubSection>

              <SubSection title="Initialisation">
                <p className="text-xs text-gray-500 mb-2">
                  Créez une instance <code className="bg-gray-100 px-1.5 py-0.5 rounded text-[#1C28F0] font-mono">FlashSDK</code> avec l'URL de l'API Flash :
                </p>
                <CodeBlock code={CODE.init} />
                <div className="mt-3 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-xs text-blue-800">
                  <strong>Note :</strong> En production, remplacez l'URL par{" "}
                  <code className="font-mono">https://api.bitcoinflash.xyz/api/v1</code>
                </div>
              </SubSection>
            </Section>

            {/* ── Authentification ───────────────────────────────────────── */}
            <Section
              id="auth"
              title="Authentification"
              subtitle="Flash utilise des tokens JWT. Le SDK les attache automatiquement à chaque requête après la connexion."
            >
              <SubSection title="Connexion">
                <p className="text-xs text-gray-500 mb-2">
                  La méthode <code className="bg-gray-100 px-1.5 py-0.5 rounded font-mono text-[#1C28F0]">login()</code> stocke le Bearer token en interne :
                </p>
                <CodeBlock code={CODE.login} />
              </SubSection>

              <SubSection title="Inscription + vérification OTP">
                <p className="text-xs text-gray-500 mb-2">
                  Pour créer un nouveau compte marchand puis valider via WhatsApp :
                </p>
                <CodeBlock code={CODE.register} />
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                    <div className="font-semibold text-gray-700 mb-1">Token JWT</div>
                    <div className="text-gray-500">Automatiquement attaché en header <code className="font-mono">Authorization: Bearer ...</code></div>
                  </div>
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                    <div className="font-semibold text-gray-700 mb-1">Token manuel</div>
                    <div className="text-gray-500">
                      Utilisez <code className="font-mono text-[#1C28F0]">flash.setToken(token)</code> si vous gérez l'auth côté serveur
                    </div>
                  </div>
                </div>
              </SubSection>
            </Section>

            {/* ── Transactions ───────────────────────────────────────────── */}
            <Section
              id="transactions"
              title="Transactions"
              subtitle="Achetez et vendez du Bitcoin via Mobile Money. Chaque transaction appelle POST /transactions/create."
            >
              <div className="flex gap-2 mb-4">
                <Badge color="blue">BUY_BITCOIN — XOF → sats</Badge>
                <Badge color="orange">SELL_BITCOIN — sats → XOF</Badge>
              </div>

              <SubSection title="Acheter du Bitcoin (XOF → Lightning)">
                <CodeBlock code={CODE.buyBitcoin} />
              </SubSection>

              <SubSection title="Vendre du Bitcoin (Lightning → XOF)">
                <CodeBlock code={CODE.sellBitcoin} />
              </SubSection>

              <SubSection title="Lister les transactions & convertir">
                <CodeBlock code={CODE.listTransactions} />
              </SubSection>

              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 text-xs">
                <div className="font-bold text-gray-800 mb-2">Champs de la réponse <code className="font-mono">Transaction</code></div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
                  {[
                    ["id", "UUID de la transaction"],
                    ["type", '"BUY_BITCOIN" | "SELL_BITCOIN"'],
                    ["amount_xof", '"5000XOF" (string avec unité)'],
                    ["amount_satoshi", '"1305" (string)'],
                    ["exchange_rate", "Taux XOF/sat (number)"],
                    ["status", '"PENDING" | "COMPLETED" | "FAILED"'],
                    ["receiver_address", "Lightning Address destinataire"],
                    ["created_at", '"16 novembre 2025" (texte FR)'],
                  ].map(([field, desc]) => (
                    <div key={field} className="flex gap-2">
                      <code className="text-[#1C28F0] font-mono shrink-0">{field}</code>
                      <span className="text-gray-500">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Section>

            {/* ── PaymentButton ───────────────────────────────────────────── */}
            <Section
              id="payment-button"
              title="PaymentButton Widget"
              subtitle="Un bouton de paiement clé-en-main qui affiche un modal de confirmation. Zéro CSS à écrire."
            >
              <div className="mb-4 border border-[#1C28F0]/20 bg-[#f8f9ff] rounded-xl p-4 flex items-center gap-4">
                <div>
                  <button className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C28F0] text-white text-sm font-bold rounded-xl shadow-sm">
                    <span>Payer</span> 5 000 XOF
                  </button>
                  <div className="text-[10px] text-gray-400 text-center mt-1">Propulsé par Flash</div>
                </div>
                <div className="text-xs text-gray-500">
                  ← Aperçu du bouton généré par <code className="font-mono text-[#1C28F0]">new PaymentButton(...)</code>
                </div>
              </div>

              <SubSection title="Intégration complète">
                <CodeBlock code={CODE.paymentButton} lang="html" />
              </SubSection>

              <SubSection title="Options disponibles">
                <div className="bg-white border border-gray-100 rounded-xl overflow-hidden text-xs">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        {["Option", "Type", "Requis", "Description"].map((h) => (
                          <th key={h} className="text-left px-3 py-2 font-semibold text-gray-500 uppercase tracking-wide text-[10px]">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["sdk", "FlashSDK", "✓", "Instance SDK authentifiée"],
                        ["container", "string | HTMLElement", "✓", "Sélecteur CSS ou élément DOM"],
                        ["amount", "number", "✓", "Montant en XOF"],
                        ["phoneNumber", "string", "✓", "Numéro Mobile Money"],
                        ["operator", '"mtn" | "moov" | "celtiis"', "✓", "Opérateur"],
                        ["label", "string", "—", "Texte du bouton"],
                        ["description", "string", "—", "Description dans le modal"],
                        ["theme.primaryColor", "string", "—", "Couleur hex (défaut #1C28F0)"],
                        ["theme.borderRadius", "string", "—", "Border radius (défaut 12px)"],
                        ["onSuccess", "(tx: Transaction) => void", "—", "Callback succès"],
                        ["onError", "(err: Error) => void", "—", "Callback erreur"],
                        ["onPending", "() => void", "—", "Callback en cours"],
                      ].map(([opt, type, req, desc]) => (
                        <tr key={opt as string} className="border-b border-gray-50 hover:bg-gray-50/50">
                          <td className="px-3 py-2 font-mono text-[#1C28F0]">{opt}</td>
                          <td className="px-3 py-2 font-mono text-gray-500">{type}</td>
                          <td className="px-3 py-2 text-center text-gray-400">{req}</td>
                          <td className="px-3 py-2 text-gray-600">{desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SubSection>
            </Section>

            {/* ── Gestion des erreurs ─────────────────────────────────────── */}
            <Section
              id="errors"
              title="Gestion des erreurs"
              subtitle="Le SDK utilise Axios. Les erreurs HTTP de l'API Flash sont exposées via error.response."
            >
              <CodeBlock code={CODE.errors} />

              <div className="grid grid-cols-2 gap-3 mt-4">
                {[
                  { code: "401", color: "red" as const, title: "Non authentifié", desc: "Token absent, expiré ou invalide. Reconnectez-vous." },
                  { code: "422", color: "orange" as const, title: "Données invalides", desc: "Montant, numéro ou opérateur incorrect. Vérifiez les champs." },
                  { code: "429", color: "orange" as const, title: "Limite KYC", desc: "Plafond journalier atteint. Vérifiez /transactions/remaining." },
                  { code: "502", color: "gray" as const, title: "Serveur indisponible", desc: "Impossible de joindre staging.bitcoinflash.xyz." },
                ].map(({ code, color, title, desc }) => (
                  <div key={code} className="bg-gray-50 border border-gray-100 rounded-xl p-3 flex gap-3">
                    <span className={`shrink-0 text-xs font-black font-mono px-1.5 py-0.5 rounded h-fit ${
                      color === "red" ? "bg-red-100 text-red-700" :
                      color === "orange" ? "bg-orange-100 text-orange-700" :
                      "bg-gray-200 text-gray-600"
                    }`}>{code}</span>
                    <div>
                      <div className="text-xs font-semibold text-gray-800 mb-0.5">{title}</div>
                      <div className="text-[11px] text-gray-500">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

          </div>

          {/* ── Right TOC ──────────────────────────────────────────────────── */}
          <aside className="w-48 shrink-0 border-l border-gray-100 px-4 py-5 overflow-y-auto hidden lg:block">
            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">
              Sur cette page
            </h4>
            <nav className="space-y-1 mb-6">
              <div className="text-xs font-semibold text-[#1C28F0] border-l-2 border-[#1C28F0] pl-2 py-0.5">
                {toc.label}
              </div>
              {toc.sub?.map((item) => (
                <div key={item} className="text-[11px] text-gray-400 hover:text-gray-700 pl-3 py-0.5 cursor-default">
                  {item}
                </div>
              ))}
            </nav>

            {/* All sections mini-nav */}
            <div className="border-t border-gray-100 pt-4">
              <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                Sections
              </h4>
              <nav className="space-y-0.5">
                {SECTIONS.map(({ id, label }) => (
                  <button
                    key={id}
                    onClick={() => scrollTo(id)}
                    className={`block w-full text-left text-[11px] pl-2 py-0.5 rounded transition-colors ${
                      id === activeSection
                        ? "text-[#1C28F0] font-semibold"
                        : "text-gray-400 hover:text-gray-700"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Help card */}
            <div className="mt-4 bg-[#f8f9ff] border border-[#e0e4ff] rounded-xl p-3">
              <h4 className="text-xs font-bold text-gray-800 mb-1">Besoin d&apos;aide ?</h4>
              <p className="text-[10px] text-gray-500 leading-relaxed mb-2.5">
                Rejoignez notre communauté pour échanger avec les développeurs Flash.
              </p>
              <button className="w-full bg-white border border-gray-200 text-[10px] font-semibold text-gray-700 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                Rejoindre Slack
              </button>
            </div>
          </aside>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-6 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <Image unoptimized src="/flash-logo.png" alt="Flash" width={60} height={18} className="h-4 w-auto" />
            <span>© 2024. All rights reserved.</span>
          </div>
          <div className="flex gap-3">
            {["Privacy Policy", "Terms of Service", "Status", "Security"].map((item) => (
              <a
                key={item}
                href="#"
                className={`text-[10px] hover:text-gray-600 ${item === "Status" ? "text-green-500 font-medium" : "text-gray-400"}`}
              >
                {item === "Status" ? "● " : ""}{item}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
