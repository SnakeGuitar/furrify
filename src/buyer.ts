export type Brief = {
  title: string
  product: string
  reference: string
  budget: string
  currency: string
  country: string
  language: string
  deadline: string
  preferred: string
}
export type BuyerRequest = Brief & { id: string; created: string }
type BuyerState = { saved: string[]; requests: BuyerRequest[] }

export const sampleRequest: BuyerRequest = {
  id: 'FUR-101',
  title: 'Mi lobo de niebla',
  product: 'Cabeza de fursuit',
  reference: 'Lobo turquesa con orejas móviles.',
  budget: '24000',
  currency: 'MXN',
  country: 'México',
  language: 'Español',
  deadline: '',
  preferred: '',
  created: '',
}
const prefix = 'furrify.buyer.v1.'
const savedPrefix = prefix + 'saved.'
const requestPrefix = prefix + 'request.'
const fields: (keyof BuyerRequest)[] = [
  'id',
  'title',
  'product',
  'reference',
  'budget',
  'currency',
  'country',
  'language',
  'deadline',
  'preferred',
  'created',
]

export function readBuyer(storage: Storage): BuyerState {
  const saved: string[] = [],
    requests: BuyerRequest[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key?.startsWith(savedPrefix)) saved.push(key.slice(savedPrefix.length))
    if (key?.startsWith(requestPrefix)) {
      try {
        const entry = JSON.parse(storage.getItem(key) ?? 'null')
        if (
          entry &&
          fields.every((field) => typeof entry[field] === 'string') &&
          key === requestPrefix + entry.id
        )
          requests.push(entry)
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
      }
    }
  }
  requests.sort((a, b) => b.created.localeCompare(a.created))
  return { saved, requests: [...requests, sampleRequest] }
}
export function setSaved(storage: Storage, id: string, saved: boolean) {
  if (saved) storage.setItem(savedPrefix + id, '1')
  else storage.removeItem(savedPrefix + id)
}
export function saveRequest(storage: Storage, brief: Brief) {
  const id = crypto.randomUUID()
  storage.setItem(
    requestPrefix + id,
    JSON.stringify({ ...brief, id, created: new Date().toISOString() }),
  )
  return id
}
