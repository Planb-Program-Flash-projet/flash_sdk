# Flash SDK — DELIVERABLE

> Bitcoin Lightning & Mobile Money integration for Francophone West Africa

---

## Submission

| Resource | Value |
|----------|-------|
| **GitHub Repository** | https://github.com/Bened45/flash-sdk |
| **CDN Build** | `dist/flash-sdk.min.js` (UMD, 27 KB) |
| **CDN Widget** | `dist/flash-checkout.min.js` (standalone, 18 KB) |
| **npm Package** | `flash-sdk` |
| **Merchant Dashboard** | `web/` — Next.js 16 app |
| **Demo Boutique** | `demo/index.html` — "Chez Akossiwa" grocery store |
| **Flash API Docs** | https://docs.bitcoinflash.xyz |
| **Author** | Béni EDAYE — Cotonou, Bénin 🇧🇯 |

---

## What Was Built

### Track 2 — Business Integration

| Component | Description | Location |
|-----------|-------------|----------|
| **SDK (npm)** | TypeScript SDK with ESM, CJS, and UMD builds | `src/`, `dist/` |
| **CDN Widget** | Standalone 18KB script — zero dependencies, auto-discovers buttons | `src/cdn.ts`, `dist/flash-checkout.min.js` |
| **PaymentButton** | Drop-in widget: operator selector + phone modal + real API call | `src/widgets/PaymentButton.ts` |
| **Demo Store** | Full Beninese grocery store ("Chez Akossiwa") showcasing the SDK | `demo/index.html` |
| **WooCommerce Plugin** | WordPress/WooCommerce payment gateway with HMAC webhooks | `plugins/woocommerce/` |
| **API Key Management** | Next.js API routes — generation, validation, proxy | `web/app/api/keys/`, `web/app/api/proxy/` |
| **Merchant Dashboard** | Next.js app with stats, transactions, webhooks, API keys, onboarding | `web/` |
| **Integration SDK Page** | Credential panel + code snippets (CDN/npm/WooCommerce) + live test | `web/app/integration/` |

### Track 3 — Onboarding Experience

| Component | Description | Location |
|-----------|-------------|----------|
| **Onboarding Checklist** | Interactive 3-step wizard: profile, test payment, webhooks | `web/components/OnboardingChecklist.tsx` |
| **Auth Guard** | Client-side protection for authenticated pages | `web/components/AuthGuard.tsx` |
| **Dynamic Profile** | Real user name/avatar from `api.auth.me()` | `web/app/dashboard/page.tsx` |
| **KYC Badge** | Dynamic status (verified/pending) in sidebar | `web/components/Sidebar.tsx` |
| **Educational Tooltips** | Hover tooltips explaining Lightning, Mobile Money, etc. | `web/components/EducationalTooltip.tsx` |
| **Auto Lightning Address** | Resolved from `GET /auth/me` → `tag@bitcoinflash.xyz` | `src/core/FlashSDK.ts` |

---

## Architecture

