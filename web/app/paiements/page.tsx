"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, clearToken, type CreateTransactionPayload, type Transaction } from "@/lib/api";
import { fmt, parseXof, formatDate, txLabel, statusLabel, statusClass } from "@/lib/helpers";
import Sidebar from "@/components/Sidebar";

type Operator = "MTN" | "MOOV" | "CELTIIS";
type TxType = "BUY_BITCOIN" | "SELL_BITCOIN";

type FormState = {
  amount: string;
  phone: string;
  operator: Operator;
  type: TxType;
};

const OPERATORS: { value: Operator; label: string; color: string }[] = [
  { value: "MTN", label: "MTN Mobile Money", color: "bg-yellow-400" },
  { value: "MOOV", label: "Moov Money", color: "bg-blue-500" },
  { value: "CELTIIS", label: "Celtiis Cash", color: "bg-green-500" },
];

const VALID_OPERATORS: Operator[] = ["MTN", "MOOV", "CELTIIS"];

function loadDefaults(): Pick<FormState, "operator" | "phone"> {
  const op = localStorage.getItem("flash_default_operator") as Operator | null;
  const phone = localStorage.getItem("flash_default_phone") ?? "";
  return {
    operator: op && VALID_OPERATORS.includes(op) ? op : "MTN",
    phone,
  };
}

