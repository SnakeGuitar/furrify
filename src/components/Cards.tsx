import { useEffect, type ReactNode } from 'react'
import { CATEGORY_LABEL, ORDER_STATUS_LABEL, type Creator, type OrderStatus } from '../domain/models'
import { availabilityLabel, creatorPriceLabel } from '../domain/rules'
import { Icon } from './Icon'

export function AvailabilityBadge({ creator }: { creator: Creator }) {
  const className =
    creator.availability === 'open'
      ? 'open'
      : creator.availability === 'waitlist'
        ? 'waitlist'
        : 'closed'
  return (
    <span className={`availability ${className}`}>
      <i />
      {availabilityLabel(creator)}
    </span>
  )
}

export function VerifiedBadge({ creator }: { creator: Creator }) {
  if (!creator.verified || creator.verification !== 'approved') return null
  return (
    <span className="verified" title="Perfil verificado en la demostración">
      <Icon name="shield" size={13} />
      Verificado
    </span>
  )
}

export function CreatorCard({
  creator,
  saved,
  onSave,
}: {
  creator: Creator
  saved: boolean
  onSave: (id: string) => void
}) {
  const work = creator.portfolio[0]
  return (
    <article className="creator-card">
      <a
        className="creator-card-link"
        href={`#/creator/${creator.id}`}
        aria-label={`Ver perfil de ${creator.name}`}
      >
        <div className="creator-media">
          {work && <img src={work.image} alt={work.alt} loading="lazy" />}
          <div className="creator-media-top">
            <AvailabilityBadge creator={creator} />
          </div>
          <div className="creator-media-bottom">
            <span>{CATEGORY_LABEL[creator.categories[0]]}</span>
          </div>
        </div>
        <div className="creator-body">
          <div className="creator-title">
            <h3>{creator.name}</h3>
            {creator.verification === 'approved' && <Icon name="shield" size={15} />}
          </div>
          <p className="creator-specialty">{creator.specialty}</p>
          <div className="creator-meta">
            <span>
              <Icon name="pin" size={13} />
              {creator.city}, {creator.country}
            </span>
            <strong>{creatorPriceLabel(creator)}</strong>
          </div>
          <div className="tags">
            {creator.tags.slice(0, 3).map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </div>
      </a>
      <button
        type="button"
        className={'save ' + (saved ? 'active' : '')}
        aria-label={`${saved ? 'Quitar de guardados' : 'Guardar'} ${creator.name}`}
        aria-pressed={saved}
        onClick={() => onSave(creator.id)}
      >
        <Icon name="heart" size={17} />
      </button>
    </article>
  )
}

export function CreatorMini({ creator, label }: { creator: Creator; label?: string }) {
  return (
    <div className="creator-mini">
      {creator.portfolio[0] && (
        <img src={creator.portfolio[0].image} alt={creator.portfolio[0].alt} />
      )}
      <div>
        {label && <small>{label}</small>}
        <strong>{creator.name}</strong>
        <span>
          {creator.city}, {creator.country}
        </span>
      </div>
    </div>
  )
}

const requestTone: Record<string, string> = {
  submitted: 'neutral',
  quoted: 'accent',
  accepted: 'success',
  rejected: 'danger',
  closed: 'neutral',
}

export function StatusPill({
  status,
  label,
}: {
  status: string
  label?: string
}) {
  const orderTone: Record<OrderStatus, string> = {
    accepted: 'accent',
    payment_pending: 'warning',
    paid: 'success',
    in_progress: 'accent',
    completed: 'success',
    cancelled: 'danger',
  }
  const tone = orderTone[status as OrderStatus] ?? requestTone[status] ?? 'neutral'
  const text = label ?? ORDER_STATUS_LABEL[status as OrderStatus] ?? status
  return <span className={`status-pill ${tone}`}>{text}</span>
}

export function EmptyState({
  icon = 'search',
  title,
  children,
  action,
}: {
  icon?: 'search' | 'heart' | 'file' | 'package' | 'sparkle' | 'inbox' | 'check'
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon === 'inbox' ? 'file' : icon} size={24} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function Modal({
  title,
  children,
  onClose,
  wide,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = original
    }
  }, [onClose])
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className={'modal ' + (wide ? 'wide' : '')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-button" aria-label="Cerrar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}

export function InfoNote({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <p className={`info-note ${tone}`}>
      <Icon name={tone === 'warn' ? 'alert' : 'info'} size={16} />
      <span>{children}</span>
    </p>
  )
}

export function StatCard({
  value,
  label,
  icon,
  hint,
}: {
  value: ReactNode
  label: string
  icon: Parameters<typeof Icon>[0]['name']
  hint?: string
}) {
  return (
    <div className="stat-card">
      <span className="stat-icon">
        <Icon name={icon} />
      </span>
      <div>
        <b>{value}</b>
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </div>
    </div>
  )
}
