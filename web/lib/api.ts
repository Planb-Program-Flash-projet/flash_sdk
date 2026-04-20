const BASE_URL = "/api/proxy";

// ─── Token & User ID helpers ─────────────────────────────────────────────────

export function saveToken(token: string) {
  localStorage.setItem("flash_token", token);
}
export function getToken(): string {
  return typeof window !== "undefined"
    ? localStorage.getItem("flash_token") ?? ""
    : "";
}
export function clearToken() {
  localStorage.removeItem("flash_token");
  localStorage.removeItem("flash_user_id");
}
export function saveUserId(id: string) {
  if (id) localStorage.setItem("flash_user_id", id);
}
export function getUserId(): string {
  return typeof window !== "undefined"
    ? localStorage.getItem("flash_user_id") ?? ""
    : "";
}

// ─── Base request ─────────────────────────────────────────────────────────────

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("flash_token") : null;
  const userId = getUserId();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "X-Staging-User-Id": userId } : {}),
    ...((options.headers as Record<string, string>) ?? {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    headers,
    ...options,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Erreur ${res.status}`);
  }

  return data as T;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type Transaction = {
  id: string;
  amount_xof: string | number;
  amount_satoshi: number;
  status: "COMPLETED" | "PENDING" | "FAILED" | string;
  created_at: string;
  client_name?: string;
  description?: string;
  type?: "BUY_BITCOIN" | "SELL_BITCOIN" | string;
  phone?: string;
  operator?: string;
  payment_url?: string;
  lightning_invoice?: string;
};

export type KycTier = {
  level?: number;
  label?: string;
  monthly_limit?: number;
  daily_limit?: number;
  max_amount?: number;
};

export type MerchantProfile = {
  id: string;
  name: string;
  email: string;
  whatsapp?: string;
  country?: string;
  flash_tag?: string;
  tag?: string;
  lightning_address?: string;
  operator?: string;
  kyc_verified?: boolean;
  kyc_status?: "PENDING" | "APPROVED" | "REJECTED" | string;
  kyc_level?: number;
  kyc_tier?: KycTier;
  created_at?: string;
};

export type FlashbackStats = {
  success?: boolean;
  // flat or nested under "data" / "stats"
  total?: number;
  total_transactions?: number;
  transactions_count?: number;
  buy?: number;
  total_buy?: number;
  buy_transactions?: number;
  sell?: number;
  total_sell?: number;
  sell_transactions?: number;
  streak?: number;
  streak_days?: number;
  volume_xof?: number | string;
  total_volume_xof?: number | string;
  volume_satoshi?: number;
  total_volume_satoshi?: number;
  data?: Omit<FlashbackStats, "data" | "success">;
  stats?: Omit<FlashbackStats, "data" | "stats" | "success">;
};

export type RemainingInfo = {
  success?: boolean;
  remaining?: number;
  daily_limit?: number;
  limit?: number;
  used_today?: number;
  used?: number;
  message?: string;
};

export type CreateTransactionPayload = {
  amount: number;
  phone: string;
  operator: "MTN" | "MOOV" | "CELTIIS";
  type: "BUY_BITCOIN" | "SELL_BITCOIN";
};

export type CreateTransactionResponse = {
  success: boolean;
  message?: string;
  transaction?: Transaction;
  payment_url?: string;
  lightning_invoice?: string;
  data?: {
    transaction?: Transaction;
    payment_url?: string;
    lightning_invoice?: string;
  };
};

// ─── API ──────────────────────────────────────────────────────────────────────

export const api = {
  auth: {
    register: (body: {
      name: string;
      email: string;
      password: string;
      password_confirmation: string;
      whatsapp: string;
      country: string;
    }) =>
      request<{ data: { user: { id: string } } }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    login: (body: { email: string; password: string }) =>
      request<{
        token?: string;
        access_token?: string;
        requires_otp?: boolean;
        data?: { token?: string; access_token?: string; user?: { id: string } };
      }>("/auth/login", { method: "POST", body: JSON.stringify(body) }),

    verifyOtp: (body: { user_id: string; code: string }) =>
      request<{
        token?: string;
        access_token?: string;
        data?: { token?: string; access_token?: string; user?: { id: string } };
      }>("/auth/verify-otp", { method: "POST", body: JSON.stringify(body) }),

    regenerateOtp: (body: { user_id: string }) =>
      request("/auth/regenerate-otp", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    reactivate: (body: { email: string }) =>
      request<{ success: boolean; data: string; message: string }>(
        "/auth/reactivate",
        { method: "POST", body: JSON.stringify(body) }
      ),

    logout: () => request("/auth/logout", { method: "POST" }),

    me: async (): Promise<MerchantProfile> => {
      const raw = await request<Record<string, unknown>>("/auth/me", { method: "GET" });
      // Flash API wraps responses in various envelopes; unwrap all known patterns:
      // { data: { user: {...} } }  |  { data: {...} }  |  { user: {...} }  |  flat
      const unwrapped =
        ((raw?.data as Record<string, unknown>)?.user as MerchantProfile | undefined) ??
        (raw?.data as MerchantProfile | undefined) ??
        (raw?.user as MerchantProfile | undefined) ??
        (raw as unknown as MerchantProfile);
      return unwrapped;
    },

    resetRequest: (body: { email: string }) =>
      request("/auth/password/reset-request", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    resetPassword: (body: { token: string; password: string }) =>
      request("/auth/password/reset", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    changePassword: (body: {
      current_password: string;
      password: string;
      password_confirmation: string;
    }) =>
      request<{ success: boolean; message?: string }>("/auth/password/change", {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },

  transactions: {
    list: (params?: {
      page?: number;
      per_page?: number;
      type?: string;
      status?: string;
    }) => {
      const filtered: Record<string, string> = {};
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          if (v !== undefined && v !== "" && v !== "all") {
            filtered[k] = String(v);
          }
        }
      }
      const qs = Object.keys(filtered).length
        ? "?" + new URLSearchParams(filtered).toString()
        : "";
      return request<{
        success: boolean;
        transactions: Transaction[];
        total?: number;
        current_page?: number;
        last_page?: number;
        per_page?: number;
      }>(`/transactions${qs}`);
    },

    create: (body: CreateTransactionPayload) =>
      request<CreateTransactionResponse>("/transactions/create", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    remaining: () => request<RemainingInfo>("/transactions/remaining"),

    flashback: () => request<FlashbackStats>("/transactions/flashback"),
  },
};
