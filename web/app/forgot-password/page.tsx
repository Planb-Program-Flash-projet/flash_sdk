"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email) {
      setError("Veuillez entrer votre adresse email.");
      return;
    }
    setLoading(true);
    try {
      await api.auth.resetRequest({ email });
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'envoi.");
    } finally {
      setLoading(false);
    }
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
          <div className="flex justify-center mb-6">
            <div className="w-14 h-14 bg-[#EEF0FE] rounded-2xl flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <rect x="5" y="10" width="18" height="13" rx="2" stroke="#1C28F0" strokeWidth="1.5" />
                <path d="M9 10V7C9 4.79 11.24 3 14 3C16.76 3 19 4.79 19 7V10" stroke="#1C28F0" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="14" cy="16" r="2" fill="#1C28F0" />
              </svg>
            </div>
          </div>

          {sent ? (
            <>
              <h1 className="text-2xl font-black text-gray-900 text-center mb-2">Email envoyé !</h1>
              <p className="text-sm text-gray-400 text-center mb-6">
                Vérifiez votre boîte mail. Un lien de réinitialisation a été envoyé à{" "}
                <span className="font-semibold text-gray-700">{email}</span>.
              </p>
              <div className="bg-green-50 border border-green-100 rounded-xl px-4 py-3 text-sm text-green-600 text-center mb-6">
                Pensez à vérifier vos spams si vous ne le recevez pas.
              </div>
              <Link
                href="/login"
                className="block w-full bg-[#1C28F0] text-white font-bold py-3 rounded-xl hover:bg-[#1520C8] transition-colors text-sm text-center"
              >
                Retour à la connexion
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-black text-gray-900 text-center mb-1">
                Mot de passe oublié
              </h1>
              <p className="text-sm text-gray-400 text-center mb-7">
                Entrez votre email pour recevoir un lien de réinitialisation.
              </p>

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
                  disabled={loading}
                  className="w-full bg-[#1C28F0] text-white font-bold py-3 rounded-xl hover:bg-[#1520C8] transition-colors text-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" strokeOpacity="0.3" />
                        <path d="M12 2C6.48 2 2 6.48 2 12" stroke="white" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                      Envoi...
                    </>
                  ) : (
                    "Envoyer le lien →"
                  )}
                </button>
              </form>

              <p className="text-center text-xs text-gray-400 mt-5">
                <Link href="/login" className="text-[#1C28F0] hover:underline">
                  ← Retour à la connexion
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
