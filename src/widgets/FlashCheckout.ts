import { createPayment, mockPayment, MockTransaction, setToken, setUserId } from '../utils/FlashAPI'

/**
 * FlashCheckout — Widget autonome pour l'intégration CDN
 *
 * Usage marchand (30 secondes) :
 *   <script src="https://cdn.bitcoinflash.xyz/v1/flash-checkout.min.js"></script>
 *   <script>
 *     FlashCheckout.init({
 *       merchantId: 'marchand_123',
 *       currency: 'XOF'
 *     })
 *   </script>
 *   <button data-flash-checkout="1500" data-flash-name="Produit">Payer ⚡</button>
 *
 * Aucune connaissance JS requise.
 */

// ── Types ────────────────────────────────────────────────────────────────

export interface FlashCheckoutConfig {
  merchantId: string
  /** JWT Bearer token du marchand */
  apiKey?: string
  /** User ID du marchand (X-Staging-User-Id pour le staging) */
  userId?: string
  /** Lightning Address du marchand — ex: monshop@bitcoinflash.xyz */
  lightningAddress?: string
  currency?: 'XOF' | 'EUR' | 'USD'
  baseUrl?: string
  /** Mode démo — simule des paiements réussis */
  mockMode?: boolean
  /** URL du webhook du marchand (reçoit les notifications de paiement) */
  webhookUrl?: string
  /** Callback appelé après un paiement réussi */
  onSuccess?: (data: CheckoutSuccessData) => void
  /** Callback appelé en cas d'erreur */
  onError?: (error: Error) => void
  /** Callback appelé quand le paiement est en attente */
  onPending?: () => void
}

export interface CheckoutSuccessData {
  merchantId: string
  amount: number
  currency: string
  productName: string
  reference: string
  transactionId: string
  status: string
  createdAt: string
}

interface ProductData {
  amount: number
  name: string
  description?: string
  currency: string
  operator?: 'mtn' | 'moov' | 'celtiis'
  phone?: string
}

// ── FlashCheckout Class ──────────────────────────────────────────────────

export class FlashCheckout {
  private static instance: FlashCheckout | null = null
  private config: Required<FlashCheckoutConfig>
  private initialized = false

  private constructor(config: FlashCheckoutConfig) {
    this.config = {
      merchantId: config.merchantId,
      apiKey: config.apiKey || '',
      userId: config.userId || '',
      lightningAddress: config.lightningAddress || '',
      currency: config.currency || 'XOF',
      baseUrl: config.baseUrl || 'https://staging.bitcoinflash.xyz/api/v1',
      mockMode: config.mockMode || false,
      webhookUrl: config.webhookUrl || '',
      onSuccess: config.onSuccess || (() => {}),
      onError: config.onError || (() => {}),
      onPending: config.onPending || (() => {}),
    }

    // Configurer FlashAPI avec les credentials du marchand
    if (config.apiKey) setToken(config.apiKey)
    if (config.userId) setUserId(config.userId)
  }

  /**
   * Initialiser FlashCheckout — appelé une seule fois
   */
  static init(config: FlashCheckoutConfig): FlashCheckout {
    if (FlashCheckout.instance) {
      console.warn('[FlashCheckout] Déjà initialisé. Utilisez FlashCheckout.getInstance()')
      return FlashCheckout.instance
    }
    FlashCheckout.instance = new FlashCheckout(config)
    FlashCheckout.instance.boot()
    return FlashCheckout.instance
  }

  /**
   * Récupérer l'instance existante
   */
  static getInstance(): FlashCheckout | null {
    return FlashCheckout.instance
  }

  /**
   * Démarrage interne
   */
  private boot(): void {
    if (this.initialized) return
    this.initialized = true

    this.injectStyles()
    this.scanButtons()
    this.observeDOM()

    console.log(
      `%c[FlashCheckout] ✅ Initialisé — marchand: ${this.config.merchantId}`,
      'color:#F97316;font-weight:bold'
    )
  }

  // ── Auto-discovery des boutons ─────────────────────────────────────

  /**
   * Scanner le DOM pour les boutons avec data-flash-checkout
   */
  private scanButtons(): void {
    const buttons = document.querySelectorAll('[data-flash-checkout]')
    buttons.forEach(btn => this.attachButton(btn as HTMLElement))
  }

