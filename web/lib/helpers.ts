// ─── Date parsing (created_at comes as "16 novembre 2025" from Flash API) ─────

const FRENCH_MONTHS: Record<string, number> = {
  janvier: 0, février: 1, mars: 2, avril: 3, mai: 4, juin: 5,
  juillet: 6, août: 7, septembre: 8, octobre: 9, novembre: 10, décembre: 11,
};

export function parseDateStr(s: string): Date {
  const parts = s.trim().split(/\s+/);
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = FRENCH_MONTHS[parts[1].toLowerCase()];
    const year = parseInt(parts[2], 10);
    if (!isNaN(day) && month !== undefined && !isNaN(year)) {
      return new Date(year, month, day);
    }
  }
  return new Date(s);
}

export function formatDate(raw: string): string {
  const d = parseDateStr(raw);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();
  const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (isToday) return `Aujourd'hui, ${time}`;
  if (isYesterday) return `Hier, ${time}`;
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" }) + `, ${time}`;
}

// ─── Amount (amount_xof may arrive as "1000XOF") ──────────────────────────────

export function parseXof(v: string | number): number {
  if (typeof v === "number") return v;
  return parseFloat(v.replace(/[^0-9.]/g, "")) || 0;
}

export function fmt(n: number): string {
  return n.toLocaleString("fr-FR");
}

// ─── Transaction labels ───────────────────────────────────────────────────────

export function txLabel(type?: string): string {
  if (type === "BUY_BITCOIN") return "Achat Bitcoin";
  if (type === "SELL_BITCOIN") return "Vente Bitcoin";
  return type ?? "";
}

export function statusLabel(s: string): { text: string; color: "green" | "orange" | "red" | "gray" } {
  if (s === "COMPLETED") return { text: "Confirmé", color: "green" };
  if (s === "PENDING") return { text: "En cours", color: "orange" };
  if (s === "FAILED") return { text: "Échoué", color: "red" };
  return { text: s, color: "gray" };
}

export function statusClass(color: string): string {
  if (color === "green") return "bg-green-100 text-green-700";
  if (color === "orange") return "bg-orange-100 text-orange-700";
  if (color === "red") return "bg-red-100 text-red-600";
  return "bg-gray-100 text-gray-600";
}
