import {
  COMMISSION_RATE,
  type Creator,
  type Currency,
  type Money,
  type OrderStatus,
  type Quote,
} from './models.ts'

export const CURRENCY_LABEL: Record<Currency, string> = {
  MXN: 'MXN',
  EUR: 'EUR',
  USD: 'USD',
  ARS: 'ARS',
  COP: 'COP',
}

const APPROX_MXN: Record<Currency, number> = {
  MXN: 1,
  EUR: 19.4,
  USD: 17.6,
  ARS: 0.018,
  COP: 0.0044,
}

export function formatMoney(money: Money, compact = false): string {
  const value = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: money.currency,
    maximumFractionDigits: money.amount % 1 === 0 ? 0 : 2,
    notation: compact && money.amount >= 100000 ? 'compact' : 'standard',
  }).format(money.amount)
  return value
}

export function amountInMxn(money: Money): number {
  return money.amount * APPROX_MXN[money.currency]
}

export function commissionSplit(amount: Money): {
  commission: Money
  creatorNet: Money
} {
  const commission = Math.round(amount.amount * COMMISSION_RATE * 100) / 100
  return {
    commission: { amount: commission, currency: amount.currency },
    creatorNet: {
      amount: Math.round((amount.amount - commission) * 100) / 100,
      currency: amount.currency,
    },
  }
}

export function isQuoteExpired(quote: Quote, now: Date = new Date()): boolean {
  if (quote.status === 'expired') return true
  const end = new Date(quote.validUntil)
  return Number.isNaN(end.getTime()) || end.getTime() < now.getTime()
}

export function canAcceptQuote(
  quote: Quote | undefined,
  hasOrder: boolean,
  now: Date = new Date(),
): { ok: true } | { ok: false; reason: string } {
  if (!quote) return { ok: false, reason: 'No hay una cotización emitida para esta solicitud.' }
  if (hasOrder) return { ok: false, reason: 'Esta solicitud ya tiene un encargo o una aceptación.' }
  if (quote.status === 'accepted')
    return { ok: false, reason: 'La cotización ya fue aceptada.' }
  if (quote.status === 'rejected')
    return { ok: false, reason: 'La cotización fue rechazada por el comprador.' }
  if (isQuoteExpired(quote, now))
    return { ok: false, reason: 'La cotización venció. Pide una nueva revisión al creador.' }
  return { ok: true }
}

export function isOrderPayable(status: OrderStatus): boolean {
  return status === 'accepted' || status === 'payment_pending'
}

export function nextOrderStatus(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case 'accepted':
      return 'payment_pending'
    case 'payment_pending':
      return 'paid'
    case 'paid':
      return 'in_progress'
    case 'in_progress':
      return 'completed'
    default:
      return null
  }
}

export function creatorPriceLabel(creator: Creator): string {
  return `Desde ${formatMoney(creator.startingPrice)}`
}

export function availabilityLabel(creator: Creator): string {
  if (creator.availability === 'open') return `Cupo disponible · ${creator.slots}`
  if (creator.availability === 'waitlist') return 'Lista de espera'
  return 'Agenda cerrada'
}

export function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('es')
    .trim()
}

export function budgetBandInMxn(band: string): number {
  switch (band) {
    case 'low':
      return 5000
    case 'mid':
      return 15000
    case 'high':
      return 40000
    default:
      return Number.POSITIVE_INFINITY
  }
}

export function filterCreators(
  creators: Creator[],
  filters: { category: string; query: string; budget: string; openOnly: boolean },
): Creator[] {
  const max = budgetBandInMxn(filters.budget)
  return creators.filter((creator) => {
    if (filters.category !== 'all' && !creator.categories.includes(filters.category as Creator['categories'][number]))
      return false
    if (filters.openOnly && creator.availability !== 'open') return false
    if (amountInMxn(creator.startingPrice) > max) return false
    const haystack = [
      creator.name,
      creator.handle,
      creator.specialty,
      creator.country,
      creator.city,
      creator.tagline,
      ...creator.tags,
      ...creator.categories,
    ].join(' ')
    return fold(haystack).includes(fold(filters.query))
  })
}

export function productsFor(category: Creator['categories'][number]): string[] {
  switch (category) {
    case 'fursuit':
      return ['Fursuit completo', 'Fursuit parcial', 'Cabeza de fursuit', 'Patas y accesorios']
    case 'cosplay':
      return ['Cosplay completo', 'Vestuario', 'Armadura o utilería', 'Máscara o prótesis']
    case 'illustration':
      return ['Ilustración de personaje', 'Reference sheet', 'Arte de perfil', 'Emote o icono']
  }
}
