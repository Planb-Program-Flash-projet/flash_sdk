"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { api, saveToken, saveUserId } from "@/lib/api";

function VerifyOtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const userId = params.get("user_id") ?? "";
  const email = params.get("email") ?? "";
  const mode = params.get("mode") ?? "login"; // "login" | "register"

  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [countdown, setCountdown] = useState(60);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  function handleDigit(i: number, val: string) {
    const clean = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) inputs.current[i + 1]?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (text.length === 6) {
      setDigits(text.split(""));
      inputs.current[5]?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const otp = digits.join("");
    if (otp.length < 6) {
      setError("Entrez les 6 chiffres du code.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await api.auth.verifyOtp({ user_id: userId, code: otp });
      const token = data.token ?? data.access_token ?? data.data?.token;
      const returnedId = data.data?.user?.id ?? userId;
      if (token) saveToken(token);
      if (returnedId) saveUserId(returnedId);
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Code invalide ou expiré.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (countdown > 0) return;
    setResending(true);
    setError("");
    try {
      await api.auth.regenerateOtp({ user_id: userId });
      setSuccess("Nouveau code envoyé !");
      setCountdown(60);
      setDigits(["", "", "", "", "", ""]);
      inputs.current[0]?.focus();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Impossible de renvoyer le code.");
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f0f0ff] flex flex-col">
      <nav className="w-full bg-white/80 backdrop-blur border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center">
          <Link href="/">
            <Image unoptimized src="/flash-logo.png" alt="Flash" width={100} height={32} className="h-7 sm:h-8 w-auto" />
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full max-w-sm sm:max-w-md px-5 py-8 sm:p-10">

          {/* Icon */}
          <div className="flex justify-center mb-5">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#EEF0FE] rounded-2xl flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none" className="sm:w-7 sm:h-7">
                <path d="M4 10C4 7.79 5.79 6 8 6H20C22.21 6 24 7.79 24 10V18C24 20.21 22.21 22 20 22H8C5.79 22 4 20.21 4 18V10Z" stroke="#1C28F0" strokeWidth="1.5" />
                <path d="M4 10L14 16L24 10" stroke="#1C28F0" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 text-center mb-1">
            Vérification email
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 text-center mb-1.5 leading-relaxed">
            {mode === "register"
              ? "Un code à 6 chiffres a été envoyé à"
              : "Confirmez votre identité avec le code envoyé à"}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#1C28F0] text-center mb-6 px-2 break-all">
            {email}
          </p>

          <form onSubmit={handleSubmit}>
            {/* OTP inputs */}
            <div
              className="flex gap-1.5 sm:gap-2 mb-6 w-full"
              onPaste={handlePaste}
            >
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { inputs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => handleDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="flex-1 min-w-0 aspect-square text-center text-base sm:text-xl font-bold border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#1C28F0] focus:bg-[#f8f9ff] transition-all"
                />
              ))}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-xs sm:text-sm text-red-600 mb-4">
                {error}
              </div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-100 rounded-xl px-4 py-3 text-xs sm:text-sm text-green-600 mb-4">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || digits.join("").length < 6}
              className="w-full bg-[#1C28F0] text-white font-bold py-3 rounded-xl hover:bg-[#1520C8] transition-colors text-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" strokeOpacity="0.3" />
                    <path d="M12 2C6.48 2 2 6.48 2 12" stroke="white" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Vérification...
                </>
              ) : (
                "Vérifier →"
              )}
            </button>
          </form>

          {/* Resend */}
          <div className="text-center mt-5">
            <button
              onClick={handleResend}
              disabled={countdown > 0 || resending}
              className="text-xs sm:text-sm text-gray-400 disabled:cursor-not-allowed leading-relaxed"
            >
              {countdown > 0 ? (
                <>Renvoyer dans{" "}<span className="font-semibold text-gray-600 tabular-nums">{countdown}s</span></>
              ) : resending ? (
                "Envoi..."
              ) : (
                <span className="text-[#1C28F0] font-semibold hover:underline cursor-pointer">
                  Renvoyer le code
                </span>
              )}
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            <Link
              href={mode === "register" ? "/register" : "/login"}
              className="text-[#1C28F0] hover:underline"
            >
              ← Retour
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense>
      <VerifyOtpForm />
    </Suspense>
  );
}
