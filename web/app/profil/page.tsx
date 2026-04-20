"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  api, clearToken,
  type MerchantProfile, type RemainingInfo, type FlashbackStats,
} from "@/lib/api";
import { fmt, parseXof } from "@/lib/helpers";
import Sidebar from "@/components/Sidebar";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name?: string) {
  if (!name) return "M";
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function getKyc(p: MerchantProfile | null) {
  const level = p?.kyc_level ?? p?.kyc_tier?.level ?? 0;
  const monthlyLimit =
    p?.kyc_tier?.monthly_limit ??
    p?.kyc_tier?.max_amount ??
    p?.kyc_tier?.daily_limit ??
    0;
  const status =
    p?.kyc_status ??
    (p?.kyc_verified === true ? "APPROVED" : p?.kyc_verified === false ? "PENDING" : "PENDING");
  const tag = p?.flash_tag ?? p?.tag ?? "";
  const lightning = p?.lightning_address ?? (tag ? `${tag}@bitcoinflash.xyz` : "");
  return { level, monthlyLimit, status, tag, lightning };
}

function normalizeStats(s: FlashbackStats | null) {
  if (!s) return { total: 0, buy: 0, sell: 0, streak: 0, volumeXof: 0, volumeSats: 0 };
  // API may nest data under s.data or s.stats
  const d: Record<string, unknown> = (s.data as Record<string, unknown>) ??
    (s.stats as Record<string, unknown>) ??
    (s as Record<string, unknown>);
  const n = (key: string, ...aliases: string[]) => {
    for (const k of [key, ...aliases]) {
      const v = d[k];
      if (typeof v === "number") return v;
    }
    return 0;
  };
  const xofRaw = d.volume_xof ?? d.total_volume_xof ?? 0;
  return {
    total: n("total", "total_transactions", "transactions_count"),
    buy: n("buy", "total_buy", "buy_transactions"),
    sell: n("sell", "total_sell", "sell_transactions"),
    streak: n("streak", "streak_days"),
    volumeXof: parseXof(xofRaw as string | number),
    volumeSats: n("volume_satoshi", "total_volume_satoshi"),
  };
}

const COUNTRY_NAMES: Record<string, string> = {
  BJ: "Bénin", TG: "Togo", CI: "Côte d'Ivoire", SN: "Sénégal",
  GH: "Ghana", NG: "Nigeria", ML: "Mali", BF: "Burkina Faso",
};

// ─── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <div className="flex justify-between items-center py-2.5 border-b border-gray-50 animate-pulse">
      <div className="h-3 bg-gray-100 rounded w-20" />
      <div className="h-3 bg-gray-100 rounded w-28" />
    </div>
  );
}

// ─── Copy chip ────────────────────────────────────────────────────────────────

function CopyChip({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  return (
    <button
      onClick={copy}
      className="ml-1.5 text-[10px] font-semibold text-[#1C28F0] hover:text-[#1520C8] transition-colors"
    >
      {copied ? "✓ Copié" : "Copier"}
    </button>
  );
}

// ─── Info row ─────────────────────────────────────────────────────────────────

function InfoRow({
  label, value, mono, copyable, badge,
}: {
  label: string;
  value?: string;
  mono?: boolean;
  copyable?: boolean;
  badge?: React.ReactNode;
}) {
  if (value === undefined && !badge) return null;
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-400 font-medium shrink-0">{label}</span>
      <div className="flex items-center gap-1 min-w-0 ml-3">
        {badge ?? (
          <span className={`text-xs font-semibold text-gray-800 truncate ${mono ? "font-mono" : ""}`}>
            {value}
          </span>
        )}
        {copyable && value && <CopyChip value={value} />}
      </div>
    </div>
  );
}

// ─── Stat chip ────────────────────────────────────────────────────────────────

