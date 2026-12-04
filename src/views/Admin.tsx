import { useMemo, useState } from 'react'
import {
  CATEGORY_LABEL,
  COMMISSION_RATE,
  ORDER_STATUS_LABEL,
  type Category,
  type CommissionRequest,
  type Creator,
} from '../domain/models'
import { formatMoney } from '../domain/rules'
import { useDemo } from '../state/DemoContext'
import { EmptyState, InfoNote, StatCard, StatusPill } from '../components/Cards'
import { Icon } from '../components/Icon'

type Tab = 'overview' | 'requests' | 'creators' | 'orders'

function requestStatus(request: CommissionRequest, hasOrder: boolean, hasQuote: boolean) {
  if (hasOrder) return { status: 'accepted', label: 'Con encargo' }
  if (request.status === 'submitted') return { status: 'submitted', label: 'Pendiente' }
  if (request.status === 'quoted') return { status: hasQuote ? 'quoted' : 'submitted', label: 'Cotizada' }
  if (request.status === 'rejected') return { status: 'rejected', label: 'Rechazada' }
  return { status: request.status, label: request.status }
}

function ShortlistEditor({ request }: { request: CommissionRequest }) {
  const { creators, state, service, notify } = useDemo()
  const existing = state.recommendations.filter((item) => item.requestId === request.id)
  const [selected, setSelected] = useState<string[]>(existing.map((item) => item.creatorId))
  const [reasons, setReasons] = useState<Record<string, string>>(
    Object.fromEntries(existing.map((item) => [item.creatorId, item.reason])),
  )
  const [error, setError] = useState('')

  const toggle = (creator: Creator) => {
    setError('')
    setSelected((current) => {
      if (current.includes(creator.id)) return current.filter((id) => id !== creator.id)
      if (current.length >= 3) {
        setError('Solo puedes seleccionar tres creadores por solicitud.')
        return current
      }
      return [...current, creator.id]
    })
  }

  const publish = () => {
    try {
      service.publishRecommendations(
        request.id,
        selected.map((creatorId) => ({ creatorId, reason: reasons[creatorId] ?? '' })),
      )
      notify('Selección publicada con motivos para el comprador.', 'success')
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos publicar la selección.')
    }
  }

  return (
    <div className="shortlist-editor">
      <div className="card-section-head">
        <div>
          <span className="eyebrow">Curaduría manual</span>
          <h3>Recomendaciones para {request.id}</h3>
          <p>Selecciona hasta tres creadores y explica por qué encajan. Los motivos se publican.</p>
        </div>
        <span className="selection-count">{selected.length}/3 seleccionados</span>
      </div>
      <div className="shortlist-options">
        {creators.map((creator) => {
          const active = selected.includes(creator.id)
          return (
            <div className={'shortlist-option ' + (active ? 'selected' : '')} key={creator.id}>
              <label className="shortlist-check">
                <input
                  type="checkbox"
                  checked={active}
                  disabled={!active && selected.length >= 3}
                  onChange={() => toggle(creator)}
                />
                <span className="checkbox-ui">
                  <Icon name="check" size={12} />
                </span>
                <img src={creator.portfolio[0].image} alt="" />
                <span>
                  <strong>{creator.name}</strong>
                  <small>{creator.specialty} · {creator.country}</small>
                </span>
              </label>
              {active && (
                <label className="field">
                  <span>Motivo de la recomendación</span>
                  <input
                    type="text"
                    value={reasons[creator.id] ?? ''}
                    maxLength={180}
                    placeholder="Por qué este creador encaja con el brief…"
                    onChange={(event) =>
                      setReasons((current) => ({ ...current, [creator.id]: event.target.value }))
                    }
                  />
                </label>
              )}
            </div>
          )
        })}
      </div>
      {error && <p className="inline-error" role="alert"><Icon name="alert" size={15} /> {error}</p>}
      <div className="form-actions">
        <button type="button" className="button lime" onClick={publish}>
          Publicar selección <Icon name="send" size={15} />
        </button>
        {existing.length > 0 && (
          <span className="muted-note">
            Última publicación: {new Date(existing[0].publishedAt).toLocaleDateString('es-MX')}
          </span>
        )}
      </div>
      {existing.length > 0 && (
        <div className="published-shortlist">
          <span className="eyebrow">Publicado</span>
          {existing.map((item) => (
            <p key={item.creatorId}>
              <strong>{creators.find((creator) => creator.id === item.creatorId)?.name}</strong> ·{' '}
              {item.reason}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function Admin() {
  const { state, creators, service, notify } = useDemo()
  const [tab, setTab] = useState<Tab>('overview')
  const [editing, setEditing] = useState<string | null>(null)
  const [creatorFilter, setCreatorFilter] = useState<'all' | 'pending'>('all')

  const metrics = useMemo(() => {
    const activeOrders = state.orders.filter(
      (order) => order.status !== 'completed' && order.status !== 'cancelled',
    )
    const mxnPayments = state.payments.filter((payment) => payment.amount.currency === 'MXN')
    const gmv = mxnPayments.reduce((sum, payment) => sum + payment.amount.amount, 0)
    const commission = mxnPayments.reduce((sum, payment) => sum + payment.commission.amount, 0)
    const published = creators.filter((creator) => creator.verification === 'approved').length
    const pendingCreators = creators.filter((creator) => creator.verification === 'pending').length
    const categories = (Object.keys(CATEGORY_LABEL) as Category[]).map((category) => ({
      category,
      count: state.requests.filter((request) => request.category === category).length,
    }))
    return { activeOrders, gmv, commission, published, pendingCreators, categories }
  }, [state.orders, state.payments, state.requests, creators])

  const visibleCreators =
    creatorFilter === 'pending'
      ? creators.filter((creator) => creator.verification !== 'approved')
      : creators

  const revenueCurrency = state.payments.some((payment) => payment.amount.currency !== 'MXN')

  return (
    <div className="page admin-page">
      <header className="page-header split-header">
        <div>
          <span className="eyebrow">Administración · acceso simulado</span>
          <h1>Panel administrativo</h1>
          <p>
            Revisa solicitudes, creadores y encargos ficticios. Las métricas se calculan a partir de
            los registros de esta demostración.
          </p>
        </div>
        <div className="header-chip">
          <Icon name="shield" size={16} />
          <div>
            <strong>Operación de ejemplo</strong>
            <span>{state.requests.length} solicitudes · {creators.length} perfiles</span>
          </div>
        </div>
      </header>

      <div className="segmented admin-tabs" role="tablist" aria-label="Panel administrativo">
        {(
          [
            ['overview', 'Resumen'],
            ['requests', 'Solicitudes'],
            ['creators', 'Creadores'],
            ['orders', 'Encargos'],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            type="button"
            role="tab"
            key={key}
            aria-selected={tab === key}
            className={tab === key ? 'selected' : ''}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="stats-grid four">
            <StatCard value={state.requests.length} label="Solicitudes registradas" icon="file" />
            <StatCard value={state.quotes.length} label="Cotizaciones emitidas" icon="edit" />
            <StatCard value={metrics.activeOrders.length} label="Encargos activos" icon="package" />
            <StatCard
              value={`$${metrics.gmv.toLocaleString('es-MX')}`}
              label="GMV simulado MXN"
              icon="wallet"
              hint={revenueCurrency ? 'Hay pagos en otras monedas sin convertir' : 'Pagos ficticios en MXN'}
            />
          </div>
          <div className="admin-overview-grid">
            <section className="panel-card">
              <div className="card-section-head">
                <div>
                  <span className="eyebrow">Lectura del embudo</span>
                  <h2>Actividad de la demostración</h2>
                </div>
                <span className="soft-badge">Calculado</span>
              </div>
              <div className="funnel">
                {[
                  { label: 'Solicitudes', value: state.requests.length, icon: 'file' as const },
                  { label: 'Cotizaciones', value: state.quotes.length, icon: 'edit' as const },
                  { label: 'Encargos', value: state.orders.length, icon: 'package' as const },
                  {
                    label: 'Completados',
                    value: state.orders.filter((order) => order.status === 'completed').length,
                    icon: 'check' as const,
                  },
                ].map((item) => (
                  <div className="funnel-row" key={item.label}>
                    <span className="funnel-icon"><Icon name={item.icon} size={16} /></span>
                    <span>{item.label}</span>
                    <div className="funnel-bar">
                      <i
                        style={{
                          width: `${Math.max(8, (item.value / Math.max(1, state.requests.length)) * 100)}%`,
                        }}
                      />
                    </div>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
              <div className="category-breakdown">
                <span className="eyebrow">Solicitudes por categoría</span>
                {metrics.categories.map((item) => (
                  <div key={item.category}>
                    <span>{CATEGORY_LABEL[item.category]}</span>
                    <strong>{item.count}</strong>
                    <i
                      style={{
                        width: `${(item.count / Math.max(1, state.requests.length)) * 100}%`,
                      }}
                    />
                  </div>
                ))}
              </div>
            </section>

            <section className="panel-card">
              <div className="card-section-head">
                <div>
                  <span className="eyebrow">Monetización propuesta</span>
                  <h2>Comisión del {Math.round(COMMISSION_RATE * 100)}%</h2>
                </div>
                <span className="soft-badge">Simulación</span>
              </div>
              <div className="admin-money">
                <div><span>Comisión acumulada (MXN)</span><strong>{formatMoney({ amount: metrics.commission, currency: 'MXN' })}</strong></div>
                <div><span>Neto a creadores (MXN)</span><strong>{formatMoney({ amount: metrics.gmv - metrics.commission, currency: 'MXN' })}</strong></div>
                <div><span>Creadores publicados</span><strong>{metrics.published} / {creators.length}</strong></div>
                <div><span>Perfiles por revisar</span><strong>{metrics.pendingCreators}</strong></div>
              </div>
              <div className="commission-example">
                <span>Ejemplo para un encargo de 10,000 MXN</span>
                <p>10,000 MXN base · 500 MXN de comisión · 9,500 MXN para el creador antes de otros cargos e impuestos.</p>
              </div>
              <InfoNote tone="warn">
                El modelo de comisión es una propuesta del prototipo. No está aprobado ni procesa dinero.
              </InfoNote>
            </section>
          </div>

          <section className="panel-card">
            <div className="card-section-head">
              <div>
                <span className="eyebrow">Registro reciente</span>
                <h2>Últimos eventos</h2>
              </div>
              <span className="muted-note">{state.events.length} eventos</span>
            </div>
            <div className="event-list">
              {state.events.slice(0, 6).map((event) => (
                <div key={event.id}>
                  <span className="event-actor">{event.actor === 'system' ? 'Sistema' : event.actor === 'buyer' ? 'Comprador' : event.actor === 'creator' ? 'Creador' : 'Equipo'}</span>
                  <strong>{event.title}</strong>
                  <p>{event.detail}</p>
                  <time>
                    {new Date(event.createdAt).toLocaleDateString('es-MX', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'requests' && (
        <div className="admin-stack">
          <div className="table-card">
            <div className="data-table">
              <div className="data-row data-head requests-row">
                <span>Proyecto</span>
                <span>Comprador / creador</span>
                <span>Presupuesto</span>
                <span>Estado</span>
                <span>Curaduría</span>
              </div>
              {state.requests.map((request) => {
                const creator = creators.find((item) => item.id === request.creatorId)
                const hasOrder = state.orders.some((order) => order.requestId === request.id)
                const hasQuote = state.quotes.some((quote) => quote.requestId === request.id)
                const status = requestStatus(request, hasOrder, hasQuote)
                const recs = state.recommendations.filter((item) => item.requestId === request.id)
                return (
                  <div key={request.id} className="admin-request-wrap">
                    <div className="data-row requests-row">
                      <div>
                        <strong>{request.title}</strong>
                        <small>{request.id} · {request.productType}</small>
                      </div>
                      <div>
                        <strong>{request.buyerName}</strong>
                        <small>{creator?.name}</small>
                      </div>
                      <strong>{formatMoney(request.budget)}</strong>
                      <StatusPill status={status.status} label={status.label} />
                      <div className="row-actions">
                        <a className="link-button" href={`#/commission/${request.id}`}>
                          Ver <Icon name="arrow" size={13} />
                        </a>
                        <button
                          type="button"
                          className="link-button"
                          onClick={() => setEditing(editing === request.id ? null : request.id)}
                        >
                          {recs.length ? `${recs.length} rec.` : 'Recomendar'}
                        </button>
                      </div>
                    </div>
                    {editing === request.id && <ShortlistEditor request={request} key={request.id} />}
                  </div>
                )
              })}
            </div>
          </div>
          <InfoNote>
            La curaduría guarda como máximo tres creadores distintos por solicitud y exige un motivo
            no vacío para cada uno. En producción, solo el equipo autorizado podría publicar.
          </InfoNote>
        </div>
      )}

      {tab === 'creators' && (
        <div className="admin-stack">
          <div className="list-toolbar">
            <div className="segmented" role="group" aria-label="Filtrar creadores">
              <button
                type="button"
                className={creatorFilter === 'all' ? 'selected' : ''}
                aria-pressed={creatorFilter === 'all'}
                onClick={() => setCreatorFilter('all')}
              >
                Todos ({creators.length})
              </button>
              <button
                type="button"
                className={creatorFilter === 'pending' ? 'selected' : ''}
                aria-pressed={creatorFilter === 'pending'}
                onClick={() => setCreatorFilter('pending')}
              >
                Por revisar ({metrics.pendingCreators})
              </button>
            </div>
            <span className="muted-note">Revisión de publicación ficticia</span>
          </div>
          {visibleCreators.length ? (
            <div className="admin-creator-grid">
              {visibleCreators.map((creator) => (
                <article className="admin-creator-card" key={creator.id}>
                  <img src={creator.portfolio[0].image} alt={creator.portfolio[0].alt} />
                  <div className="admin-creator-body">
                    <div className="admin-creator-head">
                      <div>
                        <strong>{creator.name}</strong>
                        <span>{creator.specialty} · {creator.country}</span>
                      </div>
                      <StatusPill
                        status={creator.verification === 'approved' ? 'completed' : creator.verification === 'pending' ? 'payment_pending' : 'cancelled'}
                        label={
                          creator.verification === 'approved'
                            ? 'Aprobado'
                            : creator.verification === 'pending'
                              ? 'Por revisar'
                              : 'Rechazado'
                        }
                      />
                    </div>
                    <div className="admin-creator-meta">
                      <span>Desde {formatMoney(creator.startingPrice)}</span>
                      <span>{creator.portfolio.length} obras</span>
                      <span>{creator.categories.map((category) => CATEGORY_LABEL[category]).join(' · ')}</span>
                    </div>
                    <div className="row-actions">
                      <a className="link-button" href={`#/creator/${creator.id}`}>
                        Ver perfil
                      </a>
                      {creator.verification !== 'approved' && (
                        <button
                          type="button"
                          className="button mini lime"
                          onClick={() => {
                            service.setCreatorVerification(creator.id, 'approved')
                            notify(`${creator.name} marcado como aprobado.`, 'success')
                          }}
                        >
                          <Icon name="check" size={14} />
                          Aprobar
                        </button>
                      )}
                      {creator.verification === 'approved' && (
                        <button
                          type="button"
                          className="button mini ghost"
                          onClick={() => {
                            service.setCreatorVerification(creator.id, 'pending')
                            notify(`${creator.name} vuelve a revisión.`, 'info')
                          }}
                        >
                          Marcar para revisión
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState icon="check" title="No hay perfiles pendientes de revisión">
              Todos los creadores visibles están aprobados en la demostración.
            </EmptyState>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="table-card">
          {state.orders.length ? (
            <div className="data-table">
              <div className="data-row data-head orders-row">
                <span>Encargo</span>
                <span>Partes</span>
                <span>Total</span>
                <span>Comisión</span>
                <span>Estado</span>
                <span />
              </div>
              {state.orders.map((order) => {
                const request = state.requests.find((item) => item.id === order.requestId)
                const creator = creators.find((item) => item.id === order.creatorId)
                return (
                  <div key={order.id} className="data-row orders-row">
                    <div>
                      <strong>{request?.title ?? order.folio}</strong>
                      <small>{order.folio}</small>
                    </div>
                    <div>
                      <strong>{order.buyerName}</strong>
                      <small>{creator?.name}</small>
                    </div>
                    <strong>{formatMoney(order.amount)}</strong>
                    <span>{formatMoney(order.commission)}</span>
                    <StatusPill status={order.status} label={ORDER_STATUS_LABEL[order.status]} />
                    <a className="link-button" href={`#/commission/${order.requestId}`}>
                      Abrir
                    </a>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState icon="package" title="No hay encargos registrados">
              Los encargos aparecen cuando un comprador acepta una cotización.
            </EmptyState>
          )}
        </div>
      )}

      <InfoNote tone="warn">
        Panel de demostración sin autenticación real. Las métricas, perfiles y pagos provienen de
        registros ficticios guardados en este navegador.
      </InfoNote>
    </div>
  )
}
