import { FlashSDK, PaymentOptions, Transaction } from '../core/FlashSDK'

export interface PaymentButtonOptions {
  sdk: FlashSDK
  container: string | HTMLElement
  amount: number
  /** Numéro pré-rempli — le client peut le modifier dans le modal */
  phoneNumber?: string
  operator?: 'mtn' | 'moov' | 'celtiis'
  /** Lightning Address du marchand destinataire */
  lightningAddress?: string
  label?: string
  description?: string
  onSuccess?: (tx: Transaction) => void
  onError?: (error: Error) => void
  onPending?: () => void
  theme?: {
    primaryColor?: string
    borderRadius?: string
    fontSize?: string
  }
}

export class PaymentButton {
  private options: PaymentButtonOptions
  private container: HTMLElement
  private button: HTMLButtonElement | null = null

  constructor(options: PaymentButtonOptions) {
    this.options = options

    if (typeof options.container === 'string') {
      const el = document.querySelector(options.container) as HTMLElement
      if (!el) throw new Error(`Container ${options.container} not found`)
      this.container = el
    } else {
      this.container = options.container
    }

    this.render()
  }

  private render(): void {
    const theme = this.options.theme || {}
    const primaryColor = theme.primaryColor || '#1C28F0'
    const borderRadius = theme.borderRadius || '12px'
    const fontSize = theme.fontSize || '14px'

    // Injecter le CSS
    if (!document.getElementById('flash-sdk-styles')) {
      const style = document.createElement('style')
      style.id = 'flash-sdk-styles'
      style.textContent = `
        .flash-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px 24px;
          background: ${primaryColor};
          color: white;
          border: none;
          border-radius: ${borderRadius};
          font-size: ${fontSize};
          font-weight: 700;
          font-family: system-ui, sans-serif;
          cursor: pointer;
          transition: all 0.2s;
          min-width: 180px;
        }
        .flash-btn:hover { opacity: 0.9; transform: translateY(-1px); }
        .flash-btn:disabled { background: #ccc; cursor: not-allowed; transform: none; }
        .flash-btn.loading { opacity: 0.8; }
        .flash-btn-icon { font-size: 18px; }
        .flash-powered {
          display: block;
          text-align: center;
          font-size: 10px;
          color: #888;
          margin-top: 6px;
          font-family: system-ui, sans-serif;
        }
        .flash-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.6);
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .flash-modal {
          background: white;
          border-radius: 20px;
          padding: 28px;
          width: 340px;
          max-width: 90vw;
          font-family: system-ui, sans-serif;
        }
        .flash-modal-title {
          font-size: 18px;
          font-weight: 800;
          color: #0A0A2E;
          margin-bottom: 4px;
        }
        .flash-modal-subtitle {
          font-size: 13px;
          color: #888;
          margin-bottom: 20px;
        }
        .flash-modal-amount {
          background: #EEF0FF;
          border-radius: 12px;
          padding: 16px;
          text-align: center;
          margin-bottom: 16px;
        }
        .flash-modal-amount-value {
          font-size: 32px;
          font-weight: 900;
          color: ${primaryColor};
        }
        .flash-modal-amount-sub {
          font-size: 12px;
          color: #888;
          margin-top: 4px;
        }
        .flash-modal-btn {
          width: 100%;
          padding: 14px;
          background: ${primaryColor};
          color: white;
          border: none;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          margin-bottom: 10px;
        }
        .flash-modal-cancel {
          width: 100%;
          padding: 12px;
          background: transparent;
          color: #888;
          border: 1px solid #E8E8F4;
          border-radius: 12px;
          font-size: 14px;
          cursor: pointer;
        }
        .flash-success {
          text-align: center;
          padding: 20px 0;
        }
        .flash-success-icon {
          font-size: 48px;
          margin-bottom: 12px;
        }
        .flash-success-title {
          font-size: 20px;
          font-weight: 800;
          color: #00B96B;
          margin-bottom: 8px;
        }
        .flash-success-sub {
          font-size: 13px;
          color: #888;
        }
      `
      document.head.appendChild(style)
    }

    // Créer le bouton
    const wrapper = document.createElement('div')
    this.button = document.createElement('button')
    this.button.className = 'flash-btn'
    this.button.innerHTML = `
      <span class="flash-btn-icon">⚡</span>
      ${this.options.label || `Payer ${this.options.amount.toLocaleString()} XOF`}
    `
    this.button.addEventListener('click', () => this.handleClick())

    const powered = document.createElement('span')
    powered.className = 'flash-powered'
    powered.textContent = 'Propulsé par Flash ⚡'

    wrapper.appendChild(this.button)
    wrapper.appendChild(powered)
    this.container.appendChild(wrapper)
  }

  private handleClick(): void {
    this.showModal()
  }

