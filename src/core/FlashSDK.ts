import axios, { AxiosInstance } from 'axios'

export interface FlashConfig {
  /** JWT Bearer token du marchand (obtenu après login) */
  apiKey?: string
  /** User ID du marchand (requis pour le header X-Staging-User-Id en staging) */
  userId?: string
  /** Lightning Address du marchand — ex: monshop@bitcoinflash.xyz */
  lightningAddress?: string
  baseUrl?: string
  currency?: 'XOF' | 'EUR' | 'USD'
  operator?: 'mtn' | 'moov' | 'celtiis'
  phoneNumber?: string
  onSuccess?: (transaction: Transaction) => void
  onError?: (error: Error) => void
  onPending?: (transaction: Transaction) => void
  /** Mode démo — simule des paiements réussis sans appeler l'API */
  mockMode?: boolean
}

export interface Transaction {
  id: string
  reference: string
  type: 'BUY_BITCOIN' | 'SELL_BITCOIN'
  amount_xof: string
  amount_satoshi: string
  exchange_rate: number
  status: 'PENDING' | 'COMPLETED' | 'FAILED'
  receiver_address: string
  created_at: string
}

export interface PaymentOptions {
  amount: number
  phoneNumber: string
  operator: string
  /** Lightning Address du marchand — remplace la valeur de la config si fournie */
  lightningAddress?: string
  description?: string
  onSuccess?: (transaction: Transaction) => void
  onError?: (error: Error) => void
}

export class FlashSDK {
  private config: FlashConfig
  private client: AxiosInstance
  private token: string | null = null
  private userId: string | null = null

  constructor(config: FlashConfig = {}) {
    this.config = {
      baseUrl: 'https://staging.bitcoinflash.xyz/api/v1',
      currency: 'XOF',
      mockMode: false,
      ...config,
    }

    // apiKey fourni directement dans la config → pas besoin de login
    if (config.apiKey) {
      this.token = config.apiKey
    } else {
      this.token = (typeof localStorage !== 'undefined'
        ? localStorage.getItem('flash_token')
        : null)
    }

    if (config.userId) {
      this.userId = config.userId
    } else {
      this.userId = (typeof localStorage !== 'undefined'
        ? localStorage.getItem('flash_user_id')
        : null)
    }

    this.client = axios.create({
      baseURL: this.config.baseUrl,
      headers: { 'Content-Type': 'application/json' },
    })

    // Intercepteur : ajoute Bearer + X-Staging-User-Id automatiquement
    this.client.interceptors.request.use((cfg) => {
      if (this.token) {
        cfg.headers['Authorization'] = `Bearer ${this.token}`
      }
      if (this.userId) {
        cfg.headers['X-Staging-User-Id'] = this.userId
      }
      return cfg
    })
  }

  // ── AUTH ──────────────────────────────

