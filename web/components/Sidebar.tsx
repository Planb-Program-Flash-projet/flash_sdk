"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { clearToken } from "@/lib/api";

export type ActivePage = "dashboard" | "transactions" | "paiements" | "integration" | "webhooks" | "api-keys" | "parametres" | "profil" | "docs";

interface SidebarProps {
  active: ActivePage;
  profile?: {
    name?: string;
    kyc_status?: string;
    kyc_verified?: boolean;
  };
}

const navItems: { id: ActivePage; label: string; href: string; icon: React.ReactNode }[] = [
  {
    id: "dashboard",
    label: "Tableau de bord",
    href: "/dashboard",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor" />
        <rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.4" />
        <rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.4" />
        <rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.4" />
      </svg>
    ),
  },
  {
    id: "transactions",
    label: "Transactions",
    href: "/transactions",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M2 5H14M2 8H10M2 11H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "paiements",
    label: "Paiements",
    href: "/paiements",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect x="1" y="4" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M1 7H15" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: "integration",
    label: "Integration SDK",
    href: "/integration",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M5 5L2 8L5 11M11 5L14 8L11 11M8 3L7 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "webhooks",
    label: "Webhooks",
    href: "/webhooks",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M3 8H6L8 3L10 13L12 8H15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "api-keys",
    label: "Cles API",
    href: "/api-keys",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="6.5" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9 7L13 3M13 3H9M13 3V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "parametres",
    label: "Parametres",
    href: "/parametres",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.5 4.5M11.5 11.5L12.6 12.6M3.4 12.6L4.5 11.5M11.5 4.5L12.6 3.4"
          stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "profil",
    label: "Mon profil",
    href: "/profil",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M2.5 14c0-3 2.5-4.5 5.5-4.5s5.5 1.5 5.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "docs",
    label: "Documentation",
    href: "/docs",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M3 2H10L13 5V14H3V2Z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 2V5H13" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5 8H11M5 11H9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
];

export default function Sidebar({ active, profile }: SidebarProps) {
  const router = useRouter();

  const kycVerified = profile?.kyc_verified || profile?.kyc_status === "APPROVED";
  const kycLabel = kycVerified ? "Compte verifie" : "Verification en attente";
  const kycColor = kycVerified ? "text-green-600" : "text-orange-500";
  const dotColor = kycVerified ? "bg-green-500" : "bg-orange-500";

  return (
    <aside className="w-52 bg-white border-r border-gray-100 flex flex-col shrink-0 min-h-screen sticky top-0 h-screen">
      <div className="p-5 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-1">
          <Image unoptimized src="/flash-logo.png" alt="Flash" width={110} height={32} className="h-8 w-auto" />
        </div>
        <div className="flex items-center gap-1 mt-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
          <span className={`text-[10px] font-semibold uppercase tracking-wide ${kycColor}`}>
            {kycLabel}
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const isActive = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-[#EEF0FE] text-[#1C28F0] font-semibold"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
              }`}
            >
              <span className={isActive ? "text-[#1C28F0]" : "text-gray-400"}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-4 space-y-3">
        <Link
          href="/paiements"
          className="w-full bg-[#1C28F0] text-white text-sm font-semibold py-2.5 rounded-xl hover:bg-[#1520C8] transition-colors flex items-center justify-center gap-2"
        >
          <span className="text-lg leading-none">+</span>
          Nouveau paiement
        </Link>
        <button
          onClick={() => { clearToken(); router.push("/login"); }}
          className="flex items-center gap-2 px-3 text-sm text-gray-400 hover:text-gray-600 w-full"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M5 2H2V12H5M9 10L12 7L9 4M12 7H5"
              stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"
            />
          </svg>
          Deconnexion
        </button>
      </div>
    </aside>
  );
}
