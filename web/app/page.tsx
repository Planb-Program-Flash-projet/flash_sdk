"use client";

import Link from "next/link";
import Image from "next/image";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f0f0ff] flex flex-col">
      {/* Navbar */}
      <nav className="w-full bg-white/80 backdrop-blur border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <Image unoptimized src="/flash-logo.png" alt="Flash" width={100} height={32} className="h-8 w-auto" />
            </div>
            <div className="hidden md:flex items-center gap-6 text-sm">
              <span className="text-[#1C28F0] font-semibold border-b-2 border-[#1C28F0] pb-0.5">
                Platform
              </span>
              <Link href="/docs" className="text-gray-600 hover:text-gray-900">
                Documentation
              </Link>
              <a href="#" className="text-gray-600 hover:text-gray-900">
                Exemples
              </a>
              <a href="#" className="text-gray-600 hover:text-gray-900">
                Tarifs
              </a>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm text-gray-700 hover:text-gray-900 font-medium"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="bg-[#1C28F0] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#1520C8] transition-colors"
            >
              Commencer →
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center px-6 pt-16 pb-12">
        <div className="inline-flex items-center gap-2 bg-white border border-[#1C28F0]/20 rounded-full px-3 py-1 mb-8">
          <span className="w-2 h-2 bg-[#1C28F0] rounded-full"></span>
          <span className="text-xs text-[#1C28F0] font-medium">
            Flash SDK v1.0
          </span>
        </div>

        <h1 className="text-4xl md:text-5xl font-black text-center text-gray-900 leading-tight max-w-2xl mb-4">
          Acceptez Bitcoin sur votre <br />
          site en{" "}
          <span className="text-[#1C28F0]">5 minutes</span>
        </h1>
        <p className="text-center text-gray-500 max-w-md mb-8 text-sm leading-relaxed">
          Intégrez les paiements Lightning et Mobile Money avec quelques lignes
          de code. Conçu pour la vitesse, la sécurité et l&apos;adoption
          globale.
        </p>

        <div className="flex gap-3 mb-12">
          <Link
            href="/register"
            className="bg-[#1C28F0] text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-[#1520C8] transition-colors text-sm"
          >
            Commencer gratuitement →
          </Link>
          <a
            href="/demo/index.html"
            target="_blank"
            rel="noopener noreferrer"
            className="border border-gray-300 text-gray-700 font-semibold px-5 py-2.5 rounded-lg hover:bg-gray-50 transition-colors text-sm"
          >
            Voir la démo
          </a>
        </div>

        {/* Code + Feature card */}
        <div className="w-full max-w-4xl grid md:grid-cols-2 gap-6 mb-12">
          {/* Code block */}
          <div className="bg-[#0d1b3e] rounded-2xl p-6 shadow-xl">
            <div className="flex gap-1.5 mb-4">
              <span className="w-3 h-3 rounded-full bg-red-400"></span>
              <span className="w-3 h-3 rounded-full bg-yellow-400"></span>
              <span className="w-3 h-3 rounded-full bg-green-400"></span>
            </div>
            <pre className="text-xs leading-relaxed font-mono">
              <code>
                <span className="text-blue-300">import</span>
                <span className="text-white"> FlashSDK </span>
                <span className="text-blue-300">from</span>
                <span className="text-green-300"> &apos;flash-sdk&apos;</span>
                <span className="text-white">;</span>
                {"\n\n"}
                <span className="text-gray-400">
                  {"// Initialisation"}
                </span>
                {"\n"}
                <span className="text-blue-300">const</span>
                <span className="text-white"> flash </span>
                <span className="text-blue-300">=</span>
                <span className="text-blue-300"> new</span>
                <span className="text-yellow-300"> FlashSDK</span>
                <span className="text-white">(</span>
                <span className="text-green-300">
                  &apos;YOUR_API_KEY&apos;
                </span>
                <span className="text-white">);</span>
                {"\n\n"}
                <span className="text-gray-400">
                  {"// Déclenchement du paiement"}
                </span>
                {"\n"}
                <span className="text-blue-300">await</span>
                <span className="text-white"> flash.</span>
                <span className="text-yellow-300">pay</span>
                <span className="text-white">{"({\n"}</span>
                <span className="text-white">{"  "}</span>
                <span className="text-red-300">amount</span>
                <span className="text-white">{": 5000,\n"}</span>
                <span className="text-white">{"  "}</span>
                <span className="text-red-300">currency</span>
                <span className="text-white">{": "}</span>
                <span className="text-green-300">&apos;XOF&apos;</span>
                <span className="text-white">{",\n"}</span>
                <span className="text-white">{"  "}</span>
                <span className="text-red-300">onSuccess</span>
                <span className="text-white">{": (ref) => console.log("}</span>
                <span className="text-green-300">
                  `Success: ${"{"}ref{"}"}`
                </span>
                <span className="text-white">{")\n});"}</span>
              </code>
            </pre>
          </div>

          {/* Production card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col justify-center">
            <h3 className="font-bold text-gray-900 text-lg mb-3">
              Prêt pour la production
            </h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-6">
              Nous gérons la complexité des transactions Bitcoin Lightning et des
              passerelles Mobile Money locales pour que vous puissiez vous
              concentrer sur votre produit.
            </p>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-green-500 block"></span>
              </span>
              <span className="text-sm font-medium text-gray-700">
                99.9% de temps de disponibilité garanti
              </span>
            </div>
          </div>
        </div>

        {/* Feature cards */}
        <div className="w-full max-w-4xl grid md:grid-cols-3 gap-5">
          {/* Installation */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="w-10 h-10 bg-[#EEF0FE] rounded-xl flex items-center justify-center mb-4">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M10 2L12.5 8H17L13 11.5L14.5 17L10 13.5L5.5 17L7 11.5L3 8H7.5L10 2Z" fill="#1C28F0" />
              </svg>
            </div>
            <h3 className="font-bold text-gray-900 mb-2">
              Installation simple
            </h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-4">
              Intégrez en quelques secondes via npm. Une API intuitive pensée
              par des développeurs, pour des développeurs.
            </p>
            <div className="bg-gray-900 rounded-lg px-3 py-2">
              <code className="text-green-400 text-xs font-mono">
                npm install flash-sdk
              </code>
            </div>
          </div>

          {/* Mobile Money */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="w-10 h-10 bg-[#EEF0FE] rounded-xl flex items-center justify-center mb-4">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="4" y="3" width="12" height="14" rx="2" stroke="#1C28F0" strokeWidth="1.5" />
                <circle cx="10" cy="14" r="1" fill="#1C28F0" />
                <rect x="7" y="6" width="6" height="1.5" rx="0.75" fill="#1C28F0" />
              </svg>
            </div>
            <h3 className="font-bold text-gray-900 mb-2">
              Mobile Money natif
            </h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-4">
              MTN, Moov, Celtiis intégrés nativement. Acceptez les paiements
              locaux préférés de vos utilisateurs africains.
            </p>
            <div className="flex gap-2">
              {["MTN", "MOOV", "CELTIIS"].map((op) => (
                <span
                  key={op}
                  className="text-xs text-gray-400 border border-gray-200 rounded px-2 py-0.5"
                >
                  {op}
                </span>
              ))}
            </div>
          </div>

          {/* Sécurisé */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="w-10 h-10 bg-[#EEF0FE] rounded-xl flex items-center justify-center mb-4">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M10 2L4 5V10C4 13.5 6.5 16.7 10 18C13.5 16.7 16 13.5 16 10V5L10 2Z"
                  stroke="#1C28F0"
                  strokeWidth="1.5"
                  fill="none"
                />
                <path d="M7.5 10L9.5 12L13 8" stroke="#1C28F0" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="font-bold text-gray-900 mb-2">Sécurisé</h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-4">
              Chiffrement de bout en bout et authentification via JWT. Vos
              transactions sont protégées par les plus hauts standards.
            </p>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-green-100 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 block"></span>
              </span>
              <span className="text-xs text-green-600 font-medium">
                Audit de sécurité réussi
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <Image unoptimized src="/flash-logo.png" alt="Flash" width={60} height={20} className="h-5 w-auto" />
            <span>© 2024 Flash Lightning. All rights reserved.</span>
          </div>
          <div className="flex gap-4">
            {["Privacy Policy", "Terms of Service", "Status", "Security"].map(
              (item) => (
                <a key={item} href="#" className="hover:text-gray-600">
                  {item}
                </a>
              )
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
