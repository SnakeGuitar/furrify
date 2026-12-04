import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Role } from '../domain/models'
import { useDemo } from '../state/DemoContext'
import { Brand, Icon, type IconName } from './Icon'

const roleMeta: Record<Role, { label: string; description: string; icon: IconName }> = {
  buyer: { label: 'Comprador', description: 'Explora y contrata encargos', icon: 'user' },
  creator: { label: 'Creador', description: 'Recibe solicitudes y cotiza', icon: 'brush' },
  admin: { label: 'Administrador', description: 'Revisa y cura el marketplace', icon: 'shield' },
}

function RoleSwitch() {
  const { state, service, notify } = useDemo()
  const [armed, setArmed] = useState(false)
  const details = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      if (details.current && !details.current.contains(event.target as Node)) {
        details.current.open = false
      }
    }
    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [])

  const close = () => {
    if (details.current) details.current.open = false
  }

  return (
    <details className="role-switch" ref={details}>
      <summary aria-label={`Cambiar rol de demostración. Rol actual: ${roleMeta[state.role].label}`}>
        <span className="role-avatar">
          <Icon name={roleMeta[state.role].icon} size={16} />
        </span>
        <span className="role-summary-text">
          <small>Modo demo</small>
          <strong>{roleMeta[state.role].label}</strong>
        </span>
        <Icon name="chevron" size={14} />
      </summary>
      <div className="role-menu">
        <div className="role-menu-head">
          <span className="eyebrow">Acceso simulado</span>
          <p>Cambia de rol para recorrer el marketplace. No es autenticación real.</p>
        </div>
        {(Object.keys(roleMeta) as Role[]).map((role) => (
          <button
            type="button"
            key={role}
            className={'role-option ' + (state.role === role ? 'selected' : '')}
            onClick={() => {
              service.setRole(role)
              notify(`Ahora navegas como ${roleMeta[role].label.toLocaleLowerCase()}.`, 'info')
              close()
            }}
          >
            <span className="role-option-icon">
              <Icon name={roleMeta[role].icon} />
            </span>
            <span>
              <strong>{roleMeta[role].label}</strong>
              <small>{roleMeta[role].description}</small>
            </span>
            {state.role === role && <Icon name="check" size={16} />}
          </button>
        ))}
        <div className="role-menu-foot">
          <button
            type="button"
            className={armed ? 'armed' : ''}
            onClick={() => {
              if (!armed) {
                setArmed(true)
                return
              }
              service.reset()
              setArmed(false)
              close()
              notify('Demostración restablecida con los datos iniciales.', 'info')
              location.hash = '#/explore'
            }}
          >
            <Icon name="refresh" size={15} />
            {armed ? 'Pulsa de nuevo para confirmar' : 'Restablecer demostración'}
          </button>
        </div>
      </div>
    </details>
  )
}

export function AppShell({ children, route }: { children: ReactNode; route: string }) {
  const { state, storageError, toast, dismissToast, service, notify } = useDemo()
  const isExplore = route.startsWith('/explore') || route.startsWith('/creator')
  const nav =
    state.role === 'buyer'
      ? [
          { href: '#/explore', label: 'Explorar', icon: 'compass' as IconName, active: isExplore },
          { href: '#/orders', label: 'Mis encargos', icon: 'package' as IconName, active: route.startsWith('/orders') || route.startsWith('/commission') },
          { href: '#/lookup', label: 'Consulta', icon: 'file' as IconName, active: route.startsWith('/lookup') },
        ]
      : state.role === 'creator'
        ? [
            { href: '#/explore', label: 'Explorar', icon: 'compass' as IconName, active: isExplore },
            { href: '#/studio', label: 'Mi estudio', icon: 'panel' as IconName, active: route.startsWith('/studio') || route.startsWith('/commission') },
          ]
        : [
            { href: '#/explore', label: 'Explorar', icon: 'compass' as IconName, active: isExplore },
            { href: '#/admin', label: 'Panel admin', icon: 'shield' as IconName, active: route.startsWith('/admin') || route.startsWith('/commission') },
          ]
  return (
    <>
      <a
        className="skip"
        href="#contenido"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('contenido')?.focus()
        }}
      >
        Saltar al contenido
      </a>
      <div className="demo-strip">
        <span className="demo-strip-label">Prototipo local</span>
        <span>Datos ficticios · Sin pagos reales · Acceso simulado</span>
      </div>
      <header className="site-header">
        <div className="nav-shell">
          <Brand />
          <nav aria-label="Principal" className="main-nav">
            {nav.map((item) => (
              <a key={item.href} href={item.href} aria-current={item.active ? 'page' : undefined}>
                <Icon name={item.icon} size={17} />
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <RoleSwitch />
            {state.role === 'buyer' && (
              <a href="#/request/new" className="button lime nav-cta">
                <Icon name="plus" size={16} />
                <span>Nueva solicitud</span>
              </a>
            )}
          </div>
        </div>
      </header>
      {storageError && (
        <div className="storage-warning" role="alert">
          <Icon name="alert" size={16} />
          {storageError}
        </div>
      )}
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="footer-main">
          <div>
            <Brand />
            <p>
              Marketplace de encargos personalizados. Furrify facilita la contratación; no fabrica
              los productos.
            </p>
          </div>
          <div className="footer-links">
            <a href="#/explore">Explorar creadores</a>
            <a href="#/orders">Mis encargos</a>
            <a href="#/lookup">Consultar por código</a>
            <a href="#/studio">Panel del creador</a>
          </div>
          <div className="footer-meta">
            <span>Prototipo de demostración</span>
            <p>Precios, perfiles y pagos son ejemplos ficticios. No se envían datos a servicios externos.</p>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                service.reset()
                notify('Demostración restablecida.', 'info')
                location.hash = '#/explore'
              }}
            >
              <Icon name="refresh" size={14} />
              Restablecer demo
            </button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Furrify · Prototipo local</span>
          <span>Hecho para evaluación · Español</span>
        </div>
      </footer>
      {toast && (
        <div className={`toast ${toast.tone}`} role="status" aria-live="polite">
          <span className="toast-icon">
            <Icon name={toast.tone === 'error' ? 'alert' : toast.tone === 'info' ? 'info' : 'check'} size={17} />
          </span>
          <p>{toast.message}</p>
          <button type="button" className="icon-button" aria-label="Cerrar aviso" onClick={dismissToast}>
            <Icon name="close" size={15} />
          </button>
        </div>
      )}
    </>
  )
}
