"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

function ReactivateForm() {
  const router = useRouter();
  const params = useSearchParams();
  const emailParam = params.get("email") ?? "";

  const [email, setEmail] = useState(emailParam);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Auto-send if email already known
  useEffect(() => {
    if (emailParam) handleSend(emailParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSend(target: string) {
    if (!target) return;
    setError("");
    setLoading(true);
    try {
      const res = await api.auth.reactivate({ email: target });
      // data is the user_id string directly
      const userId = typeof res.data === "string" ? res.data : "";
      router.push(
        `/verify-otp?user_id=${encodeURIComponent(userId)}&email=${encodeURIComponent(target)}&mode=reactivate`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de la réactivation.");
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) { setError("Veuillez entrer votre email."); return; }
    await handleSend(email);
  }

  return (
    <div className="min-h-screen bg-[#f0f0ff] flex flex-col">
      <nav className="w-full bg-white/80 backdrop-blur border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center">
          <Link href="/">
            <Image unoptimized src="/flash-logo.png" alt="Flash" width={100} height={32} className="h-8 w-auto" />
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full max-w-md p-8">
          <div className="flex justify-center mb-5">
            <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <path d="M14 4L25 23H3L14 4Z" stroke="#F59E0B" strokeWidth="1.5" fill="none" />
                <path d="M14 11V16" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="14" cy="19.5" r="1" fill="#F59E0B" />
              </svg>
            </div>
          </div>

          <h1 className="text-2xl font-black text-gray-900 text-center mb-1">
            Compte non activé
          </h1>
          <p className="text-sm text-gray-400 text-center mb-7 leading-relaxed">
            Votre compte existe mais n&apos;a pas encore été activé.
            {emailParam
              ? " Envoi du code de réactivation en cours..."
              : " Entrez votre email pour recevoir un code de réactivation."}
          </p>

          {loading && (
            <div className="flex justify-center mb-6">
              <svg className="animate-spin w-8 h-8 text-[#1C28F0]" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.2" />
                <path d="M12 2C6.48 2 2 6.48 2 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>
          )}

          {!emailParam && !loading && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Adresse email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#1C28F0] focus:ring-2 focus:ring-[#1C28F0]/10 transition-all"
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-[#1C28F0] text-white font-bold py-3 rounded-xl hover:bg-[#1520C8] transition-colors text-sm flex items-center justify-center gap-2"
              >
                Envoyer le code →
              </button>
            </form>
          )}

          {error && emailParam && (
            <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600 mb-4">
              {error}
            </div>
          )}

          <p className="text-center text-xs text-gray-400 mt-5">
            <Link href="/login" className="text-[#1C28F0] hover:underline">
              ← Retour à la connexion
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ReactivatePage() {
  return (
    <Suspense>
      <ReactivateForm />
    </Suspense>
  );
}