export default function PaiementsPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>({
    amount: "",
    phone: "",
    operator: "MTN",
    type: "BUY_BITCOIN",
  });

  // Load saved preferences on mount
  useEffect(() => {
    const defaults = loadDefaults();
    setForm((f) => ({ ...f, ...defaults }));
  }, []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    transaction?: Transaction;
    payment_url?: string;
    lightning_invoice?: string;
  } | null>(null);

  function set(key: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseInt(form.amount, 10);
    if (!amount || amount <= 0) { setError("Montant invalide."); return; }
    if (!form.phone.trim()) { setError("Numéro de téléphone requis."); return; }

    setLoading(true);
    setError("");
    setResult(null);

    const payload: CreateTransactionPayload = {
      amount,
      phone: form.phone.trim(),
      operator: form.operator,
      type: form.type,
    };

    try {
      const res = await api.transactions.create(payload);
      const tx = res.transaction ?? res.data?.transaction;
      const paymentUrl = res.payment_url ?? res.data?.payment_url;
      const invoice = res.lightning_invoice ?? res.data?.lightning_invoice;
      setResult({ transaction: tx, payment_url: paymentUrl, lightning_invoice: invoice });
      setForm({ amount: "", phone: "", operator: "MTN", type: "BUY_BITCOIN" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur";
      if (msg.toLowerCase().includes("unauthenticated") || msg.includes("401")) {
        clearToken();
        router.push("/login");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  const s = result?.transaction ? statusLabel(result.transaction.status) : null;

  return (
    <div className="bg-white min-h-screen flex">
      <Sidebar active="paiements" />

      <main className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between border-b border-gray-50">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Nouveau paiement</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Créez une transaction Bitcoin via Mobile Money.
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

        <div className="flex-1 px-6 py-6">
          <div className="max-w-2xl">

            {/* Success result */}
            {result && (
              <div className="mb-6 bg-green-50 border border-green-200 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span className="text-sm font-bold text-green-800">Transaction créée avec succès</span>
                </div>

                {result.transaction && (
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="bg-white rounded-xl p-3 border border-green-100">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase mb-1">Type</div>
                      <div className="text-sm font-semibold text-gray-800">
                        {txLabel(result.transaction.type)}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-green-100">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase mb-1">Montant</div>
                      <div className="text-sm font-semibold text-gray-800">
                        {fmt(parseXof(result.transaction.amount_xof ?? 0))} XOF
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-green-100">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase mb-1">Statut</div>
                      {s && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${statusClass(s.color)}`}>
                          {s.text}
                        </span>
                      )}
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-green-100">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase mb-1">Date</div>
                      <div className="text-sm font-semibold text-gray-800">
                        {formatDate(result.transaction.created_at)}
                      </div>
                    </div>
                  </div>
                )}

                {result.payment_url && (
                  <div className="bg-white rounded-xl p-3 border border-green-100 mb-3">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase mb-1">Lien de paiement</div>
                    <a
                      href={result.payment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#1C28F0] font-medium break-all hover:underline"
                    >
                      {result.payment_url}
                    </a>
                  </div>
                )}

                {result.lightning_invoice && (
                  <div className="bg-white rounded-xl p-3 border border-green-100">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase mb-1">Lightning Invoice</div>
                    <p className="text-[10px] font-mono text-gray-600 break-all">{result.lightning_invoice}</p>
                  </div>
                )}

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => setResult(null)}
                    className="text-xs text-[#1C28F0] font-semibold border border-[#1C28F0]/20 rounded-lg px-3 py-1.5 hover:bg-[#EEF0FE] transition-colors"
                  >
                    + Nouveau paiement
                  </button>
                  <Link
                    href="/transactions"
                    className="text-xs text-gray-500 font-semibold border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
                  >
                    Voir les transactions
                  </Link>
                </div>
              </div>
            )}

            {/* Form */}
            {!result && (
              <form onSubmit={handleSubmit} className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
                <h2 className="text-sm font-bold text-gray-900 mb-5">Détails du paiement</h2>

                {/* Type selector */}
                <div className="mb-5">
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Type de transaction
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["BUY_BITCOIN", "SELL_BITCOIN"] as TxType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => set("type", t)}
                        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                          form.type === t
                            ? t === "BUY_BITCOIN"
                              ? "border-[#1C28F0] bg-[#EEF0FE] text-[#1C28F0]"
                              : "border-purple-500 bg-purple-50 text-purple-700"
                            : "border-gray-200 text-gray-500 hover:border-gray-300"
                        }`}
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          {t === "BUY_BITCOIN" ? (
                            <path d="M8 13V3M3 8L8 3L13 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          ) : (
                            <path d="M8 3V13M13 8L8 13L3 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          )}
                        </svg>
                        {txLabel(t)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Amount */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Montant (XOF)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      value={form.amount}
                      onChange={(e) => set("amount", e.target.value)}
                      placeholder="Ex : 5000"
                      required
                      className="w-full text-sm border border-gray-200 rounded-xl px-4 py-2.5 pr-14 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1C28F0]/20 focus:border-[#1C28F0]"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">
                      XOF
                    </span>
                  </div>
                </div>

                {/* Phone */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Numéro Mobile Money
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    placeholder="Ex : 97000000"
                    required
                    className="w-full text-sm border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1C28F0]/20 focus:border-[#1C28F0]"
                  />
                </div>

                {/* Operator */}
                <div className="mb-6">
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    Opérateur Mobile Money
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {OPERATORS.map((op) => (
                      <button
                        key={op.value}
                        type="button"
                        onClick={() => set("operator", op.value)}
                        className={`flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border-2 text-xs font-semibold transition-all ${
                          form.operator === op.value
                            ? "border-[#1C28F0] bg-[#EEF0FE] text-[#1C28F0]"
                            : "border-gray-200 text-gray-500 hover:border-gray-300"
                        }`}
                      >
                        <span className={`w-5 h-5 rounded-full ${op.color}`} />
                        {op.value}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-xs text-red-600 mb-4">
                    {error}
                  </div>
                )}

                {/* Summary + submit */}
                {form.amount && form.phone && (
                  <div className="bg-[#f8f9ff] border border-[#e8eaff] rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-gray-400 font-semibold uppercase">Récapitulatif</div>
                      <div className="text-sm font-bold text-gray-900 mt-0.5">
                        {txLabel(form.type)} — {fmt(parseInt(form.amount) || 0)} XOF
                      </div>
                      <div className="text-xs text-gray-500">
                        {form.phone} · {form.operator}
                      </div>
                    </div>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="#1C28F0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1C28F0] text-white text-sm font-bold py-3 rounded-xl hover:bg-[#1520C8] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.2" />
                        <path d="M12 2C6.48 2 2 6.48 2 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                      Traitement en cours…
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M7 13L7 1M1 7L7 1L13 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Créer le paiement
                    </>
                  )}
                </button>
              </form>
            )}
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