```
flash-sdk/
├── src/                          # SDK source (TypeScript)
│   ├── core/FlashSDK.ts          # Core SDK (auth, transactions, mock mode)
│   ├── widgets/PaymentButton.ts  # Payment button widget
│   ├── widgets/FlashCheckout.ts  # CDN checkout widget (standalone)
│   ├── utils/FlashAPI.ts         # Lightweight fetch-based HTTP client
│   ├── cdn.ts                    # CDN entry point
│   └── index.ts                  # Main exports
├── dist/                         # Build output
│   ├── flash-sdk.esm.js          # ESM build (38 KB)
│   ├── flash-sdk.cjs.js          # CJS build (38 KB)
│   ├── flash-sdk.min.js          # UMD minified (27 KB)
│   └── flash-checkout.min.js     # CDN standalone (18 KB)
├── demo/                         # Standalone demo page
│   └── index.html                # "Chez Akossiwa" grocery store (Benin)
├── web/                          # Next.js merchant dashboard
│   ├── app/                      # App Router pages
│   │   ├── dashboard/            # Overview, stats, onboarding
│   │   ├── transactions/         # History, filters, export
│   │   ├── paiements/            # Create payment
│   │   ├── integration/          # SDK credentials + code snippets
│   │   ├── webhooks/             # Webhook management
│   │   ├── api-keys/             # API key management
│   │   ├── parametres/           # Settings, preferences
│   │   ├── profil/               # Profile, KYC
│   │   └── api/                  # Backend routes (proxy, keys, webhooks)
│   ├── components/               # Sidebar, AuthGuard, OnboardingChecklist...
│   └── lib/                      # API client, helpers, api-keys store
├── plugins/
│   └── woocommerce/              # WordPress/WooCommerce plugin
├── README.md                     # Full documentation
├── CLAUDE.md                     # Claude Code usage log
└── DELIVERABLE.md                # This file
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **SDK** | TypeScript 5, Rollup, Axios (SDK) / fetch (CDN) |
| **CDN Widget** | TypeScript, vanilla JS, no framework, no dependencies |
| **Web App** | Next.js 16 (Turbopack), React 19, Tailwind CSS, Recharts |
| **WooCommerce Plugin** | PHP 7.4+, WordPress REST API |
| **API Key Management** | Next.js API routes with in-memory store |
| **Build** | Rollup (SDK), Turbopack (Next.js) |

---

## How to Run

### SDK — build from source

```bash
npm install
npm run build
# Output: dist/flash-sdk.{esm,cjs,min}.js + dist/flash-checkout.min.js
```

### Demo store

```bash
npx serve . -p 8080
# Open http://localhost:8080/demo/index.html
```

Edit `FLASH_API_KEY` and `FLASH_USER_ID` at the top of the `<script>` block in `demo/index.html`.

### Merchant dashboard

```bash
cd web
npm install
npm run dev
# Open http://localhost:3000
```

Login with your Flash credentials. Navigate to `/integration` to get your code snippets.

### WooCommerce plugin

1. Zip `plugins/woocommerce/`
2. Upload via **Plugins → Add New → Upload Plugin** in WordPress admin
3. Activate and configure in **WooCommerce → Settings → Payments → Flash**

---

## Key Technical Decisions

### Lightning Address resolution

The merchant's Lightning Address is **never hardcoded**. It is resolved automatically by calling `GET /auth/me` and extracting `flash_tag`:

```typescript
const address = `${user.flash_tag}@bitcoinflash.xyz`
```

This mirrors the Flutter wallet behavior: `'${user.tag}@bitcoinflash.xyz'`.

### Payment payload

```json
{
  "amount": 5000,
  "receiver_address": "merchant@bitcoinflash.xyz",
  "type": "BUY_BITCOIN",
  "number": "22997000000"
}
```

Both `Authorization: Bearer <JWT>` and `X-Staging-User-Id: <userId>` headers are required for the staging API.

### Public proxy routes

The Next.js auth proxy skips token validation for registration/login routes:

```
auth/login · auth/register · auth/verify-otp
auth/regenerate-otp · auth/reactivate · auth/password/*
```

### CDN build vs. npm build

The CDN build (`src/cdn.ts` → `dist/flash-checkout.min.js`) uses a custom `fetch`-based HTTP client (`FlashAPI.ts`) instead of Axios to stay under 20 KB with zero dependencies. The npm build uses Axios for wider compatibility.

---

## Known Limitations

- **Token in localStorage**: Client-side JWT storage is vulnerable to XSS. Production should use httpOnly cookies or a server-side session.
- **Staging URL hardcoded**: The proxy points to `staging.bitcoinflash.xyz`. Use environment variables for production.
- **No test suite**: Unit tests are not yet implemented.
- **API key storage**: Keys are in-memory only. Production needs a database.
- **French only**: The dashboard and plugin are not yet translated to English.

---

## Deliverables Checklist

- [x] GitHub repository (open source)
- [x] README.md — full English documentation (400+ lines)
- [x] DELIVERABLE.md — this file
- [x] CLAUDE.md — Claude Code usage log
- [x] SDK npm package (`flash-sdk`)
- [x] CDN build (`dist/flash-checkout.min.js` — 18 KB)
- [x] PaymentButton drop-in widget
- [x] Merchant dashboard (Next.js, 10+ pages)
- [x] Integration SDK page with credentials + code snippets
- [x] Demo store "Chez Akossiwa" (`demo/index.html`)
- [x] WooCommerce plugin (`plugins/woocommerce/`)
- [x] Auto Lightning Address resolution from Flash API
- [x] Mock mode for offline development
- [ ] Deployed demo URL
- [ ] Video presentation

---

## Contact

**Béni EDAYE** — Developer & Bitcoin advocate, Cotonou, Bénin 🇧🇯

- GitHub: [@Bened45](https://github.com/Bened45)
- Email: benedoffice@gmail.com
- Flash tag: `bened45@bitcoinflash.xyz`
- Flash Docs: https://docs.bitcoinflash.xyz
