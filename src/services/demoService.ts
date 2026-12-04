import type { StateAdapter } from '../adapters/storage.ts'
import {
  DEMO_BUYER,
  type CommissionRequest,
  type Creator,
  type Currency,
  type DemoState,
  type Money,
  type Order,
  type OrderEvent,
  type Quote,
  type Reference,
  type Role,
  type Verification,
} from '../domain/models.ts'
import { canAcceptQuote, commissionSplit, isQuoteExpired } from '../domain/rules.ts'
import { creatorById } from '../data/creators.ts'
import { seedState } from '../data/seed.ts'

export type NewRequestInput = {
  creatorId: string
  category: CommissionRequest['category']
  productType: string
  title: string
  description: string
  references: Reference[]
  budgetAmount: number
  currency: Currency
  deadline: string
  country: string
  language: string
  adultConfirmed: boolean
}

export type QuoteInput = {
  scope: string
  amount: number
  currency: Currency
  leadTimeDays: number
  terms: string
  revisions: number
  validUntil: string
}

export type RecommendationInput = {
  creatorId: string
  reason: string
}

const clone = <T,>(value: T): T => structuredClone(value)
const eventId = () => `ev-${crypto.randomUUID()}`

export class DemoService {
  private adapter: StateAdapter
  private state: DemoState
  private listeners = new Set<() => void>()

  constructor(adapter: StateAdapter, initial?: DemoState) {
    this.adapter = adapter
    const stored = initial ?? adapter.load()
    this.state = this.readState(stored)
  }

  private readState(value: unknown): DemoState {
    if (
      value &&
      typeof value === 'object' &&
      (value as { version?: number }).version === 2 &&
      Array.isArray((value as DemoState).requests) &&
      Array.isArray((value as DemoState).orders) &&
      Array.isArray((value as DemoState).quotes)
    ) {
      const state = value as DemoState
      return {
        ...state,
        events: Array.isArray(state.events) ? state.events : [],
        recommendations: Array.isArray(state.recommendations) ? state.recommendations : [],
        savedCreatorIds: Array.isArray(state.savedCreatorIds) ? state.savedCreatorIds : [],
        ownerOverrides: state.ownerOverrides ?? {},
        actingCreatorId: state.actingCreatorId || 'bruma',
        nextFolio: state.nextFolio || 104,
      }
    }
    return seedState()
  }

  getState = (): DemoState => this.state

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private commit(next: DemoState) {
    this.adapter.save(next)
    this.state = next
    for (const listener of this.listeners) listener()
  }

  private update(mutate: (draft: DemoState) => void) {
    const next = clone(this.state)
    mutate(next)
    this.commit(next)
    return next
  }

  private pushEvent(
    draft: DemoState,
    input: {
      orderId?: string
      requestId: string
      type: OrderEvent['type']
      title: string
      detail: string
      actor: OrderEvent['actor']
      createdAt?: string
    },
  ) {
    draft.events.unshift({
      id: eventId(),
      orderId: input.orderId ?? '',
      requestId: input.requestId,
      type: input.type,
      title: input.title,
      detail: input.detail,
      actor: input.actor,
      createdAt: input.createdAt ?? new Date().toISOString(),
    })
  }

  setRole(role: Role) {
    this.update((draft) => {
      draft.role = role
    })
  }

  setActingCreator(creatorId: string) {
    this.update((draft) => {
      draft.actingCreatorId = creatorId
    })
  }

  toggleSaved(creatorId: string) {
    this.update((draft) => {
      draft.savedCreatorIds = draft.savedCreatorIds.includes(creatorId)
        ? draft.savedCreatorIds.filter((id) => id !== creatorId)
        : [...draft.savedCreatorIds, creatorId]
    })
  }

