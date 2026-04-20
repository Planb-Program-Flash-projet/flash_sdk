"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api, clearToken, type MerchantProfile, type RemainingInfo } from "@/lib/api";
import { fmt } from "@/lib/helpers";
import Sidebar from "@/components/Sidebar";

const LS_OPERATOR = "flash_default_operator";
const LS_PHONE = "flash_default_phone";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  return (
    <button
      onClick={copy}
      className="ml-2 text-[10px] font-semibold text-[#1C28F0] hover:underline"
    >
      {copied ? "Copié !" : "Copier"}
    </button>
  );
}

function InfoRow({ label, value, copyable }: { label: string; value?: string; copyable?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-400 font-medium">{label}</span>
      <div className="flex items-center">
        <span className="text-xs font-semibold text-gray-800 font-mono">{value ?? "—"}</span>
        {copyable && value && <CopyButton text={value} />}
      </div>
    </div>
  );
}

const OPERATOR_COLORS: Record<string, string> = {
  MTN: "bg-yellow-400",
  MOOV: "bg-blue-500",
  CELTIIS: "bg-green-500",
};

export default function ParametresPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [remaining, setRemaining] = useState<RemainingInfo | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingRemaining, setLoadingRemaining] = useState(true);
  const [errorProfile, setErrorProfile] = useState("");
  const [errorRemaining, setErrorRemaining] = useState("");

  // Local preferences (localStorage)
  const [prefOperator, setPrefOperator] = useState<"MTN" | "MOOV" | "CELTIIS">("MTN");
  const [prefPhone, setPrefPhone] = useState("");
  const [prefSaved, setPrefSaved] = useState(false);

  useEffect(() => {
    const savedOp = localStorage.getItem(LS_OPERATOR) as "MTN" | "MOOV" | "CELTIIS" | null;
    const savedPhone = localStorage.getItem(LS_PHONE);
    if (savedOp) setPrefOperator(savedOp);
    if (savedPhone) setPrefPhone(savedPhone);
  }, []);

  function savePreferences() {
    localStorage.setItem(LS_OPERATOR, prefOperator);
    localStorage.setItem(LS_PHONE, prefPhone);
    setPrefSaved(true);
    setTimeout(() => setPrefSaved(false), 2500);
  }

  useEffect(() => {
    api.auth.me()
      .then(setProfile)
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Erreur";
        if (msg.toLowerCase().includes("unauthenticated") || msg.includes("401")) {
          clearToken();
          router.push("/login");
        } else {
          setErrorProfile(msg);
        }
      })
      .finally(() => setLoadingProfile(false));

    api.transactions.remaining()
      .then(setRemaining)
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Erreur";
        setErrorRemaining(msg);
      })
      .finally(() => setLoadingRemaining(false));
  }, [router]);

  // KYC progress bar
  const kycLimit = remaining?.daily_limit ?? remaining?.limit ?? 0;
  const kycUsed = remaining?.used_today ?? remaining?.used ?? 0;
  const kycRemaining = remaining?.remaining ?? (kycLimit - kycUsed);
  const kycPercent = kycLimit > 0 ? Math.min(100, Math.round((kycUsed / kycLimit) * 100)) : 0;

  return (
    <div className="bg-white min-h-screen flex">
      <Sidebar active="parametres" />

      <main className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between border-b border-gray-50">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Paramètres</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Informations de votre compte Flash.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <div className="text-xs font-semibold text-gray-700">
                {profile?.name ?? "Merchant Profile"}
              </div>
              <div className="text-[10px] text-gray-400">{profile?.email ?? "Flash Merchant"}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#1C28F0] flex items-center justify-center text-white font-bold text-sm">
              {profile?.name?.[0]?.toUpperCase() ?? "M"}
            </div>
          </div>
        </div>

        <div className="flex-1 px-6 py-5">
          <div className="grid grid-cols-2 gap-4 max-w-4xl">

            {/* Profile card */}
            <div className="bg-white border border-gray-100 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#1C28F0] flex items-center justify-center text-white font-bold text-base">
                  {profile?.name?.[0]?.toUpperCase() ?? "M"}
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900">{profile?.name ?? "—"}</div>
                  <div className="text-xs text-gray-400">{profile?.email ?? "—"}</div>
                </div>
              </div>

              {loadingProfile ? (
                <div className="space-y-3 animate-pulse">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex justify-between">
                      <div className="h-3 bg-gray-100 rounded w-20" />
                      <div className="h-3 bg-gray-100 rounded w-32" />
                    </div>
                  ))}
                </div>
              ) : errorProfile ? (
                <p className="text-xs text-red-500">{errorProfile}</p>
              ) : (
                <div>
                  <InfoRow label="ID" value={profile?.id} copyable />
                  <InfoRow label="Nom" value={profile?.name} />
                  <InfoRow label="Email" value={profile?.email} />
                  <InfoRow label="WhatsApp" value={profile?.whatsapp} />
                  <InfoRow label="Pays" value={profile?.country} />
                  <InfoRow
                    label="KYC"
                    value={profile?.kyc_verified ? "Vérifié ✓" : "Non vérifié"}
                  />
                </div>
              )}
            </div>

            {/* Lightning / Flash tag card */}
            <div className="bg-[#1C28F0] rounded-2xl p-5 text-white">
              <div className="flex items-center gap-2 mb-4">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M9 16L9 2M2 9L9 2L16 9" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
                  <path d="M10 16L4 9H9L8 2L14 9H9L10 16Z" fill="white" />
                </svg>
                <h2 className="text-sm font-bold">Identifiants Flash</h2>
              </div>

              {loadingProfile ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-3 bg-white/20 rounded w-32" />
                  <div className="h-8 bg-white/10 rounded-xl" />
                  <div className="h-3 bg-white/20 rounded w-40" />
                  <div className="h-8 bg-white/10 rounded-xl" />
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <div className="text-[10px] text-blue-200 font-semibold uppercase mb-1">Flash Tag</div>
                    <div className="bg-white/10 rounded-xl px-3 py-2 flex items-center justify-between">
                      <span className="text-sm font-mono font-semibold">
                        {profile?.flash_tag ? `@${profile.flash_tag}` : "—"}
                      </span>
                      {profile?.flash_tag && (
                        <button
                          onClick={() => navigator.clipboard.writeText(`@${profile.flash_tag}`)}
                          className="text-[10px] text-blue-200 hover:text-white font-semibold"
                        >
                          Copier
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-blue-200 font-semibold uppercase mb-1">
                      Lightning Address
                    </div>
                    <div className="bg-white/10 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold break-all">
                        {profile?.lightning_address ?? "—"}
                      </span>
                      {profile?.lightning_address && (
                        <button
                          onClick={() => navigator.clipboard.writeText(profile.lightning_address!)}
                          className="text-[10px] text-blue-200 hover:text-white font-semibold shrink-0"
                        >
                          Copier
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* KYC / Limites card */}
            <div className="bg-white border border-gray-100 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-[#EEF0FE] rounded-xl flex items-center justify-center">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                    <path d="M7.5 1L1 4V8C1 11.3 3.9 14.1 7.5 15C11.1 14.1 14 11.3 14 8V4L7.5 1Z" stroke="#1C28F0" strokeWidth="1.2" />
                    <path d="M5 7.5L7 9.5L10 6" stroke="#1C28F0" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h2 className="text-sm font-bold text-gray-900">Limite KYC</h2>
              </div>

              {loadingRemaining ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-3 bg-gray-100 rounded w-full" />
                  <div className="h-2 bg-gray-100 rounded-full w-full" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              ) : errorRemaining ? (
                <p className="text-xs text-red-500">{errorRemaining}</p>
              ) : (
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-500">Utilisé aujourd&apos;hui</span>
                    <span className="font-semibold text-gray-800">{kycPercent}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 mb-3">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        kycPercent >= 90 ? "bg-red-500" : kycPercent >= 70 ? "bg-orange-400" : "bg-[#1C28F0]"
                      }`}
                      style={{ width: `${kycPercent}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-[#f8f9ff] rounded-xl p-2 border border-[#e8eaff]">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase">Utilisé</div>
                      <div className="text-sm font-black text-gray-900">{fmt(kycUsed)}</div>
                      <div className="text-[10px] text-gray-400">XOF</div>
                    </div>
                    <div className="bg-[#f8f9ff] rounded-xl p-2 border border-[#e8eaff]">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase">Restant</div>
                      <div className="text-sm font-black text-gray-900">{fmt(kycRemaining)}</div>
                      <div className="text-[10px] text-gray-400">XOF</div>
                    </div>
                    <div className="bg-[#f8f9ff] rounded-xl p-2 border border-[#e8eaff]">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase">Limite</div>
                      <div className="text-sm font-black text-gray-900">{fmt(kycLimit)}</div>
                      <div className="text-[10px] text-gray-400">XOF / jour</div>
                    </div>
                  </div>
                  {kycPercent >= 90 && (
                    <div className="mt-3 bg-red-50 border border-red-100 rounded-xl px-3 py-2 text-xs text-red-600 font-medium">
                      Limite journalière presque atteinte. Contactez le support pour augmenter votre plafond.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Money preferences card */}
            <div className="bg-white border border-gray-100 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 bg-[#EEF0FE] rounded-xl flex items-center justify-center">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                    <rect x="3" y="1" width="9" height="13" rx="1.5" stroke="#1C28F0" strokeWidth="1.2" />
                    <path d="M6 11.5H9" stroke="#1C28F0" strokeWidth="1.2" strokeLinecap="round" />
                    <path d="M5.5 3.5H9.5" stroke="#1C28F0" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </div>
                <h2 className="text-sm font-bold text-gray-900">Préférences Mobile Money</h2>
              </div>
              <p className="text-[10px] text-gray-400 mb-4 ml-10">
                Opérateur et numéro par défaut pour les nouveaux paiements.
              </p>

              {/* Operator selector */}
              <div className="space-y-2 mb-4">
                {(["MTN", "MOOV", "CELTIIS"] as const).map((op) => (
                  <button
                    key={op}
                    type="button"
                    onClick={() => setPrefOperator(op)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-colors text-left ${
                      prefOperator === op
                        ? "border-[#1C28F0] bg-[#EEF0FE]"
                        : "border-gray-100 bg-gray-50 hover:border-gray-200"
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-full shrink-0 ${OPERATOR_COLORS[op]}`} />
                    <div className="flex-1">
                      <div className={`text-xs font-semibold ${prefOperator === op ? "text-[#1C28F0]" : "text-gray-700"}`}>
                        {op === "MTN" ? "MTN Mobile Money" : op === "MOOV" ? "Moov Money" : "Celtiis Cash"}
                      </div>
                    </div>
                    {prefOperator === op && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M2.5 7L5.5 10L11.5 4" stroke="#1C28F0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>

              {/* Phone input */}
              <div className="mb-4">
                <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Numéro de téléphone par défaut
                </label>
                <input
                  type="tel"
                  value={prefPhone}
                  onChange={(e) => setPrefPhone(e.target.value)}
                  placeholder="Ex : 97000000"
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1C28F0]/20 focus:border-[#1C28F0]"
                />
              </div>

              {prefSaved && (
                <div className="bg-green-50 border border-green-200 rounded-xl px-3 py-2 text-xs text-green-700 font-semibold mb-3 flex items-center gap-1.5">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Préférences sauvegardées
                </div>
              )}

              <button
                onClick={savePreferences}
                className="w-full bg-[#1C28F0] text-white text-xs font-bold py-2.5 rounded-xl hover:bg-[#1520C8] transition-colors"
              >
                Sauvegarder les préférences
              </button>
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
            {["Privacy Policy", "Terms of Service", "Status", "Security"].map((item) => (
              <a key={item} href="#" className="text-[10px] text-gray-400 hover:text-gray-600">{item}</a>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
