# ⚡ Flash SDK

> Bitcoin Lightning + Mobile Money payments for Francophone West Africa

[![npm version](https://img.shields.io/npm/v/flash-sdk?color=%231C28F0&label=npm)](https://www.npmjs.com/package/flash-sdk)
[![CDN](https://img.shields.io/badge/CDN-18KB-orange?logo=jsdelivr)](https://cdn.bitcoinflash.xyz/flash-sdk.min.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Benin%20%C2%B7%20Togo%20%C2%B7%20C%C3%B4te%20d'Ivoire-blue)](https://bitcoinflash.xyz)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Dashboard-Next.js%2016-black?logo=next.js)](web/)

Flash SDK enables any merchant in West Africa to accept **Mobile Money payments that convert instantly to Bitcoin Lightning**. Customers pay with MTN MoMo, Moov Money, or Celtiis Cash — merchants receive satoshis on their Lightning Address.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [API Reference](#api-reference)
  - [FlashSDK class](#flashsdk-class)
  - [PaymentButton widget](#paymentbutton-widget)
  - [CDN auto-discovery](#cdn-auto-discovery)
- [Examples](#examples)
  - [Plain HTML / CDN](#plain-html--cdn)
  - [npm / ES Module](#npm--es-module)
  - [React](#react)
  - [Vue 3](#vue-3)
- [Merchant Dashboard](#merchant-dashboard)
- [Integration Page](#integration-page)
- [Demo Store — Chez Akossiwa](#demo-store--chez-akossiwa)
- [Mock Mode](#mock-mode)
- [WooCommerce Plugin](#woocommerce-plugin)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [License](#license)
- [Author](#author)

---

## Overview

Flash SDK bridges the gap between **Mobile Money** (the dominant payment method in West Africa) and **Bitcoin Lightning** (instant, low-fee settlements). It is designed for:

- **Merchants** who want to accept payments and receive satoshis.
- **Developers** who want to embed a payment button in any web page with a single script tag.
- **E-commerce platforms** (WooCommerce) that need a plugin connecting local payments to global Bitcoin.

The SDK wraps the [Flash API](https://docs.bitcoinflash.xyz) and handles authentication, transaction creation, and payment status reporting — all in under 18 KB (CDN build).

**Supported countries and operators:**

| Country | Operators |
|---------|-----------|
| 🇧🇯 Benin | MTN MoMo · Moov Money · Celtiis Cash |
| 🇹🇬 Togo | Togocel Flooz · Moov Togo |
| 🇨🇮 Côte d'Ivoire | MTN CI · Orange Money · Moov CI |

---

## Features

| Feature | Description |
|---------|-------------|
| **PaymentButton** | Drop-in button widget with a built-in operator/phone modal |
| **CDN Widget** | 18 KB standalone script — zero dependencies, zero npm |
| **npm Package** | Full TypeScript SDK with ESM, CJS, and UMD builds |
| **Mock Mode** | Simulate payments locally without calling the API |
| **Auto Lightning Address** | Resolves `tag@bitcoinflash.xyz` from `GET /auth/me` automatically |
| **Merchant Dashboard** | Next.js app: stats, transactions, webhooks, API keys, onboarding |
| **Integration Page** | Credential panel + ready-to-copy code snippets |
| **WooCommerce Plugin** | WordPress payment gateway with HMAC webhook verification |
| **Multi-operator** | MTN MoMo, Moov Money, Celtiis — all supported natively |
| **TypeScript** | Full type definitions for IDE autocompletion |

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                          Your Website / App                      │
│                                                                  │
│  ┌─────────────────┐    ┌──────────────────────────────────────┐ │
│  │  <script> CDN   │    │   npm import / React / Vue / Node    │ │
│  │  flash-sdk.js   │    │   import FlashSDK from 'flash-sdk'   │ │
│  └────────┬────────┘    └──────────────┬───────────────────────┘ │
│           │                            │                          │
│           └──────────┬─────────────────┘                         │
│                      │                                           │
│              ┌───────▼────────┐                                  │
│              │   Flash SDK    │  auth · createPayment · getRate  │
│              │  (this repo)   │  PaymentButton · FlashCheckout   │
│              └───────┬────────┘                                  │
└──────────────────────┼───────────────────────────────────────────┘
                       │ HTTPS / Bearer JWT
          ┌────────────▼──────────────┐
          │  Flash API (staging)      │
          │  staging.bitcoinflash.xyz │
          │  POST /transactions/create│
          │  GET  /auth/me            │
          └────────────┬──────────────┘
                       │ Mobile Money request
          ┌────────────▼──────────────┐
          │   Mobile Money Operators  │
          │  MTN MoMo · Moov · Celtiis│
          │  (USSD push to customer)  │
          └────────────┬──────────────┘
                       │ Confirmation
          ┌────────────▼──────────────┐
          │  Lightning Network        │
          │  tag@bitcoinflash.xyz     │
          │  Sats to merchant wallet  │
          └───────────────────────────┘
```

**Merchant Dashboard** (Next.js, `web/`) runs alongside the SDK and provides:
- Auth proxy to Flash API (`/api/proxy/[...path]`)
- API key management (generate, revoke, validate)
- Transaction history, stats, webhooks, onboarding

---

## Installation

### npm

```bash
npm install flash-sdk
# or
yarn add flash-sdk
# or
pnpm add flash-sdk
```

### CDN (no build step)

```html
<!-- Required for the UMD build -->
<script src="https://cdn.jsdelivr.net/npm/axios/dist/axios.min.js"></script>
<!-- Flash SDK — exposes window.FlashSDK and window.FlashCheckout -->
<script src="https://cdn.bitcoinflash.xyz/flash-sdk.min.js"></script>
```

Available CDN builds:

| File | Size | Format | Global |
|------|------|--------|--------|
| `dist/flash-sdk.min.js` | ~27 KB | UMD | `window.FlashSDK` |
| `dist/flash-checkout.min.js` | ~18 KB | UMD standalone | `window.FlashCheckout` |
| `dist/flash-sdk.esm.js` | ~38 KB | ESM | `import` |
| `dist/flash-sdk.cjs.js` | ~38 KB | CJS | `require()` |

---

## Quick Start

### 3 lines with CDN

```html
<script src="https://cdn.bitcoinflash.xyz/flash-sdk.min.js"></script>
<div id="pay"></div>
<script>
  new FlashSDK.PaymentButton({ sdk: new FlashSDK.FlashSDK({ mockMode: true }), container: '#pay', amount: 5000 })
</script>
```

### Full CDN example

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>My Shop</title>
</head>
<body>

  <div id="payment-button"></div>

  <!--
    Flash SDK
    Get your credentials at: dashboard.flash.xyz
  -->
  <script src="https://cdn.jsdelivr.net/npm/axios/dist/axios.min.js"></script>
  <script src="https://cdn.bitcoinflash.xyz/flash-sdk.min.js"></script>
  <script>
    const flash = new FlashSDK.FlashSDK({
      apiKey: 'YOUR_JWT_TOKEN',
      userId: 'YOUR_USER_ID',
      currency: 'XOF',
    })

    new FlashSDK.PaymentButton({
      sdk: flash,
      container: '#payment-button',
      amount: 5000,
      label: 'Pay with Flash ⚡',
      onSuccess: (tx) => {
        console.log('Payment received!', tx)
        alert(`Success! Reference: ${tx.reference}`)
      },
      onError: (err) => console.error('Payment failed:', err),
    })
  </script>

</body>
</html>
```

### npm / TypeScript

```bash
npm install flash-sdk
```

```typescript
import { FlashSDK, PaymentButton } from 'flash-sdk'

const flash = new FlashSDK({
  apiKey: process.env.FLASH_API_KEY,  // JWT token from Flash dashboard
  userId: process.env.FLASH_USER_ID,
  currency: 'XOF',
})

// Resolve the merchant's Lightning Address automatically from the API
const lightningAddress = await flash.resolveLightningAddress()
// → 'yourshop@bitcoinflash.xyz'

// Create a payment
const tx = await flash.createPayment({
  amount: 5000,          // XOF
  phoneNumber: '22997000000',
  operator: 'mtn',       // 'mtn' | 'moov' | 'celtiis'
  onSuccess: (tx) => console.log('Paid:', tx.amount_satoshi, 'sats'),
  onError:   (err) => console.error(err),
})
```

---

## Configuration

```typescript
const flash = new FlashSDK({
  apiKey?:          string   // JWT Bearer token (from Flash login or dashboard)
  userId?:          string   // Flash user ID (required for staging header)
  lightningAddress?: string  // Override Lightning Address (resolved automatically otherwise)
  baseUrl?:         string   // API base URL (default: staging.bitcoinflash.xyz/api/v1)
  currency?:        'XOF' | 'EUR' | 'USD'  // default: 'XOF'
  mockMode?:        boolean  // Simulate payments locally (default: false)
  onSuccess?:       (tx: Transaction) => void
  onError?:         (err: Error) => void
  onPending?:       (tx: Transaction) => void
})
```

### Getting your credentials

1. Register at [bitcoinflash.xyz](https://bitcoinflash.xyz)
2. Verify your phone number via OTP
3. Open the [merchant dashboard](http://localhost:3000) → **Integration SDK**
4. Copy your **JWT Token** and **User ID**
5. Your **Lightning Address** is resolved automatically as `tag@bitcoinflash.xyz`

---

## API Reference

### FlashSDK class

#### `new FlashSDK(config)`

Creates a new SDK instance. If `apiKey` is provided, it is used directly as the Bearer token — no login required.

---

#### `flash.login(email, password): Promise<void>`

Authenticates the merchant and stores the JWT token in `localStorage`.

```typescript
await flash.login('merchant@example.com', 'password')
```

---

#### `flash.register(params): Promise<{ userId: string; tag: string }>`

Creates a new Flash merchant account.

```typescript
const { userId, tag } = await flash.register({
  name: 'Ma Boutique',
  email: 'boutique@example.com',
  password: 'securepassword',
  whatsapp: '+22997000000',
  country: 'BJ',  // ISO 3166-1 alpha-2
})
```

---

#### `flash.verifyOtp(userId, code): Promise<void>`

Verifies the OTP sent by SMS after registration.

```typescript
await flash.verifyOtp(userId, '123456')
```

---

#### `flash.resolveLightningAddress(): Promise<string>`

Calls `GET /auth/me`, extracts the merchant's `flash_tag`, and returns the full Lightning Address. Also stores it in the SDK config automatically.

```typescript
const address = await flash.resolveLightningAddress()
// → 'myshop@bitcoinflash.xyz'
```

This mirrors the Flutter wallet logic:
```dart
final lightningAddress = '${user.tag}@bitcoinflash.xyz';
```

---

#### `flash.createPayment(options): Promise<Transaction>`

High-level method for merchants. Triggers a Mobile Money payment that converts to sats and sends them to the merchant's Lightning Address.

```typescript
const tx = await flash.createPayment({
  amount: 5000,           // Amount in XOF
  phoneNumber: '22997000000',
  operator: 'mtn',        // 'mtn' | 'moov' | 'celtiis'
  lightningAddress: 'shop@bitcoinflash.xyz',  // optional override
  description: 'Order #42',
  onSuccess: (tx) => console.log('Paid:', tx),
  onError:   (err) => console.error('Failed:', err),
})
```

Returns a `Transaction` object.

---

#### `flash.buyBitcoin(options): Promise<Transaction>`

Low-level method — sends `POST /transactions/create` with `type: "BUY_BITCOIN"`.

```typescript
const tx = await flash.buyBitcoin({
  amount: 5000,
  phoneNumber: '22997000000',
  operator: 'mtn',
  lightningAddress: 'shop@bitcoinflash.xyz',
})
```

---

#### `flash.sellBitcoin(options): Promise<Transaction>`

Same as `buyBitcoin` but with `type: "SELL_BITCOIN"`. Used when a merchant wants to convert sats back to Mobile Money.

---

#### `flash.getTransactions(): Promise<Transaction[]>`

Fetches the merchant's transaction history.

```typescript
const transactions = await flash.getTransactions()
transactions.forEach(tx => console.log(tx.status, tx.amount_xof, 'XOF'))
```

---

#### `flash.getTransaction(id): Promise<Transaction>`

Fetches a single transaction by ID.

```typescript
const tx = await flash.getTransaction('tx_abc123')
```

---

#### `flash.getRate(): Promise<number>`

Returns the current XOF/sat exchange rate.

```typescript
const rate = await flash.getRate()
// → 3.84 (1 sat = 3.84 XOF)
```

---

#### `flash.xofToSats(amountXof): Promise<number>`

Converts an XOF amount to satoshis using the live rate.

```typescript
const sats = await flash.xofToSats(5000)
// → 1302 sats
```

---

#### `flash.satsToXof(amountSats): Promise<number>`

Converts satoshis to XOF.

```typescript
const xof = await flash.satsToXof(1302)
// → 5000 XOF
```

---

#### `flash.isAuthenticated(): boolean`

Returns `true` if a JWT token is present.

---

#### `flash.setToken(token)` / `flash.setUserId(id)`

Manually sets the authentication token or user ID.

---

#### `flash.logout()`

Clears the token and user ID from memory and `localStorage`.

---

### Transaction type

```typescript
interface Transaction {
  id:              string
  reference:       string
  type:            'BUY_BITCOIN' | 'SELL_BITCOIN'
  amount_xof:      string           // "5000"
  amount_satoshi:  string           // "1302"
  exchange_rate:   number           // 3.84
  status:          'PENDING' | 'COMPLETED' | 'FAILED'
  receiver_address: string          // Lightning Address
  created_at:      string           // ISO 8601
}
```

---

### PaymentButton widget

Renders a payment button inside any DOM element. Opens a modal with operator selector and phone input.

```typescript
import { FlashSDK, PaymentButton } from 'flash-sdk'

const sdk = new FlashSDK({ apiKey: 'JWT', userId: 'USER_ID' })

new PaymentButton({
  sdk,
  container:       '#payment-button',   // CSS selector or HTMLElement
  amount:          5000,                // XOF
  phoneNumber?:    '22997000000',       // pre-filled (client can edit)
  operator?:       'mtn',              // pre-selected
  lightningAddress?: 'shop@bitcoinflash.xyz',
  label?:          'Pay with Flash ⚡',
  description?:    'Order #42',
  theme?: {
    primaryColor?: '#F97316',           // CSS color
    borderRadius?: '12px',
    fontSize?:     '14px',
  },
  onSuccess?: (tx: Transaction) => void,
  onError?:   (error: Error) => void,
  onPending?: () => void,
})
```

The widget injects its own CSS (scoped with `.flash-` prefix) and handles the full payment flow, including the success/error state within the modal.

---

### CDN auto-discovery

The standalone CDN widget (`flash-checkout.min.js`) automatically discovers buttons by reading `data-flash-checkout` attributes:

```html
<script src="https://cdn.bitcoinflash.xyz/flash-checkout.min.js"></script>
<script>
  FlashCheckout.init({
    merchantId: 'demo_shop',
    apiKey: 'YOUR_JWT_TOKEN',
    userId: 'YOUR_USER_ID',
    currency: 'XOF',
    onSuccess: (tx) => console.log('Paid:', tx),
  })
</script>

<!-- This button is discovered automatically -->
<button
  data-flash-checkout="5000"
  data-flash-name="Huile de palme"
  data-flash-description="1 litre, artisanal"
  data-flash-operator="mtn"
  data-flash-phone="22997000000"
>
  Pay with Flash ⚡
</button>
```

---

## Examples

### Plain HTML / CDN

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Flash Payment Demo</title>
</head>
<body>
  <h1>My Shop</h1>
  <p>Huile de palme rouge — 1 500 XOF</p>

  <div id="btn"></div>

  <script src="https://cdn.jsdelivr.net/npm/axios/dist/axios.min.js"></script>
  <script src="https://cdn.bitcoinflash.xyz/flash-sdk.min.js"></script>
  <script>
    /*
      Flash SDK Configuration
      Get your credentials at: dashboard.flash.xyz
    */
    const flash = new FlashSDK.FlashSDK({
      apiKey: 'YOUR_JWT_TOKEN',
      userId: 'YOUR_USER_ID',
    })

    new FlashSDK.PaymentButton({
      sdk: flash,
      container: '#btn',
      amount: 1500,
      label: 'Buy — 1 500 XOF ⚡',
      description: 'Huile de palme rouge, 1 litre',
      onSuccess: (tx) => alert(`Payment confirmed! Ref: ${tx.reference}`),
      onError:   (err) => alert(`Error: ${err.message}`),
    })
  </script>
</body>
</html>
```

---

### npm / ES Module

```typescript
import { FlashSDK, PaymentButton } from 'flash-sdk'

async function initPayment(containerId: string) {
  const flash = new FlashSDK({
    apiKey: process.env.FLASH_API_KEY!,
    userId: process.env.FLASH_USER_ID!,
    currency: 'XOF',
  })

  // Auto-resolve merchant Lightning Address
  const lightningAddress = await flash.resolveLightningAddress()
  console.log('Receiving on:', lightningAddress)

  new PaymentButton({
    sdk: flash,
    container: containerId,
    amount: 5000,
    lightningAddress,
    onSuccess: (tx) => {
      console.log('Received', tx.amount_satoshi, 'sats')
      // Update your order status here
    },
    onError: (err) => console.error(err),
  })
}

initPayment('#payment-area')
```

---

### React

```tsx
import { useEffect, useRef } from 'react'
import { FlashSDK, PaymentButton, type Transaction } from 'flash-sdk'

interface FlashPayButtonProps {
  amount: number
  description?: string
  onSuccess: (tx: Transaction) => void
}

export function FlashPayButton({ amount, description, onSuccess }: FlashPayButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef    = useRef<PaymentButton | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const sdk = new FlashSDK({
      apiKey:  process.env.NEXT_PUBLIC_FLASH_API_KEY,
      userId:  process.env.NEXT_PUBLIC_FLASH_USER_ID,
    })

    buttonRef.current = new PaymentButton({
      sdk,
      container: containerRef.current,
      amount,
      description,
      theme: { primaryColor: '#1C28F0' },
      onSuccess,
      onError: (err) => console.error('Flash payment error:', err),
    })

    return () => {
      buttonRef.current?.destroy()
    }
  }, [amount, description, onSuccess])

  return <div ref={containerRef} />
}
```

Usage in a Next.js page:

```tsx
import dynamic from 'next/dynamic'

const FlashPayButton = dynamic(
  () => import('@/components/FlashPayButton').then(m => m.FlashPayButton),
  { ssr: false }  // PaymentButton requires window
)

export default function ProductPage() {
  return (
    <div>
      <h1>Huile de palme — 1 500 XOF</h1>
      <FlashPayButton
        amount={1500}
        description="Huile de palme rouge, 1 litre"
        onSuccess={(tx) => console.log('Order paid!', tx)}
      />
    </div>
  )
}
```

---

### Vue 3

```vue
<template>
  <div ref="container" />
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { FlashSDK, PaymentButton, type Transaction } from 'flash-sdk'

const props = defineProps<{
  amount: number
  description?: string
}>()

const emit = defineEmits<{ (e: 'success', tx: Transaction): void }>()

const container = ref<HTMLDivElement | null>(null)
let button: PaymentButton | null = null

onMounted(() => {
  if (!container.value) return

  const sdk = new FlashSDK({
    apiKey: import.meta.env.VITE_FLASH_API_KEY,
    userId: import.meta.env.VITE_FLASH_USER_ID,
  })

  button = new PaymentButton({
    sdk,
    container: container.value,
    amount: props.amount,
    description: props.description,
    onSuccess: (tx) => emit('success', tx),
  })
})

onUnmounted(() => button?.destroy())
</script>
```

---

## Merchant Dashboard

The dashboard (`web/`) is a full Next.js application for managing your Flash merchant account.

### Running locally

```bash
cd web
npm install
npm run dev
# → http://localhost:3000
```

### Pages

| Page | Route | Description |
|------|-------|-------------|
| Login | `/login` | JWT authentication |
| Register | `/register` | Create Flash account |
| OTP Verify | `/verify-otp` | Phone number verification |
| Dashboard | `/dashboard` | Stats, onboarding checklist, quick actions |
| Transactions | `/transactions` | Filterable transaction history with export |
| Payments | `/paiements` | Create new payments manually |
| Integration SDK | `/integration` | Copy credentials + code snippets |
| Webhooks | `/webhooks` | Register and test webhook endpoints |
| API Keys | `/api-keys` | Generate and manage API keys |
| Settings | `/parametres` | Profile, default operator, preferences |
| Profile | `/profil` | Account details and KYC status |

### Onboarding checklist

New merchants see a 3-step interactive checklist:
1. **Complete profile** — fill name, WhatsApp, country
2. **Create test payment** — verify the payment flow works
3. **Set up webhooks** — receive real-time payment notifications

---

## Integration Page

The **Integration SDK** page (`/integration`) provides:

- **Your credentials** — JWT token (hidden by default, toggle to reveal), User ID, Lightning Address
- **Code snippets** — 3 tabs (CDN, npm, WooCommerce), with real credentials injected and a one-click Copy button
- **Live test** — a payment form that calls the real Flash API and shows the result in real time

Access it at `http://localhost:3000/integration` after logging in.

---

## Demo Store — Chez Akossiwa

The `demo/index.html` file is a complete, realistic Beninese grocery store built to showcase the SDK.

```bash
# Serve it on a local server (do NOT open as file://)
npx serve . -p 8080
open http://localhost:8080/demo/index.html
```

The demo features:
- 6 authentic local products with pricing in XOF
- Flash PaymentButton on each product card
- Shopping cart with multi-product checkout
- Mobile-first responsive design
- Animated hero, floating marquee, scroll reveal

**Configuring the demo:**

Open `demo/index.html` and edit the two constants at the top of the `<script>` block:

```javascript
/*
  Flash SDK Configuration
  Get your credentials at: dashboard.flash.xyz
*/
const FLASH_API_KEY = 'YOUR_JWT_TOKEN'
const FLASH_USER_ID = 'YOUR_USER_ID'
```

The Lightning Address is resolved automatically from `GET /auth/me` — no manual entry needed.

---

## Mock Mode

Set `mockMode: true` to simulate payments locally without calling the Flash API. Useful for development and demos.

```typescript
const flash = new FlashSDK({ mockMode: true })
```

Mock mode:
- Returns a synthetic `Transaction` after a 1–2 second delay
- Sets `status: 'COMPLETED'` always
- Calculates `amount_satoshi` using a fixed rate of 0.384 XOF/sat
- Does NOT call any network endpoint

---

## WooCommerce Plugin

The `plugins/woocommerce/` directory contains a full WordPress payment gateway.

### Installation

1. Zip the `plugins/woocommerce/flash-woocommerce.php` file (or the whole folder)
2. Upload to **Plugins → Add New → Upload Plugin** in WordPress admin
3. Activate the plugin
4. Go to **WooCommerce → Settings → Payments → Flash**
5. Enter your **JWT Token** and **User ID** from the dashboard

### Features

- Automatic order status update on payment confirmation
- HMAC-SHA256 webhook signature verification
- Supports all three operators (MTN, Moov, Celtiis)
- Displays payment reference in WooCommerce order notes

---

## Contributing

Contributions are welcome! Flash SDK is built to serve West African merchants and the broader Bitcoin Lightning ecosystem.

### Development setup

```bash
# Clone the repo
git clone https://github.com/PlanBNetwork/flash-sdk.git
cd flash-sdk

# Install SDK dependencies
npm install

# Build the SDK
npm run build

# Start the dashboard
cd web
npm install
npm run dev
```

### Project structure

```
flash-sdk/
├── src/
│   ├── core/
│   │   └── FlashSDK.ts          # Core SDK — auth, payments, helpers
│   ├── widgets/
│   │   ├── PaymentButton.ts     # Drop-in button widget
│   │   └── FlashCheckout.ts     # CDN auto-discovery widget
│   ├── utils/
│   │   └── FlashAPI.ts          # Lightweight fetch client (CDN build)
│   ├── cdn.ts                   # CDN entry point
│   └── index.ts                 # npm entry point
├── dist/                        # Built outputs (git-ignored)
├── demo/
│   └── index.html               # Chez Akossiwa demo store
├── web/                         # Next.js merchant dashboard
│   ├── app/                     # App Router pages
│   ├── components/              # Sidebar, AuthGuard, etc.
│   └── lib/                     # API client, helpers
├── plugins/
│   └── woocommerce/             # WordPress plugin
├── rollup.config.mjs            # Rollup build configuration
└── tsconfig.json
```

### Guidelines

- Write TypeScript — no `any` unless absolutely necessary
- Keep the CDN build under 20 KB (no heavy dependencies)
- Test payment flows manually before submitting a PR
- Follow the existing design system in the dashboard (`#1C28F0`, Tailwind, no emojis in UI text)

### Pull request process

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Make your changes and build: `npm run build`
4. Open a PR against `main` with a clear description

---

## Roadmap

- [ ] **Production API** — switch from staging to `api.bitcoinflash.xyz`
- [ ] **httpOnly cookies** — replace localStorage JWT with server-side session
- [ ] **PostgreSQL** — persistent API key storage (replace in-memory store)
- [ ] **Real-time webhooks** — WebSocket-based payment status push
- [ ] **Multi-currency** — EUR and USD payment requests
- [ ] **React Native SDK** — Mobile wrapper for Flutter/React Native apps
- [ ] **Unit tests** — Jest test suite for core SDK methods
- [ ] **Multi-language** — English, French, Yoruba dashboard
- [ ] **Fiat off-ramp** — SELL_BITCOIN automated to Mobile Money payout
- [ ] **Squarespace / Shopify plugins** — Expand beyond WooCommerce

---

## License

MIT License — see [LICENSE](LICENSE) for details.

```
Copyright (c) 2025 Béni EDAYE

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
```

---

## Author

**Béni EDAYE** — Developer & Bitcoin advocate, Cotonou, Bénin 🇧🇯

- GitHub: [@Bened45](https://github.com/Bened45)
- Email: benedoffice@gmail.com
- Flash tag: `bened45@bitcoinflash.xyz`

Built with [Claude Code](https://claude.ai/code) · Powered by [Flash](https://bitcoinflash.xyz) · Made in West Africa ⚡
