import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { LocalStorageAdapter, type StateAdapter } from '../adapters/storage'
import { CREATORS } from '../data/creators'
import type { DemoState } from '../domain/models'
import { DemoService, creatorVerification } from '../services/demoService'

type ToastTone = 'success' | 'info' | 'error'
type Toast = { id: number; message: string; tone: ToastTone }

type DemoContextValue = {
  service: DemoService
  state: DemoState
  creators: typeof CREATORS
  storageError: string
  toast: Toast | null
  notify: (message: string, tone?: ToastTone) => void
  dismissToast: () => void
}

const DemoContext = createContext<DemoContextValue | null>(null)

function createService(): { service: DemoService; storageError: string } {
  try {
    if (typeof window === 'undefined' || !window.localStorage)
      throw new Error('storage_unavailable')
    const probe = '__furrify_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return {
      service: new DemoService(new LocalStorageAdapter(window.localStorage)),
      storageError: '',
    }
  } catch {
    return {
      service: new DemoService({
        load: () => null,
        save: () => undefined,
        clear: () => undefined,
      } satisfies StateAdapter),
      storageError:
        'El almacenamiento local no está disponible. Los cambios no sobrevivirán al recargar.',
    }
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [{ service, storageError }] = useState(createService)
  const state = useSyncExternalStore(service.subscribe, service.getState, service.getState)
  const [toast, setToast] = useState<Toast | null>(null)
  const counter = useRef(0)
  const timer = useRef<number | undefined>(undefined)

  const dismissToast = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current)
    setToast(null)
  }, [])

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    if (timer.current) window.clearTimeout(timer.current)
    counter.current += 1
    setToast({ id: counter.current, message, tone })
    timer.current = window.setTimeout(() => setToast(null), 4600)
  }, [])

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  const creators = useMemo(
    () =>
      CREATORS.map((creator) => ({
        ...creator,
        verification: creatorVerification(creator, state.ownerOverrides),
      })),
    [state.ownerOverrides],
  )

  const value = useMemo(
    () => ({ service, state, creators, storageError, toast, notify, dismissToast }),
    [service, state, creators, storageError, toast, notify, dismissToast],
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo() {
  const value = useContext(DemoContext)
  if (!value) throw new Error('useDemo must be used inside DemoProvider')
  return value
}