  async login(email: string, password: string): Promise<void> {
    const res = await this.client.post('/auth/login', { email, password })
    this.token = res.data.data.token
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('flash_token', this.token!)
    }
  }

  async register(params: {
    name: string
    email: string
    password: string
    whatsapp: string
    country?: string
  }): Promise<{ userId: string; tag: string }> {
    const res = await this.client.post('/auth/register', {
      ...params,
      password_confirmation: params.password,
      country: params.country || 'BJ',
    })
    const user = res.data.data.user
    return { userId: user.id, tag: user.tag }
  }

  async verifyOtp(userId: string, code: string): Promise<void> {
    await this.client.post('/auth/verify-otp', { user_id: userId, code })
  }

  // ── TRANSACTIONS ──────────────────────

  async getTransactions(): Promise<Transaction[]> {
    const res = await this.client.get('/transactions')
    return res.data.transactions || []
  }

  async getTransaction(id: string): Promise<Transaction> {
    const res = await this.client.get(`/transactions/${id}`)
    return res.data.transaction
  }

  // ── PAYMENTS ──────────────────────────

  /**
   * Acheter des sats avec Mobile Money → marchand reçoit sur sa Lightning Address
   * Payload : { amount, receiver_address, type: "BUY_BITCOIN", number }
   */
  async buyBitcoin(options: PaymentOptions): Promise<Transaction> {
    const receiverAddress = options.lightningAddress
      || this.config.lightningAddress
      || ''

    const res = await this.client.post('/transactions/create', {
      amount: options.amount,
      receiver_address: receiverAddress,
      type: 'BUY_BITCOIN',
      number: options.phoneNumber,
    })

    const tx = res.data.transaction ?? res.data.data?.transaction ?? res.data
    if (options.onSuccess) options.onSuccess(tx)
    return tx
  }

  async sellBitcoin(options: PaymentOptions): Promise<Transaction> {
    const receiverAddress = options.lightningAddress
      || this.config.lightningAddress
      || ''

    const res = await this.client.post('/transactions/create', {
      amount: options.amount,
      receiver_address: receiverAddress,
      type: 'SELL_BITCOIN',
      number: options.phoneNumber,
    })

    const tx = res.data.transaction ?? res.data.data?.transaction ?? res.data
    if (options.onSuccess) options.onSuccess(tx)
    return tx
  }

  /**
   * Interface simplifiée pour les marchands
   * Client paie en Mobile Money → marchand reçoit en sats sur sa Lightning Address
   */
  async createPayment(options: {
    amount: number
    phoneNumber: string
    operator: string
    lightningAddress?: string
    description?: string
    onSuccess?: (tx: Transaction) => void
    onError?: (error: Error) => void
  }): Promise<Transaction> {
    if (this.config.mockMode) {
      return this.mockCreatePayment(options)
    }

    try {
      return await this.buyBitcoin({
        amount: options.amount,
        phoneNumber: options.phoneNumber,
        operator: options.operator,
        lightningAddress: options.lightningAddress,
        description: options.description,
        onSuccess: options.onSuccess,
        onError: options.onError,
      })
    } catch (error) {
      if (options.onError) options.onError(error as Error)
      throw error
    }
  }

  private async mockCreatePayment(options: {
    amount: number
    phoneNumber: string
    operator: string
    lightningAddress?: string
    description?: string
    onSuccess?: (tx: Transaction) => void
  }): Promise<Transaction> {
    const delay = 1000 + Math.random() * 1000
    await new Promise(resolve => setTimeout(resolve, delay))

    const randomId = Math.random().toString(36).substring(2, 10)
    const tx: Transaction = {
      id: `mock_${randomId}`,
      reference: `FL-${Date.now()}-${randomId.toUpperCase()}`,
      type: 'BUY_BITCOIN',
      amount_xof: options.amount.toString(),
      amount_satoshi: Math.floor(options.amount * 2.6).toString(),
      exchange_rate: 0.384,
      status: 'COMPLETED',
      receiver_address: options.lightningAddress
        || this.config.lightningAddress
        || 'merchant@bitcoinflash.xyz',
      created_at: new Date().toISOString(),
    }

    if (options.onSuccess) options.onSuccess(tx)
    return tx
  }

  // ── UTILS ─────────────────────────────

  async getRate(): Promise<number> {
    const txs = await this.getTransactions()
    if (txs.length === 0) return 3.84
    return txs[0].exchange_rate
  }

  getLightningAddress(tag: string): string {
    return `${tag}@bitcoinflash.xyz`
  }

  /**
   * Appelle GET /auth/me, extrait le flash_tag et construit tag@bitcoinflash.xyz
   * Identique à la logique du wallet Flutter :
   *   final lightningAddress = '${user.tag}@bitcoinflash.xyz';
   * Met à jour this.config.lightningAddress automatiquement.
   */
  async resolveLightningAddress(): Promise<string> {
    const res = await this.client.get('/auth/me')

    // Déballer les différents enveloppes de réponse Flash API
    const raw = res.data as Record<string, unknown>
    const data =
      ((raw?.data as Record<string, unknown>)?.user as Record<string, unknown>) ??
      (raw?.data as Record<string, unknown>) ??
      (raw?.user as Record<string, unknown>) ??
      raw

    const tag = ((data?.flash_tag ?? data?.tag) as string | undefined) ?? ''
    if (!tag) throw new Error('Tag Flash introuvable dans /auth/me — vérifiez votre token')

    const address = `${tag}@bitcoinflash.xyz`
    this.config.lightningAddress = address
    return address
  }

  async xofToSats(amountXof: number): Promise<number> {
    const rate = await this.getRate()
    return Math.floor(amountXof / rate)
  }

  async satsToXof(amountSats: number): Promise<number> {
    const rate = await this.getRate()
    return Math.floor(amountSats * rate)
  }

  // ── SETTERS ───────────────────────────

  setToken(token: string): void {
    this.token = token
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('flash_token', token)
    }
  }

  setUserId(id: string): void {
    this.userId = id
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('flash_user_id', id)
    }
  }

  logout(): void {
    this.token = null
    this.userId = null
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('flash_token')
      localStorage.removeItem('flash_user_id')
    }
  }

  isAuthenticated(): boolean {
    return this.token !== null
  }

  getConfig(): FlashConfig {
    return this.config
  }
}
