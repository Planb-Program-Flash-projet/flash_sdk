"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api, clearToken, type Transaction } from "@/lib/api";
import {
  fmt, parseXof, parseDateStr, formatDate,
  txLabel, statusLabel, statusClass,
} from "@/lib/helpers";
import Sidebar from "@/components/Sidebar";

const PER_PAGE = 20;

type Filters = {
  type: string;   // "" | "BUY_BITCOIN" | "SELL_BITCOIN"
  status: string; // "" | "PENDING" | "COMPLETED" | "FAILED"
};

export default function TransactionsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<Filters>({ type: "", status: "" });

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api.transactions
      .list({
        page,
        per_page: PER_PAGE,
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      })
      .then((res) => {
        setTransactions(res.transactions ?? []);
        setTotal(res.total ?? res.transactions?.length ?? 0);
        setLastPage(res.last_page ?? 1);
      })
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
  }, [page, filters, router]);

  useEffect(() => { load(); }, [load]);

  // Reset to page 1 when filters change
  function applyFilter(next: Partial<Filters>) {
    setPage(1);
    setFilters((f) => ({ ...f, ...next }));
  }

  const sorted = [...transactions].sort(
    (a, b) => parseDateStr(b.created_at).getTime() - parseDateStr(a.created_at).getTime()
  );

  return (
    <div className="bg-white min-h-screen flex">
      <Sidebar active="transactions" />

      <main className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between border-b border-gray-50">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Transactions</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Historique complet de toutes vos transactions.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <div className="text-xs font-semibold text-gray-700">Merchant Profile</div>
              <div className="text-[10px] text-gray-400">Flash Merchant</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#1C28F0] flex items-center justify-center text-white font-bold text-sm">
              M
            </div>
          </div>
        </div>

        <div className="flex-1 px-6 py-4">
          {/* Filter bar */}
          <div className="flex items-center gap-3 mb-4">
            <select
              value={filters.type}
              onChange={(e) => applyFilter({ type: e.target.value })}
              className="text-xs border border-gray-200 rounded-lg px-3 py-2 text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-[#1C28F0]/20 focus:border-[#1C28F0]"
            >
              <option value="">Tous les types</option>
              <option value="BUY_BITCOIN">Achat Bitcoin</option>
              <option value="SELL_BITCOIN">Vente Bitcoin</option>
            </select>

            <select
              value={filters.status}
              onChange={(e) => applyFilter({ status: e.target.value })}
              className="text-xs border border-gray-200 rounded-lg px-3 py-2 text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-[#1C28F0]/20 focus:border-[#1C28F0]"
            >
              <option value="">Tous les statuts</option>
              <option value="COMPLETED">Confirmé</option>
              <option value="PENDING">En cours</option>
              <option value="FAILED">Échoué</option>
            </select>

            {(filters.type || filters.status) && (
              <button
                onClick={() => applyFilter({ type: "", status: "" })}
                className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Effacer les filtres
              </button>
            )}

            <span className="ml-auto text-xs text-gray-400">
              {loading ? "Chargement…" : `${total} transaction${total > 1 ? "s" : ""}`}
            </span>
          </div>

          {/* Error */}
          {!loading && error && (
            <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600 mb-4 flex items-center justify-between">
              {error}
              <button onClick={load} className="text-xs font-semibold underline">Réessayer</button>
            </div>
          )}

          {/* Loading skeleton */}
          {loading && (
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden animate-pulse">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex gap-4 px-4 py-3 border-b border-gray-50">
                  <div className="h-3 bg-gray-100 rounded w-32" />
                  <div className="h-3 bg-gray-100 rounded w-24" />
                  <div className="h-3 bg-gray-100 rounded w-20 ml-auto" />
                  <div className="h-3 bg-gray-100 rounded w-16" />
                  <div className="h-5 bg-gray-100 rounded-full w-16" />
                </div>
              ))}
            </div>
          )}

          {/* Table */}
          {!loading && !error && (
            <>
              {sorted.length === 0 ? (
                <div className="border border-dashed border-gray-200 rounded-xl py-16 flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-[#EEF0FE] rounded-xl flex items-center justify-center mb-3">
                    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                      <path d="M3 5H19M3 8H13M3 11H10" stroke="#1C28F0" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">
                    Aucune transaction trouvée
                  </p>
                  <p className="text-xs text-gray-400">
                    {filters.type || filters.status
                      ? "Essayez de modifier vos filtres."
                      : "Vos transactions apparaîtront ici dès qu'un paiement sera reçu."}
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50/50">
                        {["Date", "Type", "Téléphone", "Montant XOF", "Montant Sats", "Statut"].map((h) => (
                          <th
                            key={h}
                            className="text-left text-gray-400 font-semibold uppercase tracking-wide px-4 py-2.5"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((tx) => {
                        const s = statusLabel(tx.status);
                        return (
                          <tr
                            key={tx.id}
                            className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
                          >
                            <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                              {formatDate(tx.created_at)}
                            </td>
                            <td className="px-4 py-3 font-medium text-gray-800">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                tx.type === "BUY_BITCOIN"
                                  ? "bg-blue-50 text-blue-700"
                                  : tx.type === "SELL_BITCOIN"
                                  ? "bg-purple-50 text-purple-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}>
                                {tx.type === "BUY_BITCOIN" && (
                                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                                    <path d="M4 7V1M1 4L4 1L7 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                )}
                                {tx.type === "SELL_BITCOIN" && (
                                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                                    <path d="M4 1V7M7 4L4 7L1 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                )}
                                {txLabel(tx.type) || tx.type || "—"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-gray-500 font-mono">
                              {tx.phone ?? tx.client_name ?? "—"}
                            </td>
                            <td className="px-4 py-3 font-semibold text-gray-800 whitespace-nowrap">
                              {fmt(parseXof(tx.amount_xof ?? 0))} XOF
                            </td>
                            <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                              {tx.amount_satoshi ? `${fmt(tx.amount_satoshi)} sats` : "—"}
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

              {/* Pagination */}
              {lastPage > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs text-gray-400">
                    Page {page} sur {lastPage}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 disabled:opacity-40 hover:bg-gray-50 transition-colors"
                    >
                      ← Précédent
                    </button>
                    {Array.from({ length: Math.min(5, lastPage) }, (_, i) => {
                      const start = Math.max(1, Math.min(page - 2, lastPage - 4));
                      const p = start + i;
                      return (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={`text-xs w-7 h-7 rounded-lg font-semibold transition-colors ${
                            p === page
                              ? "bg-[#1C28F0] text-white"
                              : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                      disabled={page === lastPage}
                      className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 disabled:opacity-40 hover:bg-gray-50 transition-colors"
                    >
                      Suivant →
                    </button>
                  </div>
                </div>
              )}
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
  );
}