  createRequest(input: NewRequestInput): CommissionRequest {
    const creator = creatorById(input.creatorId)
    if (!creator) throw new Error('El creador seleccionado no está disponible.')
    if (!input.adultConfirmed)
      throw new Error('Debes declarar que tienes 18 años o más para continuar.')
    if (!input.title.trim() || input.title.trim().length < 3)
      throw new Error('Escribe un nombre de proyecto de al menos 3 caracteres.')
    if (!input.description.trim() || input.description.trim().length < 20)
      throw new Error('Describe tu encargo con al menos 20 caracteres.')
    if (!Number.isFinite(input.budgetAmount) || input.budgetAmount <= 0)
      throw new Error('Indica un presupuesto mayor que cero.')
    if (!input.deadline) throw new Error('Indica una fecha deseada.')
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (new Date(input.deadline).getTime() < today.getTime())
      throw new Error('La fecha deseada debe estar en el futuro.')

    let created: CommissionRequest | undefined
    this.update((draft) => {
      const id = `FUR-${draft.nextFolio}`
      draft.nextFolio += 1
      created = {
        id,
        createdAt: new Date().toISOString(),
        buyerId: DEMO_BUYER.id,
        buyerName: DEMO_BUYER.name,
        creatorId: creator.id,
        category: input.category,
        productType: input.productType,
        title: input.title.trim(),
        description: input.description.trim(),
        references: input.references,
        budget: { amount: input.budgetAmount, currency: input.currency },
        deadline: input.deadline,
        country: input.country.trim(),
        language: input.language.trim(),
        adultConfirmed: input.adultConfirmed,
        status: 'submitted',
      }
      draft.requests.unshift(created)
      draft.actingCreatorId = creator.id
      this.pushEvent(draft, {
        requestId: id,
        type: 'request.created',
        title: 'Solicitud enviada',
        detail: `${DEMO_BUYER.name} envió una solicitud a ${creator.name} por ${input.productType}.`,
        actor: 'buyer',
        createdAt: created.createdAt,
      })
    })
    return created!
  }

  issueQuote(requestId: string, input: QuoteInput): Quote {
    const request = this.state.requests.find((item) => item.id === requestId)
    if (!request) throw new Error('La solicitud no existe.')
    if (request.status === 'accepted')
      throw new Error('La solicitud ya tiene una cotización aceptada.')
    if (this.state.orders.some((order) => order.requestId === requestId))
      throw new Error('Ya existe un encargo para esta solicitud.')
    if (!input.scope.trim()) throw new Error('Describe el alcance de la cotización.')
    if (!Number.isFinite(input.amount) || input.amount <= 0)
      throw new Error('Indica un precio mayor que cero.')
    if (!Number.isFinite(input.leadTimeDays) || input.leadTimeDays < 1)
      throw new Error('Indica un plazo en días mayor que cero.')
    if (!input.terms.trim()) throw new Error('Añade las condiciones de la cotización.')
    if (new Date(input.validUntil).getTime() <= Date.now())
      throw new Error('La vigencia debe ser una fecha futura.')
    const latestQuote = this.state.quotes
      .filter((item) => item.requestId === requestId)
      .sort((a, b) => b.revision - a.revision)[0]
    if (latestQuote?.status === 'issued' && !isQuoteExpired(latestQuote))
      throw new Error('Ya existe una cotización vigente. Espera la decisión del comprador o su vencimiento.')

    let quote: Quote | undefined
    this.update((draft) => {
      const previous = draft.quotes.filter((item) => item.requestId === requestId)
      quote = {
        id: `quote-${requestId}-${previous.length + 1}`,
        requestId,
        creatorId: request.creatorId,
        revision: previous.length + 1,
        scope: input.scope.trim(),
        amount: { amount: input.amount, currency: input.currency },
        leadTimeDays: input.leadTimeDays,
        terms: input.terms.trim(),
        revisions: Math.max(0, input.revisions),
        validUntil: input.validUntil,
        status: 'issued',
        createdAt: new Date().toISOString(),
      }
      draft.quotes.push(quote)
      const target = draft.requests.find((item) => item.id === requestId)
      if (target) target.status = 'quoted'
      this.pushEvent(draft, {
        requestId,
        type: 'quote.issued',
        title: 'Cotización emitida',
        detail: `${creatorById(request.creatorId)?.name ?? 'El creador'} envió la revisión ${quote.revision} por ${input.amount} ${input.currency}.`,
        actor: 'creator',
        createdAt: quote.createdAt,
      })
    })
    return quote!
  }

