export type Category = 'fursuit' | 'cosplay' | 'illustration'
export type Role = 'buyer' | 'creator' | 'admin'
export type Currency = 'MXN' | 'EUR' | 'USD' | 'ARS' | 'COP'
export type Availability = 'open' | 'waitlist' | 'closed'
export type Verification = 'approved' | 'pending' | 'rejected'

export type Money = { amount: number; currency: Currency }

export type PortfolioWork = {
  id: string
  title: string
  image: string
  alt: string
  year: string
}

export type Service = {
  id: string
  name: string
  description: string
  from: Money
  leadTime: string
}

export type Creator = {
  id: string
  name: string
  handle: string
  tagline: string
  bio: string
  country: string
  city: string
  languages: string[]
  categories: Category[]
  specialty: string
  tags: string[]
  startingPrice: Money
  availability: Availability
  slots: number
  leadTime: string
  revisions: number
  conditions: string
  verified: boolean
  verification: Verification
  featured: boolean
  accent: string
  portfolio: PortfolioWork[]
  services: Service[]
  memberSince: string
}

export type Reference = {
  id: string
  title: string
  image?: string
  note: string
}

export type CommissionRequest = {
  id: string
  createdAt: string
  buyerId: string
  buyerName: string
  creatorId: string
  category: Category
  productType: string
  title: string
  description: string
  references: Reference[]
  budget: Money
  deadline: string
  country: string
  language: string
  adultConfirmed: boolean
  status: 'submitted' | 'quoted' | 'accepted' | 'rejected' | 'closed'
}

export type QuoteStatus = 'issued' | 'accepted' | 'rejected' | 'expired'

export type Quote = {
  id: string
  requestId: string
  creatorId: string
  revision: number
  scope: string
  amount: Money
  leadTimeDays: number
  terms: string
  revisions: number
  validUntil: string
  status: QuoteStatus
  createdAt: string
  decidedAt?: string
}

export type OrderStatus =
  | 'accepted'
  | 'payment_pending'
  | 'paid'
  | 'in_progress'
  | 'completed'
  | 'cancelled'

export type Order = {
  id: string
  folio: string
  requestId: string
  quoteId: string
  buyerId: string
  buyerName: string
  creatorId: string
  amount: Money
  commission: Money
  creatorNet: Money
  createdAt: string
  updatedAt: string
  status: OrderStatus
}

export type PaymentSimulation = {
  id: string
  orderId: string
  amount: Money
  commission: Money
  creatorNet: Money
  status: 'succeeded'
  simulatedAt: string
  reference: string
}

export type OrderEventType =
  | 'request.created'
  | 'quote.issued'
  | 'quote.rejected'
  | 'quote.accepted'
  | 'order.created'
  | 'payment.pending'
  | 'payment.simulated'
  | 'order.in_progress'
  | 'order.completed'
  | 'shortlist.published'
  | 'creator.reviewed'

export type OrderEvent = {
  id: string
  orderId: string
  requestId: string
  type: OrderEventType
  title: string
  detail: string
  actor: Role | 'system'
  createdAt: string
}

export type Recommendation = {
  requestId: string
  creatorId: string
  reason: string
  author: 'Equipo Furrify'
  publishedAt: string
}

export type DemoState = {
  version: 2
  role: Role
  actingCreatorId: string
  savedCreatorIds: string[]
  requests: CommissionRequest[]
  quotes: Quote[]
  orders: Order[]
  payments: PaymentSimulation[]
  events: OrderEvent[]
  recommendations: Recommendation[]
  ownerOverrides: Record<string, Verification>
  nextFolio: number
}

export const CATEGORY_LABEL: Record<Category, string> = {
  fursuit: 'Fursuits y accesorios',
  cosplay: 'Cosplay y vestuario',
  illustration: 'Ilustración y arte digital',
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  accepted: 'Aceptación',
  payment_pending: 'Pendiente de pago',
  paid: 'Pago simulado',
  in_progress: 'En proceso',
  completed: 'Completado',
  cancelled: 'Cancelado',
}

export const DEMO_BUYER = {
  id: 'buyer-ari',
  name: 'Ari Vega',
  country: 'México',
  language: 'Español',
} as const

export const COMMISSION_RATE = 0.05
