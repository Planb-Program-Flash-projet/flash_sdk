"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  ResponsiveContainer, Tooltip,
} from "recharts";
import { api, clearToken, getToken, type Transaction, type MerchantProfile } from "@/lib/api";
import {
  fmt, parseXof, parseDateStr, formatDate,
  txLabel, statusLabel, statusClass,
} from "@/lib/helpers";
import Sidebar from "@/components/Sidebar";
import AuthGuard from "@/components/AuthGuard";
import OnboardingChecklist from "@/components/OnboardingChecklist";

// ─── Chart helper ─────────────────────────────────────────────────────────────

function buildWeeklyChart(txs: Transaction[]) {
  const days = ["DIM", "LUN", "MAR", "MER", "JEU", "VEN", "SAM"];
  const map: Record<string, number> = {};
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    map[d.toDateString()] = 0;
  }
  txs.forEach((tx) => {
    if (tx.status !== "COMPLETED") return;
    const d = parseDateStr(tx.created_at);
    const key = d.toDateString();
    if (key in map) map[key] = (map[key] ?? 0) + parseXof(tx.amount_xof ?? 0);
  });
  return Object.entries(map).map(([dateStr, amount]) => ({
    day: days[new Date(dateStr).getDay()],
    amount,
  }));
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [onboardingDone, setOnboardingDone] = useState(false);

  useEffect(() => {
    const token = getToken()
    if (!token) {
      router.push("/login")
      return
    }

    // Fetch transactions
    api.transactions.list({ per_page: 50 })
      .then((res) => setTransactions(res.transactions ?? []))
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Erreur";
        if (msg.toLowerCase().includes("unauthenticated") || msg.includes("401")) {
          clearToken();
          router.push("/login");
        } else {
          setError(msg);
        }
      })
      .finally(() => setLoading(false));

    // Fetch user profile
    api.auth.me()
      .then((p) => setProfile(p))
      .catch(() => {});
  }, [router]);

  // ── Computed stats ──────────────────────────────────────────────────────────
  const completed = transactions.filter((t) => t.status === "COMPLETED");
  const totalXof = completed.reduce((s, t) => s + parseXof(t.amount_xof ?? 0), 0);
  const totalSats = completed.reduce((s, t) => s + (t.amount_satoshi ?? 0), 0);
  const conversionRate = transactions.length
    ? Math.round((completed.length / transactions.length) * 100)
    : 0;
  const weeklyData = buildWeeklyChart(transactions);
  const recent = [...transactions]
    .sort((a, b) => parseDateStr(b.created_at).getTime() - parseDateStr(a.created_at).getTime())
    .slice(0, 10);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="bg-white min-h-screen flex flex-col">
      <div className="flex flex-1">
        <Sidebar active="dashboard" profile={profile || undefined} />

        {/* Main */}
        <main className="flex-1 flex flex-col min-h-screen">
          {/* Top bar */}
          <div className="px-6 pt-5 pb-4 flex items-start justify-between border-b border-gray-50">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Tableau de bord</h1>
              <p className="text-xs text-gray-400 mt-0.5">
                Bienvenue sur votre interface de gestion Flash.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="text-right">
                <div className="text-xs font-semibold text-gray-700">
                  {profile?.name || "Chargement..."}
                </div>
                <div className="text-[10px] text-gray-400">
                  {profile?.email || ""}
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-[#1C28F0] flex items-center justify-center text-white font-bold text-sm">
                {(profile?.name || "M").charAt(0).toUpperCase()}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4 scrollbar-thin">
            {/* Loading */}
            {loading && (
              <div className="flex items-center justify-center py-20">
                <svg className="animate-spin w-8 h-8 text-[#1C28F0]" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.2" />
                  <path d="M12 2C6.48 2 2 6.48 2 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>
            )}

            {/* Error */}
            {!loading && error && (
              <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600 mb-4">
                {error}
              </div>
            )}

            {!loading && !error && (
              <>
                {/* Onboarding Checklist */}
                {!onboardingDone && (
                  <OnboardingChecklist
                    userId={profile?.id || null}
                    hasTransactions={completed.length > 0}
                    hasWebhook={false}
                    onComplete={() => {
                      setOnboardingDone(true)
                      localStorage.setItem('flash_onboarding_dismissed', 'true')
                    }}
                  />
                )}

                {/* Stats */}
                <div className="grid grid-cols-4 gap-3 mb-5">
                  <div className="bg-[#f8f9ff] rounded-xl p-3.5 border border-[#e8eaff]">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1">
                      Revenus aujourd&apos;hui
                    </div>
                    <div className="text-xl font-black text-gray-900">
                      {fmt(totalXof)} XOF
                    </div>
                    <div className="text-[10px] text-gray-400 mt-1">
                      {completed.length} paiement{completed.length > 1 ? "s" : ""} complété{completed.length > 1 ? "s" : ""}
                    </div>
                  </div>
                  <div className="bg-[#f8f9ff] rounded-xl p-3.5 border border-[#e8eaff]">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1">
                      Transactions
                    </div>
                    <div className="text-xl font-black text-gray-900">{transactions.length}</div>
                  </div>
                  <div className="bg-[#f8f9ff] rounded-xl p-3.5 border border-[#e8eaff]">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1">
                      Sats reçus
                    </div>
                    <div className="text-xl font-black text-gray-900">
                      {fmt(totalSats)}{" "}
                      <span className="text-xs font-semibold text-gray-500">sats</span>
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 rounded-full bg-[#1C28F0]"></span>
                      <span className="text-[10px] text-gray-400">Lightning Network</span>
                    </div>
                  </div>
                  <div className="bg-[#f8f9ff] rounded-xl p-3.5 border border-[#e8eaff]">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1">
                      Taux conversion
                    </div>
                    <div className="text-xl font-black text-gray-900">{conversionRate}%</div>
                  </div>
                </div>

                {/* Chart + Flash Velocity */}
                <div className="grid grid-cols-3 gap-4 mb-5">
                  <div className="col-span-2 bg-white border border-gray-100 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-bold text-gray-900 text-sm">Revenus Hebdomadaires</h2>
                      <span className="text-xs text-gray-400 border border-gray-200 rounded-lg px-2 py-1">
                        Cette semaine
                      </span>
                    </div>
                    <ResponsiveContainer width="100%" height={160}>
                      <BarChart data={weeklyData} barSize={24} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 9, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{ fontSize: "11px", borderRadius: "8px", border: "1px solid #e5e7eb" }}
                          formatter={(v) => [`${fmt(Number(v))} XOF`, "Revenus"]}
                        />
                        <Bar dataKey="amount" fill="#1C28F0" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-[#1C28F0] rounded-xl p-4 flex flex-col">
                    <h3 className="text-white font-bold text-sm mb-2">Flash Velocity</h3>
                    <p className="text-blue-200 text-xs leading-relaxed flex-1">
                      Encaissez instantanément via Bitcoin Lightning et Mobile Money.
                    </p>
                    <div className="flex items-center gap-2 mt-3 mb-3">
                      <span className="text-blue-200 text-xs">Temps de settlement</span>
                      <span className="bg-white/20 text-white text-xs font-bold px-2 py-0.5 rounded-full">2.5s</span>
                    </div>
                    <Link
                      href="/paiements"
                      className="w-full bg-white text-[#1C28F0] text-xs font-bold py-2 rounded-lg hover:bg-blue-50 transition-colors text-center"
                    >
                      Configurer l&apos;API
                    </Link>
                  </div>
                </div>

                {/* Transactions table */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-bold text-gray-900 text-sm">Transactions récentes</h2>
                    <Link
                      href="/transactions"
                      className="text-[#1C28F0] text-xs font-semibold hover:underline"
                    >
                      Voir tout
                    </Link>
                  </div>

                  {recent.length === 0 ? (
                    <div className="border border-dashed border-gray-200 rounded-xl py-14 flex flex-col items-center text-center">
                      <div className="w-12 h-12 bg-[#EEF0FE] rounded-xl flex items-center justify-center mb-3">
                        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                          <path d="M3 5H19M3 8H13M3 11H10" stroke="#1C28F0" strokeWidth="1.5" strokeLinecap="round" />
                          <circle cx="17" cy="17" r="4" stroke="#1C28F0" strokeWidth="1.5" />
                          <path d="M17 15V17.5M17 19V19.5" stroke="#1C28F0" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </div>
                      <p className="text-sm font-semibold text-gray-700 mb-1">
                        Aucune transaction pour l&apos;instant
                      </p>
                      <p className="text-xs text-gray-400 max-w-xs">
                        Vos transactions apparaîtront ici dès qu&apos;un paiement sera reçu.
                      </p>
                      <Link
                        href="/paiements"
                        className="mt-5 bg-[#1C28F0] text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-[#1520C8] transition-colors"
                      >
                        + Créer un paiement test
                      </Link>
                    </div>
                  ) : (
                    <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-gray-100">
                            {["Date", "Description", "Montant XOF", "Montant Sats", "Statut"].map((h) => (
                              <th key={h} className="text-left text-gray-400 font-semibold uppercase tracking-wide px-4 py-2.5">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {recent.map((tx) => {
                            const s = statusLabel(tx.status);
                            return (
                              <tr key={tx.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                                <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                                  {formatDate(tx.created_at)}
                                </td>
                                <td className="px-4 py-3 font-medium text-gray-800 max-w-[140px] truncate">
                                  {txLabel(tx.type) || tx.description || tx.client_name || `#${tx.id.slice(0, 8)}`}
                                </td>
                                <td className="px-4 py-3 font-semibold text-gray-800 whitespace-nowrap">
                                  {fmt(parseXof(tx.amount_xof ?? 0))} XOF
                                </td>
                                <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                                  {fmt(tx.amount_satoshi ?? 0)} sats
                                </td>
                                <td className="px-4 py-3">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${statusClass(s.color)}`}>
                                    {s.text}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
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
    </div>
  );
}