  acceptQuote(quoteId: string): Order {
    const quote = this.state.quotes.find((item) => item.id === quoteId)
    const request = quote
      ? this.state.requests.find((item) => item.id === quote.requestId)
      : undefined
    const hasOrder = quote
      ? this.state.orders.some((order) => order.requestId === quote.requestId)
      : false
    const decision = canAcceptQuote(quote, hasOrder)
    if (!decision.ok) throw new Error(decision.reason)
    if (!quote || !request) throw new Error('La cotización no existe.')

    let order: Order | undefined
    this.update((draft) => {
      const targetQuote = draft.quotes.find((item) => item.id === quoteId)!
      const targetRequest = draft.requests.find((item) => item.id === quote.requestId)!
      const now = new Date().toISOString()
      targetQuote.status = 'accepted'
      targetQuote.decidedAt = now
      targetRequest.status = 'accepted'
      const split = commissionSplit(targetQuote.amount)
      order = {
        id: `ord-${targetRequest.id}`,
        folio: targetRequest.id,
        requestId: targetRequest.id,
        quoteId: targetQuote.id,
        buyerId: targetRequest.buyerId,
        buyerName: targetRequest.buyerName,
        creatorId: targetRequest.creatorId,
        amount: targetQuote.amount,
        commission: split.commission,
        creatorNet: split.creatorNet,
        createdAt: now,
        updatedAt: now,
        status: 'payment_pending',
      }
      draft.orders.unshift(order)
      this.pushEvent(draft, {
        orderId: order.id,
        requestId: targetRequest.id,
        type: 'quote.accepted',
        title: 'Cotización aceptada',
        detail: `${targetRequest.buyerName} aceptó la revisión ${targetQuote.revision} y sus condiciones.`,
        actor: 'buyer',
        createdAt: now,
      })
      this.pushEvent(draft, {
        orderId: order.id,
        requestId: targetRequest.id,
        type: 'order.created',
        title: 'Expediente creado',
        detail: 'La cotización aceptada quedó congelada como base del encargo.',
        actor: 'system',
        createdAt: now,
      })
      this.pushEvent(draft, {
        orderId: order.id,
        requestId: targetRequest.id,
        type: 'payment.pending',
        title: 'Pendiente de pago',
        detail: 'El comprador puede simular el pago desde el expediente.',
        actor: 'system',
        createdAt: now,
      })
    })
    return order!
  }

  rejectQuote(quoteId: string) {
    const quote = this.state.quotes.find((item) => item.id === quoteId)
    if (!quote) throw new Error('La cotización no existe.')
    if (quote.status !== 'issued')
      throw new Error('Solo puedes rechazar una cotización emitida y vigente.')
    if (this.state.orders.some((order) => order.requestId === quote.requestId))
      throw new Error('Esta solicitud ya tiene un encargo.')
    this.update((draft) => {
      const target = draft.quotes.find((item) => item.id === quoteId)!
      target.status = 'rejected'
      target.decidedAt = new Date().toISOString()
      const request = draft.requests.find((item) => item.id === quote.requestId)
      if (request) request.status = 'submitted'
      this.pushEvent(draft, {
        requestId: quote.requestId,
        type: 'quote.rejected',
        title: 'Cotización rechazada',
        detail: 'El comprador rechazó la propuesta. El creador puede enviar una nueva revisión.',
        actor: 'buyer',
      })
    })
  }

  simulatePayment(orderId: string): Order {
    const order = this.state.orders.find((item) => item.id === orderId)
    if (!order) throw new Error('El encargo no existe.')
    if (order.status !== 'payment_pending' && order.status !== 'accepted')
      throw new Error('Este encargo no admite un pago simulado en su estado actual.')
    if (this.state.payments.some((payment) => payment.orderId === orderId))
      throw new Error('El pago de este encargo ya fue simulado.')

    this.update((draft) => {
      const target = draft.orders.find((item) => item.id === orderId)!
      const now = new Date().toISOString()
      const split = commissionSplit(target.amount)
      draft.payments.push({
        id: `pay-${target.id}`,
        orderId: target.id,
        amount: target.amount,
        commission: split.commission,
        creatorNet: split.creatorNet,
        status: 'succeeded',
        simulatedAt: now,
        reference: `SIM-${target.folio}-01`,
      })
      target.status = 'in_progress'
      target.updatedAt = now
      this.pushEvent(draft, {
        orderId: target.id,
        requestId: target.requestId,
        type: 'payment.simulated',
        title: 'Pago simulado confirmado',
        detail: `Se simularon ${target.amount.amount} ${target.amount.currency}. Comisión ficticia de Furrify: ${split.commission.amount} ${split.commission.currency}.`,
        actor: 'buyer',
        createdAt: now,
      })
      this.pushEvent(draft, {
        orderId: target.id,
        requestId: target.requestId,
        type: 'order.in_progress',
        title: 'Trabajo iniciado',
        detail: 'El creador puede actualizar el avance y marcar el encargo como completado.',
        actor: 'creator',
        createdAt: now,
      })
    })
    return this.state.orders.find((item) => item.id === orderId)!
  }

