import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeCode, readSelection } from '../src/catalog.ts'
test('admite un código copiado con espacios y minúsculas', () => {
  assert.equal(normalizeCode(' fur-101 '), 'FUR-101')
  for (const invalid of ['', '101', 'FUR-10', 'FUR-1000', 'FUR-1a1'])
    assert.equal(normalizeCode(invalid), null)
})
test('la selección manual contiene de uno a tres talleres distintos, con motivo', async () => {
  const makers = await readSelection('FUR-101')
  assert.ok(makers.length > 0 && makers.length <= 3)
  assert.equal(new Set(makers.map((m) => m.name)).size, makers.length)
  assert.ok(makers.every((m) => m.reason.trim()))
})
test('distingue una selección vacía de un fallo del adaptador', async () => {
  assert.deepEqual(await readSelection('FUR-000'), [])
  await assert.rejects(readSelection('FUR-503'), /adapter_unavailable/)
})

import { filterWorkshops, publishedWorkshops } from '../src/workshops.ts'
test('RN-003 omite perfiles retirados y oculta obras sin permiso', () => {
  const fixture = {
    id: 'prueba',
    published: true,
    work: { published: false, image: 'retirada', title: 'Privada', alt: 'Privada' },
  }
  assert.deepEqual(publishedWorkshops([{ ...fixture, published: false }]), [])
  assert.deepEqual(publishedWorkshops([fixture]), [{ id: 'prueba', work: null }])
})
test('el feed combina especialidad, agenda y búsqueda sin acentos', () => {
  const catalog = publishedWorkshops()
  assert.deepEqual(
    filterWorkshops(catalog, 'Fursuits', ' orbita ', false).map((w) => w.id),
    ['orbita'],
  )
  assert.deepEqual(filterWorkshops(catalog, 'Fursuits', 'orbita', true), [])
  assert.deepEqual(
    filterWorkshops(catalog, 'Todos', 'mexico', true).map((w) => w.id),
    ['lumbre', 'bruma'],
  )
})

import { commissionSplit, canAcceptQuote, filterCreators } from '../src/domain/rules.ts'
import { CREATORS } from '../src/data/creators.ts'
import { LocalStorageAdapter } from '../src/adapters/storage.ts'
import { DemoService } from '../src/services/demoService.ts'

const quote = (overrides = {}) => ({
  id: 'quote-test',
  requestId: 'FUR-900',
  creatorId: 'bruma',
  revision: 1,
  scope: 'Parcial canino de prueba',
  amount: { amount: 10000, currency: 'MXN' },
  leadTimeDays: 30,
  terms: 'Condiciones ficticias de prueba.',
  revisions: 2,
  validUntil: '2026-12-20T23:59:59.000Z',
  status: 'issued',
  createdAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
})

test('la comisión propuesta del 5% separa valor base, comisión y neto', () => {
  const split = commissionSplit({ amount: 10000, currency: 'MXN' })
  assert.equal(split.commission.amount, 500)
  assert.equal(split.creatorNet.amount, 9500)
  assert.deepEqual(commissionSplit({ amount: 180, currency: 'USD' }), {
    commission: { amount: 9, currency: 'USD' },
    creatorNet: { amount: 171, currency: 'USD' },
  })
})

test('no se acepta una cotización vencida, rechazada o ya contratada', () => {
  const now = new Date('2026-12-10T12:00:00.000Z')
  assert.deepEqual(canAcceptQuote(quote(), false, now), { ok: true })
  assert.match(canAcceptQuote(quote(), false, new Date('2026-12-30T12:00:00.000Z')).reason, /venció/)
  assert.match(canAcceptQuote(quote({ status: 'rejected' }), false, now).reason, /rechazada/)
  assert.match(canAcceptQuote(quote(), true, now).reason, /ya tiene un encargo/)
  assert.match(canAcceptQuote(undefined, false, now).reason, /No hay una cotización/)
})

test('el catálogo semilla conserva nueve o más perfiles con portafolio en las tres categorías', () => {
  assert.ok(CREATORS.length >= 9)
  assert.deepEqual(new Set(CREATORS.flatMap((creator) => creator.categories)), new Set(['fursuit', 'cosplay', 'illustration']))
  assert.ok(CREATORS.every((creator) => creator.portfolio.length >= 3 && creator.services.length >= 1))
})

test('los filtros de categoría, presupuesto, disponibilidad y búsqueda se combinan', () => {
  assert.deepEqual(
    filterCreators(CREATORS, { category: 'fursuit', query: 'mexico', budget: 'any', openOnly: false })
      .map((creator) => creator.id),
    ['bruma', 'lumbre'],
  )
  assert.deepEqual(
    filterCreators(CREATORS, { category: 'cosplay', query: '', budget: 'any', openOnly: true })
      .map((creator) => creator.id),
    ['kitsune', 'forja'],
  )
  assert.deepEqual(
    filterCreators(CREATORS, { category: 'illustration', query: '', budget: 'low', openOnly: false })
      .map((creator) => creator.id),
    ['tinta', 'pixel', 'hilo'],
  )
  assert.deepEqual(
    filterCreators(CREATORS, { category: 'all', query: 'barcelona', budget: 'any', openOnly: true }),
    [],
  )
})

function memoryStorage() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  }
}

function futureDate(days = 60) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function createRequest(service, overrides = {}) {
  return service.createRequest({
    creatorId: 'bruma',
    category: 'fursuit',
    productType: 'Parcial canino',
    title: 'Encargo de prueba',
    description: 'Descripción ficticia suficientemente larga para el formulario.',
    references: [{ id: 'ref', title: 'Referencia', note: 'Nota de prueba' }],
    budgetAmount: 8000,
    currency: 'MXN',
    deadline: futureDate(),
    country: 'México',
    language: 'Español',
    adultConfirmed: true,
    ...overrides,
  })
}

