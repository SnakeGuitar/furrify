export type StorageLike = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface StateAdapter {
  load(): unknown | null
  save(value: unknown): void
  clear(): void
}

export class LocalStorageAdapter implements StateAdapter {
  private readonly key: string
  private readonly storage: StorageLike

  constructor(storage: StorageLike, key = 'furrify.demo.v2') {
    this.storage = storage
    this.key = key
  }

  load(): unknown | null {
    const raw = this.storage.getItem(this.key)
    if (!raw) return null
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }

  save(value: unknown): void {
    this.storage.setItem(this.key, JSON.stringify(value))
  }

  clear(): void {
    this.storage.removeItem(this.key)
  }
}

export class MemoryAdapter implements StateAdapter {
  private value: unknown | null = null

  load(): unknown | null {
    return this.value
  }

  save(value: unknown): void {
    this.value = structuredClone(value)
  }

  clear(): void {
    this.value = null
  }
}
