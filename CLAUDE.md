# CLAUDE.md — Flash SDK Project

## Project Overview

Flash SDK is a TypeScript SDK + CDN widget for accepting Bitcoin Lightning payments via Mobile Money in West Africa (Benin, Togo, Cote d'Ivoire).

## Tech Stack

- **SDK**: TypeScript, Rollup (ESM/CJS/UMD), Axios
- **CDN Widget**: TypeScript, vanilla JS, fetch() — 18KB standalone
- **Web App**: Next.js 16 (Turbopack), React 19, Tailwind CSS, Recharts
- **WooCommerce Plugin**: PHP 7.4+, WordPress REST API
- **API Key Management**: Next.js API routes with in-memory store

## Build Commands

```bash
# SDK
npm install
npm run build          # Builds dist/flash-sdk.{esm,cjs,min,checkout}.js

# Web app (Next.js dashboard)
cd web
npm install
npm run dev            # http://localhost:3000
npm run build          # Production build
```

## Project Structure

```
flash-sdk/
├── src/               # SDK source
├── dist/              # Build output
├── demo/              # Standalone HTML demo
├── web/               # Next.js merchant dashboard
│   ├── app/api/keys/  # API key generation & management
│   ├── app/api/proxy/ # Auth proxy to Flash backend
│   └── lib/api-keys.ts # In-memory API key store
├── plugins/           # WooCommerce plugin
└── DELIVERABLE.md     # Submission deliverables
```

## Key Files

| File | Purpose |
|------|---------|
| `src/core/FlashSDK.ts` | Core SDK — auth, transactions, mock mode |
| `src/widgets/FlashCheckout.ts` | CDN widget — modal, auto-discovery |
| `src/cdn.ts` | CDN entry point — exposes `window.FlashCheckout` |
| `src/utils/FlashAPI.ts` | Lightweight fetch client (no axios) for CDN |
| `web/app/dashboard/page.tsx` | Merchant dashboard with onboarding checklist |
| `web/app/integration/page.tsx` | SDK integration page — credentials + code snippets |
| `web/app/api-keys/page.tsx` | API key management UI |
| `web/app/api/keys/route.ts` | API key CRUD endpoints |
| `web/app/api/proxy/route.ts` | Auth proxy (Bearer or X-Api-Key) |
| `web/lib/api-keys.ts` | In-memory API key store |
| `plugins/woocommerce/flash-woocommerce.php` | WordPress plugin |

## Design System (Web App)

- **Primary color**: `#1C28F0` (Flash blue)
- **Font**: Inter (Google Fonts)
- **Cards**: `bg-white border border-gray-100 rounded-xl`
- **Buttons**: `bg-[#1C28F0] text-white rounded-xl hover:bg-[#1520C8]`
- **No emojis in UI text** — use SVG icons instead

## API Notes

- Flash backend has **no API key endpoint**. Auth is via JWT Bearer token from login.
- Token stored in `localStorage` (`flash_token`, `flash_user_id`).
- Proxy at `web/app/api/proxy/[...path]/route.ts` forwards requests to `staging.bitcoinflash.xyz`.
- Mock mode in SDK simulates payments without hitting the API.
- **API Key Management** is built into the Next.js app via `web/app/api/keys/` and `web/lib/api-keys.ts`. The proxy accepts both Bearer tokens and `X-Api-Key` headers.
- **Important**: The Flash staging API requires a Bearer token for authenticated endpoints. The proxy forwards requests with the original Bearer token or X-Api-Key. When using X-Api-Key, the gateway validates the key locally but Flash backend may reject calls that require JWT auth.
- **Public routes** (no Bearer required): `auth/login`, `auth/register`, `auth/verify-otp`, `auth/regenerate-otp`, `auth/reactivate`, `auth/password/*`

## Testing

```bash
npm test             # Placeholder — not implemented
```

## Deployment Notes

- CDN widget: host `dist/flash-checkout.min.js` on a CDN (jsDelivr, unpkg)
- Next.js app: deploy to Vercel or similar (includes API key management + proxy)
- WooCommerce plugin: zip and upload to WordPress plugin directory

---

## How Claude Code Was Used

This entire project was built interactively with **Claude Code** (claude-sonnet-4-6) as the primary development agent. Below is a log of the key tasks Claude performed.

### 1. Full project audit

Claude performed a complete codebase audit of `flash-sdk/` and the companion `flash-lightning-bridge/` repo:
- Identified stub pages vs. implemented pages in the Next.js dashboard
- Detected broken `package.json` scripts and `Dockerfile CMD` in the bridge repo
- Mapped all API endpoints against Flash backend behavior

### 2. PaymentButton widget

The `src/widgets/PaymentButton.ts` widget was created and iterated on by Claude:
- Vanilla JS DOM manipulation (no framework dependency)
- Dynamic CSS injection scoped to `.flash-` prefix
- Visual operator selector (MTN / Moov / Celtiis) with color-coded dots
- Phone number input validation before API call
- Inline success/error state rendering inside the modal

### 3. Resolving the Rollup/TypeScript build

The SDK targets both ESM and UMD. The build configuration required:
- Separate `output.globals` declaration for `axios` in the UMD build
- `@rollup/plugin-typescript` with `isolatedModules: false`
- Two entry points: `src/index.ts` (npm) and `src/cdn.ts` (CDN standalone, no axios)

Claude debugged the `"axios" not in globals` warning and confirmed the CDN build used the lighter `fetch`-based `FlashAPI.ts` rather than axios.

### 4. Connecting to the real Flash API

Claude reverse-engineered the Flash API from:
- The `flash-lightning-bridge` source code
- The Flutter wallet app logic (`'${user.tag}@bitcoinflash.xyz'`)
- Live API responses from `staging.bitcoinflash.xyz`

Key findings:
- Payment payload: `{ amount, receiver_address, type: "BUY_BITCOIN", number }`
- `receiver_address` is a **Lightning Address**, not a phone number
- The API requires **both** `Authorization: Bearer <token>` AND `X-Staging-User-Id: <userId>`
- Response envelopes vary: `data.data.user`, `data.data`, `data.user`, or flat — handled with nullish coalescing chain

### 5. Fixing the 401 proxy bug

The Next.js proxy initially returned 401 on `POST /auth/login` because:
- It required a Bearer token for ALL routes, including login (where no token exists yet)
- Fix: added `PUBLIC_PREFIXES` list and `isPublicRoute()` check

```typescript
const PUBLIC_PREFIXES = [
  "auth/login", "auth/register", "auth/verify-otp",
  "auth/regenerate-otp", "auth/reactivate", "auth/password"
]
```

### 6. Auto-resolving Lightning Address

Instead of hardcoding `tag@bitcoinflash.xyz`, Claude implemented `resolveLightningAddress()`:
- Calls `GET /auth/me`
- Unwraps all known Flash API response envelopes
- Extracts `flash_tag` or `tag`
- Constructs and returns `${tag}@bitcoinflash.xyz`
- Stores it in `this.config.lightningAddress`

### 7. Demo store (Chez Akossiwa)

The `demo/index.html` was refactored from a developer tool into a production-quality merchant demo:
- Removed visible config panel and status banner
- Credentials hardcoded as constants (`FLASH_API_KEY`, `FLASH_USER_ID`)
- Lightning Address resolved silently in the background on page load
- Fixed `_lightningAddr` → `_resolvedAddr` naming bug

### 8. Integration SDK page

Claude built `web/app/integration/page.tsx` from scratch:
- Credentials section with masked JWT token (toggle + copy)
- 3-tab code panel (CDN / npm / WooCommerce) with real credentials injected into copy text
- Live payment test modal calling the real API
- Updated `Sidebar.tsx` with `</>`-icon "Integration SDK" link

### Agent skills used

- **Explore agent**: broad codebase audits, file tree analysis
- **Inline Grep/Glob**: targeted symbol searches across the SDK and dashboard
- **Parallel tool calls**: reading multiple files simultaneously to speed up context building
- **TypeScript type checking**: `npx tsc --noEmit` after every major change
- **Rollup build verification**: `npm run build` to confirm no regressions