  /**
   * Observer le DOM pour les boutons ajoutés dynamiquement
   */
  private observeDOM(): void {
    const observer = new MutationObserver(mutations => {
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return
          const el = node as Element

          // Bouton ajouté directement
          if (el.hasAttribute?.('data-flash-checkout')) {
            this.attachButton(el as HTMLElement)
          }
          // Boutons dans des enfants
          el.querySelectorAll?.('[data-flash-checkout]').forEach(btn => {
            this.attachButton(btn as HTMLElement)
          })
        })
      })
    })
    observer.observe(document.body, { childList: true, subtree: true })
  }

  /**
   * Attacher un handler de paiement à un bouton
   */
  private attachButton(btn: HTMLElement): void {
    // Éviter les doubles
    if (btn.dataset.flashBound) return
    btn.dataset.flashBound = 'true'

    // Style par défaut si pas de classe
    if (!btn.classList.contains('flash-btn')) {
      btn.classList.add('flash-btn')
    }

    btn.addEventListener('click', (e) => {
      e.preventDefault()
      this.handleCheckout(btn)
    })
  }

  /**
   * Extraire les données du bouton
   */
  private parseButtonData(btn: HTMLElement): ProductData {
    const amount = parseFloat(btn.dataset.flashCheckout || '0')
    const name = btn.dataset.flashName || 'Paiement'
    const description = btn.dataset.flashDescription || ''
    const currency = btn.dataset.flashCurrency || this.config.currency
    const operator = (btn.dataset.flashOperator as ProductData['operator']) || 'mtn'
    const phone = btn.dataset.flashPhone || ''

    return { amount, name, description, currency, operator, phone }
  }

  // ── Checkout Modal ─────────────────────────────────────────────────

  /**
   * Gérer le checkout — ouvre le modal de paiement
   */
  private handleCheckout(btn: HTMLElement): void {
    const product = this.parseButtonData(btn)
    this.openPaymentModal(product)
  }

  /**
   * Ouvrir le modal de paiement
   */
  private openPaymentModal(product: ProductData): void {
    // Fermer modal existant
    const existing = document.querySelector('.flash-checkout-overlay')
    if (existing) existing.remove()

    const overlay = document.createElement('div')
    overlay.className = 'flash-checkout-overlay'
    overlay.innerHTML = `
      <div class="flash-checkout-modal">
        <div class="flash-checkout-handle"></div>
        <button class="flash-checkout-close" aria-label="Fermer">✕</button>

        <div class="flash-checkout-product">
          <div class="flash-checkout-product-info">
            <h3 class="flash-checkout-product-name">${this.escapeHtml(product.name)}</h3>
            <p class="flash-checkout-product-amount">
              ${product.amount.toLocaleString('fr-FR')} ${product.currency}
            </p>
          </div>
        </div>

        <h2 class="flash-checkout-title">Payer avec Flash ⚡</h2>
        <p class="flash-checkout-subtitle">Entrez votre numéro Mobile Money</p>

        <div class="flash-checkout-operators">
          <label class="flash-checkout-label">Opérateur</label>
          <div class="flash-checkout-ops">
            <div class="flash-checkout-op sel" data-op="mtn">
              <span class="flash-checkout-op-ico">🟡</span>
              <span class="flash-checkout-op-lbl">MTN MoMo</span>
            </div>
            <div class="flash-checkout-op" data-op="moov">
              <span class="flash-checkout-op-ico">🔵</span>
              <span class="flash-checkout-op-lbl">Moov</span>
            </div>
            <div class="flash-checkout-op" data-op="celtiis">
              <span class="flash-checkout-op-ico">🟢</span>
              <span class="flash-checkout-op-lbl">Celtiis</span>
            </div>
          </div>
        </div>

        <div class="flash-checkout-field">
          <label for="flash-phone">Numéro de téléphone</label>
          <input
            type="tel"
            id="flash-phone"
            placeholder="229 XX XX XX XX"
            value="${this.escapeHtml(product.phone || '22997000000')}"
            maxlength="15"
          />
        </div>

        <div class="flash-checkout-pay-area"></div>

        <p class="flash-checkout-footer">
          Sécurisé par <a href="https://bitcoinflash.xyz" target="_blank" rel="noopener">Flash ⚡</a>
        </p>
      </div>
    `

    document.body.appendChild(overlay)

    // Fermer
    overlay.querySelector('.flash-checkout-close')!.addEventListener('click', () => overlay.remove())
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.remove()
    })
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') overlay.remove()
    }, { once: true })

    // Sélection opérateur
    let selectedOp: string = product.operator || 'mtn'
    overlay.querySelectorAll('.flash-checkout-op').forEach(op => {
      op.addEventListener('click', () => {
        overlay.querySelectorAll('.flash-checkout-op').forEach(o => o.classList.remove('sel'))
        op.classList.add('sel')
        selectedOp = (op as HTMLElement).dataset.op!
        this.mountPayButton(overlay, product, selectedOp)
      })
    })

    // Monter le bouton de paiement
    this.mountPayButton(overlay, product, selectedOp)
  }

  /**
   * Monter le bouton de paiement dans le modal
   */
  private mountPayButton(
    overlay: HTMLElement,
    product: ProductData,
    operator: string
  ): void {
    const area = overlay.querySelector('.flash-checkout-pay-area') as HTMLElement
    if (!area) return
    area.innerHTML = ''

    const phoneInput = overlay.querySelector('#flash-phone') as HTMLInputElement
    const phone = phoneInput?.value?.trim() || '22997000000'

    // Bouton de paiement autonome
    const btn = document.createElement('button')
    btn.className = 'flash-checkout-pay-btn'
    btn.textContent = `Payer ${product.amount.toLocaleString('fr-FR')} ${product.currency}`
    btn.style.cssText = `
      width:100%; padding:15px; border:none; border-radius:14px;
      background:linear-gradient(135deg,#F97316,#EA6C0A); color:#fff;
      font-size:15px; font-weight:800; cursor:pointer;
      box-shadow:0 6px 20px rgba(249,115,22,.4);
      transition:all .2s;
    `
    btn.onmouseover = () => { btn.style.transform = 'translateY(-2px)'; btn.style.boxShadow = '0 8px 28px rgba(249,115,22,.5)' }
    btn.onmouseout = () => { btn.style.transform = ''; btn.style.boxShadow = '0 6px 20px rgba(249,115,22,.4)' }

    btn.addEventListener('click', async () => {
      btn.disabled = true
      btn.textContent = 'Traitement en cours...'
      btn.style.opacity = '0.7'

      this.config.onPending?.()

      try {
        let tx: MockTransaction
        if (this.config.mockMode) {
          tx = await mockPayment({
            amount: product.amount,
            phoneNumber: phone,
            operator,
            receiverAddress: this.config.lightningAddress,
            description: product.description,
          })
        } else {
          tx = await createPayment({
            amount: product.amount,
            phoneNumber: phone,
            operator,
            receiverAddress: this.config.lightningAddress || '',
            description: product.description,
          })
        }

        // Succès
        overlay.remove()
        const successData: CheckoutSuccessData = {
          merchantId: this.config.merchantId,
          amount: product.amount,
          currency: product.currency,
          productName: product.name,
          reference: tx.reference || '',
          transactionId: tx.id || '',
          status: tx.status || 'COMPLETED',
          createdAt: tx.created_at || new Date().toISOString(),
        }
        this.config.onSuccess(successData)
        showToast(`Paiement réussi ! ${product.amount.toLocaleString('fr-FR')} ${product.currency}`, 'success')
      } catch (err) {
        btn.disabled = false
        btn.textContent = `Payer ${product.amount.toLocaleString('fr-FR')} ${product.currency}`
        btn.style.opacity = '1'
        const msg = (err as Error).message || 'Erreur de paiement'
        showToast(`Erreur : ${msg}`, 'error')
        this.config.onError(err as Error)
      }
    })

    area.appendChild(btn)
  }

  /**
   * Simulation de paiement (fallback sans SDK)
   */
  private async simulatePayment(product: ProductData): Promise<void> {
    showToast('Traitement en cours...', 'info')
    await new Promise(r => setTimeout(r, 1500))

    const successData: CheckoutSuccessData = {
      merchantId: this.config.merchantId,
      amount: product.amount,
      currency: product.currency,
      productName: product.name,
      reference: `FL-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      transactionId: `mock_${Date.now()}`,
      status: 'COMPLETED',
      createdAt: new Date().toISOString(),
    }
    this.config.onSuccess(successData)
    showToast(`Paiement réussi ! ${product.amount.toLocaleString('fr-FR')} ${product.currency}`, 'success')
  }

  // ── Styles ─────────────────────────────────────────────────────────

  /**
   * Injecter les CSS du widget
   */
  private injectStyles(): void {
    if (document.getElementById('flash-checkout-styles')) return

    const style = document.createElement('style')
    style.id = 'flash-checkout-styles'
    style.textContent = `
      /* ── Overlay ─────────────────────────────────── */
      .flash-checkout-overlay {
        position: fixed; inset: 0; z-index: 9999;
        background: rgba(17,24,39,.6); backdrop-filter: blur(6px);
        display: flex; align-items: flex-end; justify-content: center;
        padding: 0; opacity: 0;
        animation: flashFadeIn .25s ease forwards;
      }
      @media(min-width:560px) { .flash-checkout-overlay { align-items: center; padding: 20px; } }

      @keyframes flashFadeIn { from{opacity:0} to{opacity:1} }
      @keyframes flashSlideUp { from{opacity:0;transform:translateY(100%)} to{opacity:1;transform:translateY(0)} }

      /* ── Modal ───────────────────────────────────── */
      .flash-checkout-modal {
        background: #fff; width: 100%; max-width: 460px;
        border-radius: 28px 28px 0 0; padding: 32px 28px 36px;
        animation: flashSlideUp .35s cubic-bezier(.34,1.56,.64,1);
        position: relative; max-height: 95svh; overflow-y: auto;
        font-family: system-ui, -apple-system, sans-serif;
      }
      @media(min-width:560px) {
        .flash-checkout-modal { border-radius: 28px; animation: flashScaleIn .3s ease; }
      }
      @keyframes flashScaleIn {
        from{opacity:0;transform:scale(.92) translateY(40px)} to{opacity:1;transform:scale(1) translateY(0)}
      }

      .flash-checkout-handle {
        width: 40px; height: 4px; background: #F3F4F6; border-radius: 2px;
        margin: 0 auto 24px;
      }
      @media(min-width:560px) { .flash-checkout-handle { display: none; } }

      .flash-checkout-close {
        position: absolute; top: 20px; right: 20px;
        width: 32px; height: 32px; border-radius: 50%; border: none;
        background: #F3F4F6; color: #9CA3AF; font-size: 14px;
        cursor: pointer; display: flex; align-items: center; justify-content: center;
        transition: all .15s;
      }
      .flash-checkout-close:hover { background: #E5E7EB; color: #111827; }

      /* ── Product info ────────────────────────────── */
      .flash-checkout-product {
        background: #FFF3E8; border-radius: 16px; padding: 16px 18px;
        margin-bottom: 24px;
      }
      .flash-checkout-product-name {
        font-size: 16px; font-weight: 800; color: #111827; margin: 0 0 2px;
      }
      .flash-checkout-product-amount {
        font-size: 14px; font-weight: 700; color: #F97316; margin: 0;
      }

      .flash-checkout-title {
        font-size: 20px; font-weight: 900; color: #111827; margin: 0 0 4px;
        letter-spacing: -.3px;
      }
      .flash-checkout-subtitle {
        font-size: 13px; color: #9CA3AF; margin: 0 0 22px;
      }

      /* ── Operators ───────────────────────────────── */
      .flash-checkout-label {
        display: block; font-size: 11px; font-weight: 700; color: #374151;
        text-transform: uppercase; letter-spacing: .5px; margin-bottom: 6px;
      }
      .flash-checkout-ops {
        display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
        margin-bottom: 18px;
      }
      .flash-checkout-op {
        border: 1.5px solid #E5E7EB; border-radius: 12px; background: #FFFBF5;
        padding: 10px 8px; text-align: center; cursor: pointer;
        transition: all .15s;
      }
      .flash-checkout-op:hover { border-color: #F97316; background: #FFF3E8; }
      .flash-checkout-op.sel {
        border-color: #F97316; background: #FFF3E8;
        box-shadow: 0 0 0 3px rgba(249,115,22,.12);
      }
      .flash-checkout-op-ico { font-size: 20px; display: block; margin-bottom: 3px; }
      .flash-checkout-op-lbl {
        font-size: 10px; font-weight: 800; color: #9CA3AF;
        letter-spacing: .3px; text-transform: uppercase;
      }
      .flash-checkout-op.sel .flash-checkout-op-lbl { color: #F97316; }

      /* ── Field ───────────────────────────────────── */
      .flash-checkout-field { margin-bottom: 14px; }
      .flash-checkout-field label {
        display: block; font-size: 11px; font-weight: 700; color: #374151;
        text-transform: uppercase; letter-spacing: .5px; margin-bottom: 6px;
      }
      .flash-checkout-field input {
        width: 100%; padding: 13px 14px; border: 1.5px solid #E5E7EB;
        border-radius: 12px; font-size: 14px; font-family: inherit;
        background: #FFFBF5; color: #111827; outline: none;
        transition: all .15s;
      }
      .flash-checkout-field input:focus {
        border-color: #F97316; background: #fff;
        box-shadow: 0 0 0 3px rgba(249,115,22,.12);
      }

      /* ── Pay area ────────────────────────────────── */
      .flash-checkout-pay-area { margin-top: 6px; }
      .flash-checkout-fallback-btn {
        width: 100%; padding: 15px; border: none; border-radius: 14px;
        background: linear-gradient(135deg, #F97316, #EA6C0A); color: #fff;
        font-size: 15px; font-weight: 800; cursor: pointer;
        box-shadow: 0 6px 20px rgba(249,115,22,.4);
        transition: all .2s;
      }
      .flash-checkout-fallback-btn:hover {
        transform: translateY(-2px); box-shadow: 0 8px 28px rgba(249,115,22,.5);
      }

      /* ── Footer ──────────────────────────────────── */
      .flash-checkout-footer {
        font-size: 11px; color: #9CA3AF; text-align: center; margin-top: 14px;
      }
      .flash-checkout-footer a { color: #F97316; text-decoration: none; }

      /* ── Button styling ──────────────────────────── */
      .flash-btn {
        display: inline-flex; align-items: center; justify-content: center;
        gap: 6px; padding: 12px 20px;
        background: linear-gradient(135deg, #F97316, #EA6C0A); color: #fff;
        border: none; border-radius: 12px; font-size: 14px; font-weight: 700;
        cursor: pointer; transition: all .2s;
        box-shadow: 0 4px 12px rgba(249,115,22,.3);
        font-family: inherit;
      }
      .flash-btn:hover {
        background: linear-gradient(135deg, #EA6C0A, #C2550A);
        transform: translateY(-1px); box-shadow: 0 6px 20px rgba(249,115,22,.4);
      }
      .flash-btn:active { transform: scale(.97); }
    `
    document.head.appendChild(style)
  }

  // ── Helpers ──────────────────────────────────────────────────────────

  private escapeHtml(str: string): string {
    const div = document.createElement('div')
    div.textContent = str
    return div.innerHTML
  }

  /**
   * Afficher un toast de notification
   */
  private showError(message: string): void {
    showToast(message, 'error')
  }

  /**
   * Obtenir la config
   */
  getConfig(): FlashCheckoutConfig {
    return { ...this.config }
  }
}

// ── Toast Utility (partagée) ────────────────────────────────────────────

let _toastTimer: ReturnType<typeof setTimeout>
function showToast(msg: string, type: 'success' | 'error' | 'info' = 'info'): void {
  // Créer le toast s'il n'existe pas
  let el = document.querySelector('.flash-toast')
  if (!el) {
    el = document.createElement('div')
    el.className = 'flash-toast'
    document.body.appendChild(el)
  }

  clearTimeout(_toastTimer)
  el.className = 'flash-toast flash-out'

  // Force reflow
  const htmlEl = el as HTMLElement
  void htmlEl.offsetWidth

  el.textContent = msg
  el.className = `flash-toast flash-in flash-${type}`

  _toastTimer = setTimeout(() => {
    el!.className = 'flash-toast flash-out'
  }, 3500)
}

// Injecter les styles de toast si pas déjà fait
if (!document.getElementById('flash-toast-styles')) {
  const s = document.createElement('style')
  s.id = 'flash-toast-styles'
  s.textContent = `
    .flash-toast {
      position: fixed; bottom: 28px; left: 50%; z-index: 99999;
      transform: translateX(-50%) translateY(20px);
      background: #111827; color: #fff;
      padding: 12px 22px; border-radius: 50px;
      font-size: 14px; font-weight: 600; font-family: system-ui, sans-serif;
      box-shadow: 0 8px 32px rgba(0,0,0,.2);
      opacity: 0; pointer-events: none; white-space: nowrap;
    }
    .flash-toast.flash-in {
      animation: flashToastIn .35s cubic-bezier(.34,1.56,.64,1) forwards;
    }
    .flash-toast.flash-out {
      animation: flashToastOut .3s ease forwards;
    }
    .flash-toast.flash-success { border-left: 3px solid #16A34A; }
    .flash-toast.flash-error   { border-left: 3px solid #EF4444; }
    .flash-toast.flash-info    { border-left: 3px solid #EAB308; }
    @keyframes flashToastIn {
      from { opacity:0; transform:translateX(-50%) translateY(24px); }
      to   { opacity:1; transform:translateX(-50%) translateY(0); }
    }
    @keyframes flashToastOut {
      from { opacity:1; transform:translateX(-50%) translateY(0); }
      to   { opacity:0; transform:translateX(-50%) translateY(24px); }
    }
  `
  document.head.appendChild(s)
}