test('el servicio persiste el recorrido y evita aceptaciones y pagos duplicados', () => {
  const storage = memoryStorage()
  const adapter = new LocalStorageAdapter(storage)
  const service = new DemoService(adapter)
  assert.equal(service.getState().requests.length, 3)

  const request = createRequest(service)
  assert.equal(request.id, 'FUR-104')
  assert.equal(service.getState().requests[0].id, 'FUR-104')
  assert.ok(service.getState().events.some((event) => event.type === 'request.created' && event.requestId === 'FUR-104'))

  service.setRole('creator')
  service.setActingCreator('bruma')
  const issued = service.issueQuote('FUR-104', {
    scope: 'Parcial canino con cabeza, manos y cola.',
    amount: 9500,
    currency: 'MXN',
    leadTimeDays: 45,
    terms: 'Anticipo del 50% y dos revisiones.',
    revisions: 2,
    validUntil: new Date(Date.now() + 7 * 864e5).toISOString(),
  })
  assert.equal(issued.status, 'issued')
  assert.equal(service.getState().requests.find((item) => item.id === 'FUR-104').status, 'quoted')
  assert.throws(
    () => service.issueQuote('FUR-104', {
      scope: 'Otra cotización', amount: 10000, currency: 'MXN', leadTimeDays: 40,
      terms: 'Otras condiciones', revisions: 1, validUntil: new Date(Date.now() + 7 * 864e5).toISOString(),
    }),
    /cotización vigente/,
  )

  service.setRole('buyer')
  const order = service.acceptQuote(issued.id)
  assert.equal(order.status, 'payment_pending')
  assert.equal(order.commission.amount, 475)
  assert.equal(order.creatorNet.amount, 9025)
  assert.throws(() => service.acceptQuote(issued.id), /ya tiene un encargo/)
  assert.equal(service.getState().orders.filter((item) => item.requestId === 'FUR-104').length, 1)

  service.simulatePayment(order.id)
  const paid = service.getState().orders.find((item) => item.id === order.id)
  assert.equal(paid.status, 'in_progress')
  assert.equal(service.getState().payments.filter((item) => item.orderId === order.id).length, 1)
  assert.throws(() => service.simulatePayment(order.id), /no admite|ya fue/)

  service.advanceOrder(order.id)
  assert.equal(service.getState().orders.find((item) => item.id === order.id).status, 'completed')
  assert.throws(() => service.advanceOrder(order.id), /No hay una transición/)

  const reloaded = new DemoService(adapter)
  assert.equal(reloaded.getState().requests.find((item) => item.id === 'FUR-104').status, 'accepted')
  assert.equal(reloaded.getState().orders.find((item) => item.id === order.id).status, 'completed')
  assert.ok(reloaded.getState().events.some((event) => event.type === 'order.completed' && event.requestId === 'FUR-104'))

  reloaded.reset()
  assert.equal(reloaded.getState().requests.length, 3)
  assert.equal(reloaded.getState().requests.some((item) => item.id === 'FUR-104'), false)
  assert.equal(reloaded.getState().role, 'buyer')
})

test('rechazar una cotización permite una nueva revisión sin crear orden', () => {
  const service = new DemoService(new LocalStorageAdapter(memoryStorage()))
  const request = createRequest(service, { title: 'Segunda prueba' })
  const first = service.issueQuote(request.id, {
    scope: 'Primera propuesta de alcance.', amount: 7000, currency: 'MXN', leadTimeDays: 30,
    terms: 'Condiciones iniciales ficticias.', revisions: 1,
    validUntil: new Date(Date.now() + 5 * 864e5).toISOString(),
  })
  service.rejectQuote(first.id)
  assert.equal(service.getState().quotes.find((item) => item.id === first.id).status, 'rejected')
  assert.equal(service.getState().orders.some((item) => item.requestId === request.id), false)
  const second = service.issueQuote(request.id, {
    scope: 'Segunda propuesta de alcance.', amount: 6500, currency: 'MXN', leadTimeDays: 25,
    terms: 'Condiciones revisadas ficticias.', revisions: 2,
    validUntil: new Date(Date.now() + 5 * 864e5).toISOString(),
  })
  assert.equal(second.revision, 2)
  assert.equal(service.getState().requests.find((item) => item.id === request.id).status, 'quoted')
})

test('la curaduría limita a tres creadores y exige motivos', () => {
  const service = new DemoService(new LocalStorageAdapter(memoryStorage()))
  assert.throws(() => service.publishRecommendations('FUR-102', []), /entre uno y tres/)
  assert.throws(
    () => service.publishRecommendations('FUR-102', [
      { creatorId: 'bruma', reason: 'Motivo válido' },
      { creatorId: 'bruma', reason: 'Duplicado' },
    ]),
    /mismo creador/,
  )
  assert.throws(
    () => service.publishRecommendations('FUR-102', [{ creatorId: 'bruma', reason: ' ' }]),
    /motivo/,
  )
  service.publishRecommendations('FUR-102', [
    { creatorId: 'bruma', reason: 'Encaja con el brief.' },
    { creatorId: 'lumbre', reason: 'Alternativa de paleta cálida.' },
  ])
  assert.equal(service.getState().recommendations.filter((item) => item.requestId === 'FUR-102').length, 2)
})