function StatChip({
  value, label, sub, color = "blue",
}: {
  value: string | number;
  label: string;
  sub?: string;
  color?: "blue" | "green" | "purple" | "orange";
}) {
  const bg = {
    blue: "bg-[#EEF0FE] text-[#1C28F0]",
    green: "bg-green-50 text-green-700",
    purple: "bg-purple-50 text-purple-700",
    orange: "bg-orange-50 text-orange-700",
  }[color];
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-3 text-center">
      <div className={`text-xl font-black mb-0.5 ${bg.split(" ")[1]}`}>{value}</div>
      <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">{label}</div>
      {sub && <div className="text-[10px] text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

// ─── KYC status badge ─────────────────────────────────────────────────────────

function KycBadge({ status }: { status: string }) {
  if (status === "APPROVED") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
          <path d="M1.5 4L3.5 6L6.5 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Vérifié
      </span>
    );
  }
  if (status === "REJECTED") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
        Rejeté
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-700">
      <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
      En attente
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProfilPage() {
  const router = useRouter();

  const [loaded, setLoaded] = useState(false);
  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [remaining, setRemaining] = useState<RemainingInfo | null>(null);
  const [stats, setStats] = useState<FlashbackStats | null>(null);

  // Password change state
  const [showPwForm, setShowPwForm] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState(false);

  // Logout confirm
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      api.auth.me(),
      api.transactions.remaining(),
      api.transactions.flashback(),
    ]).then(([pRes, rRes, sRes]) => {
      if (pRes.status === "fulfilled") setProfile(pRes.value);
      if (rRes.status === "fulfilled") setRemaining(rRes.value);
      if (sRes.status === "fulfilled") setStats(sRes.value);

      if (pRes.status === "rejected") {
        const msg = (pRes.reason as Error)?.message ?? "";
        if (msg.toLowerCase().includes("unauthenticated") || msg.includes("401")) {
          clearToken();
          router.push("/login");
          return;
        }
      }
      setLoaded(true);
    });
  }, [router]);

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (pw.next !== pw.confirm) {
      setPwError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (pw.next.length < 8) {
      setPwError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    setPwLoading(true);
    setPwError("");
    try {
      await api.auth.changePassword({
        current_password: pw.current,
        password: pw.next,
        password_confirmation: pw.confirm,
      });
      setPwSuccess(true);
      setPw({ current: "", next: "", confirm: "" });
      setTimeout(() => { setPwSuccess(false); setShowPwForm(false); }, 2500);
    } catch (err: unknown) {
      setPwError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setPwLoading(false);
    }
  }

  const kyc = getKyc(profile);
  const st = normalizeStats(stats);

  // KYC progress from /transactions/remaining
  const kycLimit = remaining?.daily_limit ?? remaining?.limit ?? kyc.monthlyLimit;
  const kycUsed = remaining?.used_today ?? remaining?.used ?? 0;
  const kycRemaining = remaining?.remaining ?? Math.max(0, kycLimit - kycUsed);
  const kycPct = kycLimit > 0 ? Math.min(100, Math.round((kycUsed / kycLimit) * 100)) : 0;

  return (
    <div className="bg-white min-h-screen flex">
      <Sidebar active="profil" />

      <main className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between border-b border-gray-50 shrink-0">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Mon profil</h1>
            <p className="text-xs text-gray-400 mt-0.5">Compte marchand Flash.</p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <div className="text-xs font-semibold text-gray-700">{profile?.name ?? "Merchant"}</div>
              <div className="text-[10px] text-gray-400">{profile?.email ?? ""}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#1C28F0] to-[#7B3FE8] flex items-center justify-center text-white font-bold text-sm select-none">
              {initials(profile?.name)}
            </div>
          </div>
        </div>

        <div className="flex-1 px-6 py-5 overflow-y-auto">
          <div className="grid grid-cols-5 gap-4 max-w-5xl">

            {/* ── LEFT — Profile card ─────────────────────────────────────── */}
            <div className="col-span-2 flex flex-col gap-4">

              {/* Avatar + hero */}
              <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
                {/* Gradient banner */}
                <div className="h-16 bg-gradient-to-r from-[#1C28F0] to-[#7B3FE8]" />
                <div className="px-4 pb-4">
                  {/* Avatar (overlapping banner) */}
                  <div className="-mt-7 mb-3 flex items-end justify-between">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1C28F0] to-[#7B3FE8] flex items-center justify-center text-white font-black text-xl border-2 border-white shadow-md select-none">
                      {initials(profile?.name)}
                    </div>
                    {loaded && <KycBadge status={kyc.status} />}
                  </div>

                  {loaded ? (
                    <div className="mt-1">
                      {/* ── 5 champs de GET /auth/me ─────────────────────── */}
                      <InfoRow label="Nom complet" value={profile?.name ?? "—"} />
                      <InfoRow label="Email" value={profile?.email ?? "—"} />
                      <InfoRow label="WhatsApp" value={profile?.whatsapp} mono />
                      <InfoRow
                        label="Tag Flash"
                        value={kyc.tag ? `@${kyc.tag}` : "—"}
                        mono
                        copyable={!!kyc.tag}
                      />
                      <InfoRow
                        label="Lightning Address"
                        value={kyc.lightning || "—"}
                        mono
                        copyable={!!kyc.lightning}
                      />
                      <InfoRow
                        label="Pays"
                        value={
                          profile?.country
                            ? COUNTRY_NAMES[profile.country] ?? profile.country
                            : "—"
                        }
                      />
                    </div>
                  ) : (
                    <div className="mt-1">
                      {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
                    </div>
                  )}
                </div>
              </div>

              {/* Flash tag explainer */}
              {loaded && kyc.lightning && (
                <div className="bg-[#1C28F0] rounded-2xl p-4 text-white">
                  <div className="flex items-center gap-2 mb-2">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M7 13L7 1M1 7L7 1L13 7" stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
                      <path d="M8 13L4.5 7.5H7L6 1L9.5 6.5H7L8 13Z" fill="white" />
                    </svg>
                    <span className="text-xs font-bold">Lightning Address</span>
                  </div>
                  <p className="text-xs text-blue-200 leading-relaxed mb-3">
                    Partagez votre adresse Lightning pour recevoir des sats instantanément depuis n'importe quel wallet compatible.
                  </p>
                  <div className="bg-white/10 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold break-all text-white/90">
                      {kyc.lightning}
                    </span>
                    <CopyChip value={kyc.lightning} />
                  </div>
                </div>
              )}
            </div>

            {/* ── RIGHT — KYC + Stats + Security ─────────────────────────── */}
            <div className="col-span-3 flex flex-col gap-4">

              {/* KYC card */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-[#EEF0FE] flex items-center justify-center">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M7 1L1 3.5V7.5C1 10.5 3.7 13.2 7 14C10.3 13.2 13 10.5 13 7.5V3.5L7 1Z" stroke="#1C28F0" strokeWidth="1.2" />
                        <path d="M4.5 7L6.5 9L9.5 5" stroke="#1C28F0" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <h2 className="text-sm font-bold text-gray-900">Niveau KYC</h2>
                  </div>
                  {loaded && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-[#1C28F0] bg-[#EEF0FE] px-2.5 py-1 rounded-lg">
                        LEVEL {kyc.level}
                      </span>
                      <KycBadge status={kyc.status} />
                    </div>
                  )}
                </div>

                {!loaded ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-2.5 bg-gray-100 rounded-full w-full" />
                    <div className="grid grid-cols-3 gap-2">
                      {[0, 1, 2].map((i) => <div key={i} className="h-16 bg-gray-100 rounded-xl" />)}
                    </div>
                  </div>
                ) : (
                  <>
                    {/* KYC levels ladder */}
                    <div className="flex items-center gap-1 mb-4">
                      {[0, 1, 2, 3].map((lvl) => (
                        <div key={lvl} className="flex items-center gap-1 flex-1 last:flex-none">
                          <div className={`h-1.5 flex-1 rounded-full ${lvl <= kyc.level ? "bg-[#1C28F0]" : "bg-gray-100"}`} />
                          {lvl < 3 && (
                            <div className={`w-3 h-3 rounded-full border-2 flex items-center justify-center text-[8px] font-black ${
                              lvl < kyc.level
                                ? "border-[#1C28F0] bg-[#1C28F0] text-white"
                                : lvl === kyc.level
                                ? "border-[#1C28F0] bg-white text-[#1C28F0]"
                                : "border-gray-200 bg-white text-gray-300"
                            }`}>
                              {lvl + 1}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Progress */}
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold">
                      <span className="text-gray-400">Utilisation journalière</span>
                      <span className={kycPct >= 90 ? "text-red-600" : "text-gray-600"}>
                        {kycPct}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          kycPct >= 90
                            ? "bg-red-500"
                            : kycPct >= 70
                            ? "bg-orange-400"
                            : "bg-gradient-to-r from-[#1C28F0] to-[#7B3FE8]"
                        }`}
                        style={{ width: `${kycPct}%` }}
                      />
                    </div>

                    {/* Amounts */}
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: "Utilisé", value: kycUsed, sub: "aujourd'hui" },
                        { label: "Restant", value: kycRemaining, sub: "aujourd'hui" },
                        { label: "Limite", value: kyc.monthlyLimit || kycLimit, sub: kyc.monthlyLimit ? "/mois" : "/jour" },
                      ].map(({ label, value, sub }) => (
                        <div key={label} className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl p-2.5 text-center">
                          <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-0.5">
                            {label}
                          </div>
                          <div className="text-sm font-black text-gray-900">{fmt(value)}</div>
                          <div className="text-[9px] text-gray-400">{sub} XOF</div>
                        </div>
                      ))}
                    </div>

                    {kycPct >= 90 && (
                      <div className="mt-3 bg-red-50 border border-red-100 rounded-xl px-3 py-2 text-xs text-red-600 font-medium">
                        ⚠ Limite journalière presque atteinte — contactez le support pour augmenter votre plafond.
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Stats Flash card */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-xl bg-[#EEF0FE] flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M1 10L4 6L7 8L10 3L13 5" stroke="#1C28F0" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <h2 className="text-sm font-bold text-gray-900">Statistiques Flash</h2>
                  {loaded && st.streak > 0 && (
                    <span className="ml-auto text-xs font-bold text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      🔥 {st.streak} jour{st.streak > 1 ? "s" : ""} de streak
                    </span>
                  )}
                </div>

                {!loaded ? (
                  <div className="grid grid-cols-3 gap-2 animate-pulse">
                    {[0, 1, 2].map((i) => <div key={i} className="h-20 bg-gray-100 rounded-xl" />)}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      <StatChip value={st.total} label="Transactions" color="blue" />
                      <StatChip value={st.buy} label="Achats BTC" sub="BUY_BITCOIN" color="green" />
                      <StatChip value={st.sell} label="Ventes BTC" sub="SELL_BITCOIN" color="purple" />
                    </div>

                    {/* Volume */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl px-3 py-2.5">
                        <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1">
                          Volume total XOF
                        </div>
                        <div className="text-base font-black text-gray-900">{fmt(st.volumeXof)}</div>
                        <div className="text-[10px] text-gray-400">XOF échangés</div>
                      </div>
                      <div className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl px-3 py-2.5">
                        <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1">
                          Volume total Sats
                        </div>
                        <div className="text-base font-black text-gray-900">{fmt(st.volumeSats)}</div>
                        <div className="text-[10px] text-gray-400">sats Lightning</div>
                      </div>
                    </div>

                    {st.total === 0 && (
                      <div className="mt-3 text-center py-4 text-xs text-gray-400">
                        Aucune statistique disponible pour le moment.
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Security card */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-xl bg-[#EEF0FE] flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <rect x="3" y="6" width="8" height="7" rx="1.5" stroke="#1C28F0" strokeWidth="1.2" />
                      <path d="M5 6V4.5C5 3.12 5.9 2 7 2C8.1 2 9 3.12 9 4.5V6" stroke="#1C28F0" strokeWidth="1.2" />
                      <circle cx="7" cy="9.5" r="1" fill="#1C28F0" />
                    </svg>
                  </div>
                  <h2 className="text-sm font-bold text-gray-900">Sécurité</h2>
                </div>

                {/* Change password */}
                <div className="border border-gray-100 rounded-xl overflow-hidden mb-3">
                  <button
                    onClick={() => { setShowPwForm((v) => !v); setPwError(""); setPwSuccess(false); }}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M2 7L5 4M5 4L8 7M5 4V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M12 7L9 10M9 10L6 7M9 10V4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Changer le mot de passe
                    </span>
                    <svg
                      width="14" height="14" viewBox="0 0 14 14" fill="none"
                      className={`text-gray-400 transition-transform ${showPwForm ? "rotate-180" : ""}`}
                    >
                      <path d="M3 5L7 9L11 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {showPwForm && (
                    <form onSubmit={handlePasswordChange} className="border-t border-gray-100 px-4 py-4 bg-gray-50/50">
                      {pwSuccess && (
                        <div className="bg-green-50 border border-green-200 rounded-xl px-3 py-2.5 text-xs text-green-700 font-semibold mb-3 flex items-center gap-2">
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Mot de passe modifié avec succès !
                        </div>
                      )}
                      {pwError && (
                        <div className="bg-red-50 border border-red-100 rounded-xl px-3 py-2.5 text-xs text-red-600 mb-3">
                          {pwError}
                        </div>
                      )}

                      {(["current", "next", "confirm"] as const).map((field) => (
                        <div key={field} className="mb-2.5">
                          <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">
                            {field === "current"
                              ? "Mot de passe actuel"
                              : field === "next"
                              ? "Nouveau mot de passe"
                              : "Confirmer le nouveau"}
                          </label>
                          <input
                            type="password"
                            value={pw[field]}
                            onChange={(e) => setPw((p) => ({ ...p, [field]: e.target.value }))}
                            required
                            minLength={field !== "current" ? 8 : 1}
                            className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#1C28F0]/20 focus:border-[#1C28F0]"
                          />
                        </div>
                      ))}

                      <div className="flex gap-2 mt-3">
                        <button
                          type="submit"
                          disabled={pwLoading}
                          className="flex-1 bg-[#1C28F0] text-white text-xs font-bold py-2 rounded-lg hover:bg-[#1520C8] disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5"
                        >
                          {pwLoading ? (
                            <>
                              <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.2" />
                                <path d="M12 2C6.48 2 2 6.48 2 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                              </svg>
                              Mise à jour…
                            </>
                          ) : (
                            "Mettre à jour"
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPwForm(false)}
                          className="px-3 text-xs font-semibold text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          Annuler
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Logout */}
                {!logoutConfirm ? (
                  <button
                    onClick={() => setLogoutConfirm(true)}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-red-600 border border-red-100 rounded-xl hover:bg-red-50 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M5 2H2V12H5M9 10L12 7L9 4M12 7H5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Se déconnecter
                    </span>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M5 7H12M9 4L12 7L9 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ) : (
                  <div className="border border-red-200 rounded-xl px-4 py-3 bg-red-50">
                    <p className="text-xs text-red-700 font-semibold mb-3">
                      Confirmer la déconnexion ?
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => { clearToken(); router.push("/login"); }}
                        className="flex-1 bg-red-600 text-white text-xs font-bold py-2 rounded-lg hover:bg-red-700 transition-colors"
                      >
                        Oui, déconnecter
                      </button>
                      <button
                        onClick={() => setLogoutConfirm(false)}
                        className="flex-1 text-xs font-semibold text-gray-600 border border-gray-200 rounded-lg hover:bg-white transition-colors"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-6 py-2.5 flex items-center justify-between shrink-0">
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