  advanceOrder(orderId: string) {
    const order = this.state.orders.find((item) => item.id === orderId)
    if (!order) throw new Error('El encargo no existe.')
    if (order.status === 'in_progress') {
      this.update((draft) => {
        const target = draft.orders.find((item) => item.id === orderId)!
        target.status = 'completed'
        target.updatedAt = new Date().toISOString()
        this.pushEvent(draft, {
          orderId: target.id,
          requestId: target.requestId,
          type: 'order.completed',
          title: 'Encargo completado',
          detail: 'El trabajo marcado como completado queda en el historial del expediente.',
          actor: 'creator',
        })
      })
      return
    }
    if (order.status === 'paid') {
      this.update((draft) => {
        const target = draft.orders.find((item) => item.id === orderId)!
        target.status = 'in_progress'
        target.updatedAt = new Date().toISOString()
        this.pushEvent(draft, {
          orderId: target.id,
          requestId: target.requestId,
          type: 'order.in_progress',
          title: 'Trabajo iniciado',
          detail: 'El creador comenzó la producción del encargo.',
          actor: 'creator',
        })
      })
      return
    }
    throw new Error('No hay una transición disponible para este encargo.')
  }

  setCreatorVerification(creatorId: string, verification: Verification) {
    this.update((draft) => {
      draft.ownerOverrides[creatorId] = verification
      this.pushEvent(draft, {
        requestId: '',
        type: 'creator.reviewed',
        title: verification === 'approved' ? 'Creador aprobado' : 'Creador marcado para revisión',
        detail: `${creatorById(creatorId)?.name ?? creatorId} cambió a estado ${verification} en el panel administrativo.`,
        actor: 'admin',
      })
    })
  }

  publishRecommendations(requestId: string, items: RecommendationInput[]) {
    if (items.length < 1 || items.length > 3)
      throw new Error('Selecciona entre uno y tres creadores.')
    if (new Set(items.map((item) => item.creatorId)).size !== items.length)
      throw new Error('No puedes recomendar al mismo creador dos veces.')
    if (items.some((item) => !item.reason.trim()))
      throw new Error('Cada recomendación necesita un motivo breve.')
    if (items.some((item) => !creatorById(item.creatorId)))
      throw new Error('Uno de los creadores no existe.')
    this.update((draft) => {
      draft.recommendations = [
        ...draft.recommendations.filter((item) => item.requestId !== requestId),
        ...items.map((item) => ({
          requestId,
          creatorId: item.creatorId,
          reason: item.reason.trim(),
          author: 'Equipo Furrify' as const,
          publishedAt: new Date().toISOString(),
        })),
      ]
      this.pushEvent(draft, {
        requestId,
        type: 'shortlist.published',
        title: 'Selección publicada',
        detail: `El equipo publicó ${items.length} recomendación${items.length === 1 ? '' : 'es'} justificada${items.length === 1 ? '' : 's'}.`,
        actor: 'admin',
      })
    })
  }

  reset() {
    this.adapter.clear()
    this.commit(seedState())
  }

  quoteIsExpired(quote: Quote) {
    return isQuoteExpired(quote)
  }
}

export function creatorVerification(
  creator: Creator,
  overrides: DemoState['ownerOverrides'],
): Verification {
  return overrides[creator.id] ?? creator.verification
}

export function findOrder(state: DemoState, orderId: string): Order | undefined {
  return state.orders.find((order) => order.id === orderId || order.folio === orderId)
}

export function findQuoteForRequest(state: DemoState, requestId: string): Quote | undefined {
  const requestQuotes = state.quotes
    .filter((quote) => quote.requestId === requestId)
    .sort((a, b) => b.revision - a.revision)
  return requestQuotes[0]
}

export function moneyOf(amount: number, currency: Currency): Money {
  return { amount, currency }
}