  private showModal(): void {
    const overlay = document.createElement('div')
    overlay.className = 'flash-modal-overlay'

    const defaultPhone = this.options.phoneNumber || ''
    const defaultOp = this.options.operator || 'mtn'

    const modal = document.createElement('div')
    modal.className = 'flash-modal'
    modal.innerHTML = `
      <div class="flash-modal-title">Payer avec Flash ⚡</div>
      <div class="flash-modal-subtitle">
        ${this.options.description || 'Paiement sécurisé via Lightning Network'}
      </div>
      <div class="flash-modal-amount">
        <div class="flash-modal-amount-value">
          ${this.options.amount.toLocaleString()} XOF
        </div>
        <div class="flash-modal-amount-sub">Montant total à payer</div>
      </div>

      <div class="flash-modal-field">
        <label class="flash-modal-label">Numéro Mobile Money</label>
        <input
          id="flash-modal-phone"
          type="tel"
          placeholder="Ex : 97000000"
          value="${defaultPhone}"
          class="flash-modal-input"
        />
      </div>

      <div class="flash-modal-field">
        <label class="flash-modal-label">Opérateur</label>
        <div class="flash-modal-ops">
          ${(['mtn', 'moov', 'celtiis'] as const).map(op => `
            <div class="flash-modal-op ${op === defaultOp ? 'sel' : ''}" data-op="${op}">
              <span class="flash-modal-op-dot flash-op-${op}"></span>
              <span>${op === 'mtn' ? 'MTN MoMo' : op === 'moov' ? 'Moov' : 'Celtiis'}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <button class="flash-modal-btn" id="flash-confirm-btn">
        Confirmer le paiement →
      </button>
      <button class="flash-modal-cancel" id="flash-cancel-btn">
        Annuler
      </button>
    `

    // Add operator dot colors via style
    if (!document.getElementById('flash-op-styles')) {
      const s = document.createElement('style')
      s.id = 'flash-op-styles'
      s.textContent = `
        .flash-modal-field { margin-bottom: 14px; }
        .flash-modal-label {
          display: block; font-size: 11px; font-weight: 700; color: #374151;
          text-transform: uppercase; letter-spacing: .5px; margin-bottom: 6px;
        }
        .flash-modal-input {
          width: 100%; padding: 11px 14px; border: 1.5px solid #E5E7EB;
          border-radius: 10px; font-size: 14px; font-family: inherit;
          outline: none; transition: border-color .15s;
        }
        .flash-modal-input:focus { border-color: #1C28F0; }
        .flash-modal-ops { display: grid; grid-template-columns: repeat(3,1fr); gap: 6px; }
        .flash-modal-op {
          display: flex; align-items: center; gap: 6px;
          border: 1.5px solid #E5E7EB; border-radius: 10px; padding: 8px 10px;
          cursor: pointer; font-size: 12px; font-weight: 600; color: #6B7280;
          transition: all .15s;
        }
        .flash-modal-op.sel { border-color: #1C28F0; background: #EEF0FE; color: #1C28F0; }
        .flash-modal-op-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .flash-op-mtn { background: #FBBF24; }
        .flash-op-moov { background: #3B82F6; }
        .flash-op-celtiis { background: #22C55E; }
      `
      document.head.appendChild(s)
    }

    overlay.appendChild(modal)
    document.body.appendChild(overlay)

    // Opérateur sélectionné
    let selectedOp = defaultOp
    modal.querySelectorAll('.flash-modal-op').forEach(el => {
      el.addEventListener('click', () => {
        modal.querySelectorAll('.flash-modal-op').forEach(o => o.classList.remove('sel'))
        el.classList.add('sel')
        selectedOp = (el as HTMLElement).dataset.op as typeof defaultOp
      })
    })

    // Confirmer
    modal.querySelector('#flash-confirm-btn')!
      .addEventListener('click', async () => {
        const phoneInput = modal.querySelector('#flash-modal-phone') as HTMLInputElement
        const phone = phoneInput?.value?.trim() || ''
        if (!phone) {
          phoneInput.style.borderColor = '#EF4444'
          phoneInput.placeholder = 'Numéro requis'
          return
        }
        await this.processPayment(modal, overlay, phone, selectedOp)
      })

    // Annuler
    modal.querySelector('#flash-cancel-btn')!
      .addEventListener('click', () => overlay.remove())
  }

  private async processPayment(
    modal: HTMLElement,
    overlay: HTMLElement,
    phone: string,
    operator: string,
  ): Promise<void> {
    const confirmBtn = modal.querySelector(
      '#flash-confirm-btn') as HTMLButtonElement
    confirmBtn.textContent = 'Traitement en cours...'
    confirmBtn.disabled = true

    if (this.options.onPending) this.options.onPending()

    try {
      const tx = await this.options.sdk.createPayment({
        amount: this.options.amount,
        phoneNumber: phone,
        operator,
        lightningAddress: this.options.lightningAddress,
        description: this.options.description,
      })

      // Succès
      modal.innerHTML = `
        <div class="flash-success">
          <div class="flash-success-icon">✅</div>
          <div class="flash-success-title">Paiement réussi !</div>
          <div class="flash-success-sub">
            ${this.options.amount.toLocaleString()} XOF payés avec succès
          </div>
        </div>
      `

      if (this.options.onSuccess) this.options.onSuccess(tx)

      setTimeout(() => {
        if (document.body.contains(overlay)) {
          document.body.removeChild(overlay)
        }
      }, 2000)

    } catch (error) {
      modal.innerHTML = `
        <div class="flash-success">
          <div class="flash-success-icon">❌</div>
          <div class="flash-success-title" style="color:#E83333">
            Paiement échoué
          </div>
          <div class="flash-success-sub">
            ${(error as Error).message}
          </div>
          <button class="flash-modal-cancel" 
            style="margin-top:16px"
            onclick="this.closest('.flash-modal-overlay').remove()">
            Fermer
          </button>
        </div>
      `
      if (this.options.onError) this.options.onError(error as Error)
    }
  }

  private _getOperatorName(operator: string): string {
    const names: Record<string, string> = {
      mtn: 'MTN MoMo',
      moov: 'Moov Money',
      celtiis: 'Celtiis',
    }
    return names[operator] || operator
  }

  destroy(): void {
    this.container.innerHTML = ''
  }
}
