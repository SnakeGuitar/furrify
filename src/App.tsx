import { useEffect, useState } from 'react'
import { DemoProvider } from './state/DemoContext'
import { AppShell } from './components/AppShell'
import { Explore } from './views/Explore'
import { CreatorProfile } from './views/CreatorProfile'
import { NewRequest } from './views/NewRequest'
import { Orders } from './views/Orders'
import { CommissionDetail } from './views/CommissionDetail'
import { CreatorStudio } from './views/CreatorStudio'
import { Admin } from './views/Admin'
import { CodeLookup } from './views/CodeLookup'

function currentRoute() {
  const raw = location.hash.replace(/^#/, '') || '/explore'
  return raw.startsWith('/') ? raw : `/${raw}`
}

function Router() {
  const [route, setRoute] = useState(currentRoute)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    const onHash = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onHash)
    window.scrollTo(0, 0)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    const main = document.getElementById('contenido')
    if (main && !booting) main.focus({ preventScroll: true })
  }, [route, booting])

  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 260)
    return () => window.clearTimeout(timer)
  }, [])

  const parts = route.split('/').filter(Boolean)
  const [view, id] = parts
  let content
  if (view === 'creator' && id) content = <CreatorProfile creatorId={id} />
  else if (view === 'request' && id === 'new') content = <NewRequest preferredId={parts[2]} />
  else if (view === 'orders') content = <Orders />
  else if (view === 'commission' && id) content = <CommissionDetail requestId={id} />
  else if (view === 'studio') content = <CreatorStudio />
  else if (view === 'admin') content = <Admin />
  else if (view === 'lookup') content = <CodeLookup />
  else if (view === 'explore' || !view) content = <Explore />
  else
    content = (
      <div className="page narrow-page">
        <div className="empty-state">
          <h2>Esta página no está disponible</h2>
          <p>La dirección no existe en la demostración.</p>
          <a className="button lime" href="#/explore">
            Volver a explorar
          </a>
        </div>
      </div>
    )

  return (
    <AppShell route={route}>
      {booting ? (
        <div className="page boot-page" aria-busy="true" aria-label="Cargando demostración">
          <div className="skeleton hero-skeleton" />
          <div className="skeleton-grid">
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        </div>
      ) : (
        content
      )}
    </AppShell>
  )
}

export function App() {
  return (
    <DemoProvider>
      <Router />
    </DemoProvider>
  )
}
