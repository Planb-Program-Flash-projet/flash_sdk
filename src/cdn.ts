/**
 * Point d'entrée CDN — expose FlashCheckout globalement
 *
 * Usage marchand :
 *   <script src="flash-checkout.min.js"></script>
 *   <script>
 *     FlashCheckout.init({ merchantId: '...', mockMode: true })
 *   </script>
 *
 * Ou via des attributs data-* sur le script :
 *   <script src="flash-checkout.min.js"
 *     data-merchant-id="marchand_123"
 *     data-mock-mode="true">
 *   </script>
 */

import { FlashCheckout, FlashCheckoutConfig } from './widgets/FlashCheckout'

// ── Global API ──────────────────────────────────────────────────────────

declare global {
  interface Window {
    FlashCheckout: {
      init: (config: FlashCheckoutConfig) => FlashCheckout
      getInstance: () => FlashCheckout | null
    }
  }
}

window.FlashCheckout = {
  init: (config: FlashCheckoutConfig) => FlashCheckout.init(config),
  getInstance: () => FlashCheckout.getInstance(),
}

// Auto-initialisation via data-* attributes du script
function autoInit(): void {
  const scripts = document.querySelectorAll('script[src*="flash-checkout"]')
  scripts.forEach(script => {
    const merchantId = script.getAttribute('data-merchant-id')
    if (!merchantId) return

    const config: FlashCheckoutConfig = {
      merchantId,
      apiKey: script.getAttribute('data-api-key') || undefined,
      currency: (script.getAttribute('data-currency') as any) || 'XOF',
      mockMode: script.getAttribute('data-mock-mode') === 'true',
      baseUrl: script.getAttribute('data-base-url') || undefined,
    }

    FlashCheckout.init(config)
  })
}

// Auto-init au chargement
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', autoInit)
} else {
  autoInit()
}

export { FlashCheckout }
export type { FlashCheckoutConfig, CheckoutSuccessData } from './widgets/FlashCheckout'
