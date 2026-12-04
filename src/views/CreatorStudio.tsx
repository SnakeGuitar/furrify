import { useMemo, useState, type FormEvent } from 'react'
import {
  ORDER_STATUS_LABEL,
  type CommissionRequest,
  type Currency,
  type Quote,
} from '../domain/models'
import { formatMoney, isQuoteExpired } from '../domain/rules'
import { useDemo } from '../state/DemoContext'
import { EmptyState, InfoNote, StatCard, StatusPill } from '../components/Cards'
import { Icon } from '../components/Icon'

type Tab = 'requests' | 'quotes' | 'orders'

function statusForRequest(request: CommissionRequest, quotes: Quote[], hasOrder: boolean) {
  if (hasOrder) return { status: 'accepted', label: 'Encargo creado' }
  const latest = quotes
    .filter((quote) => quote.requestId === request.id)
    .sort((a, b) => b.revision - a.revision)[0]
  if (!latest) return { status: 'submitted', label: 'Nueva solicitud' }
  if (latest.status === 'rejected') return { status: 'rejected', label: 'Rechazada' }
  if (isQuoteExpired(latest)) return { status: 'closed', label: 'Cotización vencida' }
  return { status: 'quoted', label: `Cotización r${latest.revision}` }
}

function QuoteForm({
  request,
  creatorId,
  onDone,
}: {
  request: CommissionRequest
  creatorId: string
  onDone: () => void
}) {
  const { creators, service, notify } = useDemo()
  const creator = creators.find((item) => item.id === creatorId)!
  const date = new Date()
  date.setDate(date.getDate() + 9)
  const [scope, setScope] = useState('')
  const [amount, setAmount] = useState(String(creator.startingPrice.amount))
  const [currency, setCurrency] = useState<Currency>(creator.startingPrice.currency)
  const [lead, setLead] = useState('42')
  const [revisions, setRevisions] = useState(String(creator.revisions))
  const [validUntil, setValidUntil] = useState(date.toISOString().slice(0, 10))
  const [terms, setTerms] = useState(creator.conditions)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (scope.trim().length < 10) found.scope = 'Describe el alcance con al menos 10 caracteres.'
    if (!Number(amount) || Number(amount) <= 0) found.amount = 'Indica un precio válido.'
    if (!Number(lead) || Number(lead) < 1) found.lead = 'Indica un plazo en días.'
    if (terms.trim().length < 10) found.terms = 'Añade condiciones para el comprador.'
    if (!validUntil) found.validUntil = 'Indica la vigencia.'
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    try {
      service.issueQuote(request.id, {
        scope,
        amount: Number(amount),
        currency,
        leadTimeDays: Number(lead),
        terms,
        revisions: Number(revisions),
        validUntil: new Date(`${validUntil}T23:59:59`).toISOString(),
      })
      notify(`Cotización enviada a ${request.buyerName}.`, 'success')
      onDone()
    } catch (error) {
      setSaving(false)
      notify(error instanceof Error ? error.message : 'No pudimos emitir la cotización.', 'error')
    }
  }

  return (
    <form className="quote-form" onSubmit={submit} noValidate>
      <div className="card-section-head">
        <div>
          <span className="eyebrow">Cotización</span>
          <h2>Responder a {request.buyerName}</h2>
        </div>
        <span className="folio">{request.id}</span>
      </div>
      <div className="request-preview">
        <div>
          <span>Proyecto</span>
          <strong>{request.title}</strong>
        </div>
        <div>
          <span>Producto</span>
          <strong>{request.productType}</strong>
        </div>
        <div>
          <span>Presupuesto del comprador</span>
          <strong>{formatMoney(request.budget)}</strong>
        </div>
        <div>
          <span>Fecha deseada</span>
          <strong>
            {new Date(request.deadline).toLocaleDateString('es-MX', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </strong>
        </div>
      </div>
      <p className="muted-note">{request.description}</p>
      {request.references.length > 0 && (
        <div className="mini-references">
          {request.references.map((reference) => (
            <span key={reference.id}>
              {reference.image ? <img src={reference.image} alt="" /> : <Icon name="image" size={14} />}
              {reference.title}
            </span>
          ))}
        </div>
      )}
      <div className="form-grid quote-fields">
        <label className="field wide">
          <span>Alcance</span>
          <textarea
            rows={2}
            value={scope}
            placeholder="Qué incluye exactamente: piezas, materiales, ajustes…"
            aria-invalid={Boolean(errors.scope)}
            onChange={(event) => setScope(event.target.value)}
          />
          {errors.scope && <small className="field-error">{errors.scope}</small>}
        </label>
        <label className="field">
          <span>Precio</span>
          <div className="input-group">
            <input
              type="number"
              min="1"
              aria-label="Precio"
              value={amount}
              aria-invalid={Boolean(errors.amount)}
              onChange={(event) => setAmount(event.target.value)}
            />
            <select
              aria-label="Moneda de la cotización"
              value={currency}
              onChange={(event) => setCurrency(event.target.value as Currency)}
            >
              {(['MXN', 'EUR', 'USD', 'ARS', 'COP'] as Currency[]).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          {errors.amount && <small className="field-error">{errors.amount}</small>}
        </label>
        <label className="field">
          <span>Plazo en días</span>
          <input
            type="number"
            min="1"
            value={lead}
            aria-invalid={Boolean(errors.lead)}
            onChange={(event) => setLead(event.target.value)}
          />
          {errors.lead && <small className="field-error">{errors.lead}</small>}
        </label>
        <label className="field">
          <span>Revisiones incluidas</span>
          <input
            type="number"
            min="0"
            value={revisions}
            onChange={(event) => setRevisions(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Vigencia</span>
          <input
            type="date"
            value={validUntil}
            aria-invalid={Boolean(errors.validUntil)}
            onChange={(event) => setValidUntil(event.target.value)}
          />
          {errors.validUntil && <small className="field-error">{errors.validUntil}</small>}
        </label>
        <label className="field wide">
          <span>Condiciones</span>
          <textarea
            rows={3}
            value={terms}
            aria-invalid={Boolean(errors.terms)}
            onChange={(event) => setTerms(event.target.value)}
          />
          {errors.terms && <small className="field-error">{errors.terms}</small>}
        </label>
      </div>
      <InfoNote>
        Al emitirla, la cotización queda visible para el comprador con su vigencia y número de
        revisión. Todavía no se crea un encargo.
      </InfoNote>
      <div className="form-actions">
        <button type="submit" className="button lime" disabled={saving}>
          {saving ? 'Emitiendo…' : 'Emitir cotización'} <Icon name="send" size={15} />
        </button>
        <button type="button" className="button ghost" onClick={onDone}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

export function CreatorStudio() {
  const { state, creators, service, notify } = useDemo()
  const creator = creators.find((item) => item.id === state.actingCreatorId) ?? creators[0]
  const [tab, setTab] = useState<Tab>('requests')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [quoting, setQuoting] = useState(false)

  const myRequests = state.requests.filter((request) => request.creatorId === creator.id)
  const myQuotes = state.quotes.filter((quote) => quote.creatorId === creator.id)
  const myOrders = state.orders.filter((order) => order.creatorId === creator.id)
  const incoming = myRequests.filter(
    (request) => !state.orders.some((order) => order.requestId === request.id),
  )
  const pendingCount = incoming.filter((request) => {
    const latest = myQuotes
      .filter((quote) => quote.requestId === request.id)
      .sort((a, b) => b.revision - a.revision)[0]
    return !latest || latest.status === 'rejected' || isQuoteExpired(latest)
  }).length
  const waitingCount = myQuotes.filter((quote) => quote.status === 'issued' && !isQuoteExpired(quote)).length
  const activeOrders = myOrders.filter(
    (order) => order.status !== 'completed' && order.status !== 'cancelled',
  )
  const netSimulated = state.payments
    .filter((payment) => myOrders.some((order) => order.id === payment.orderId))
    .reduce(
      (sum, payment) =>
        sum + (payment.amount.currency === 'MXN' ? payment.creatorNet.amount : 0),
      0,
    )

  const selected = useMemo(() => {
    if (!selectedId) return incoming[0]
    return incoming.find((request) => request.id === selectedId) ?? incoming[0]
  }, [incoming, selectedId])

  return (
    <div className="page studio-page">
      <header className="page-header split-header">
        <div>
          <span className="eyebrow">Modo creador · acceso simulado</span>
          <h1>Mi estudio</h1>
          <p>Solicitudes, cotizaciones y encargos del perfil que estás representando.</p>
        </div>
        <label className="creator-picker">
          <span>Viendo como</span>
          <select
            aria-label="Creador representado"
            value={creator.id}
            onChange={(event) => {
              service.setActingCreator(event.target.value)
              setSelectedId(null)
              setQuoting(false)
              notify('Cambiaste el creador representado en la demostración.', 'info')
            }}
          >
            {creators.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.city}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div className="studio-banner">
        <div className="studio-identity">
          <img src={creator.portfolio[0].image} alt="" />
          <div>
            <strong>{creator.name}</strong>
            <span>
              {creator.specialty} · {creator.city}, {creator.country}
            </span>
          </div>
        </div>
        <p>
          En producción, cada creador vería solo solicitudes autorizadas para su cuenta. Aquí puedes
          cambiar de perfil para recorrer la demostración.
        </p>
        <a className="button ghost" href={`#/creator/${creator.id}`}>
          Ver perfil público <Icon name="arrow" size={15} />
        </a>
      </div>

      <div className="stats-grid four">
        <StatCard value={pendingCount} label="Solicitudes por cotizar" icon="file" />
        <StatCard value={waitingCount} label="Cotizaciones esperando" icon="clock" />
        <StatCard value={activeOrders.length} label="Encargos activos" icon="package" />
        <StatCard
          value={`$${netSimulated.toLocaleString('es-MX')}`}
          label="Neto simulado MXN"
          icon="wallet"
          hint="Solo pagos ficticios en MXN"
        />
      </div>

      <div className="segmented studio-tabs" role="tablist" aria-label="Panel del creador">
        {(
          [
            ['requests', `Solicitudes (${incoming.length})`],
            ['quotes', `Cotizaciones (${myQuotes.length})`],
            ['orders', `Encargos (${myOrders.length})`],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            type="button"
            role="tab"
            key={key}
            aria-selected={tab === key}
            className={tab === key ? 'selected' : ''}
            onClick={() => {
              setTab(key)
              setQuoting(false)
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'requests' && (
        <div className="studio-layout">
          <div className="studio-list">
            {incoming.length ? (
              incoming.map((request) => {
                const status = statusForRequest(
                  request,
                  myQuotes,
                  state.orders.some((order) => order.requestId === request.id),
                )
                return (
                  <button
                    type="button"
                    key={request.id}
                    className={'studio-request ' + (selected?.id === request.id ? 'selected' : '')}
                    onClick={() => {
                      setSelectedId(request.id)
                      setQuoting(false)
                    }}
                  >
                    <div className="studio-request-top">
                      <StatusPill status={status.status} label={status.label} />
                      <span className="folio">{request.id}</span>
                    </div>
                    <strong>{request.title}</strong>
                    <span>
                      {request.buyerName} · {request.productType}
                    </span>
                    <div className="studio-request-foot">
                      <span>Presupuesto {formatMoney(request.budget)}</span>
                      <span>
                        {new Date(request.createdAt).toLocaleDateString('es-MX', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                  </button>
                )
              })
            ) : (
              <EmptyState icon="inbox" title="No hay solicitudes pendientes">
                Las nuevas solicitudes de compradores aparecerán aquí.
              </EmptyState>
            )}
          </div>
          <div className="studio-detail">
            {selected ? (
              quoting ? (
                <QuoteForm
                  key={selected.id}
                  request={selected}
                  creatorId={creator.id}
                  onDone={() => {
                    setQuoting(false)
                    setTab('quotes')
                  }}
                />
              ) : (
                <div className="detail-card">
                  <div className="card-section-head">
                    <div>
                      <span className="eyebrow">Solicitud recibida</span>
                      <h2>{selected.title}</h2>
                    </div>
                    <span className="folio">{selected.id}</span>
                  </div>
                  <p className="long-copy">{selected.description}</p>
                  {selected.references.length > 0 && (
                    <div className="reference-gallery small">
                      {selected.references.map((reference) => (
                        <figure key={reference.id}>
                          {reference.image && <img src={reference.image} alt={reference.note} />}
                          <figcaption>{reference.title}</figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                  <dl className="detail-grid">
                    <div><dt>Comprador</dt><dd>{selected.buyerName}</dd></div>
                    <div><dt>Presupuesto</dt><dd>{formatMoney(selected.budget)}</dd></div>
                    <div><dt>Producto</dt><dd>{selected.productType}</dd></div>
                    <div><dt>Fecha deseada</dt><dd>{selected.deadline}</dd></div>
                  </dl>
                  {myQuotes.some(
                    (quote) =>
                      quote.requestId === selected.id &&
                      quote.status === 'issued' &&
                      !isQuoteExpired(quote),
                  ) ? (
                    <InfoNote>
                      Ya enviaste una cotización vigente para esta solicitud. Espera la decisión del
                      comprador o consulta la pestaña de cotizaciones.
                    </InfoNote>
                  ) : (
                    <div className="form-actions">
                      <button type="button" className="button lime" onClick={() => setQuoting(true)}>
                        <Icon name="edit" size={15} />
                        Preparar cotización
                      </button>
                      <a className="button ghost" href={`#/commission/${selected.id}`}>
                        Ver expediente
                      </a>
                    </div>
                  )}
                </div>
              )
            ) : (
              <EmptyState icon="inbox" title="Selecciona una solicitud">
                Elige una solicitud de la lista para revisar el brief y cotizar.
              </EmptyState>
            )}
          </div>
        </div>
      )}

      {tab === 'quotes' && (
        <div className="table-card">
          {myQuotes.length ? (
            <div className="data-table">
              <div className="data-row data-head">
                <span>Proyecto</span>
                <span>Importe</span>
                <span>Vigencia</span>
                <span>Estado</span>
                <span />
              </div>
              {myQuotes
                .slice()
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((quote) => {
                  const request = myRequests.find((item) => item.id === quote.requestId)
                  const expired = isQuoteExpired(quote)
                  const isWaiting = quote.status === 'issued' && !expired
                  return (
                    <div className="data-row" key={quote.id}>
                      <div>
                        <strong>{request?.title ?? quote.requestId}</strong>
                        <small>{request?.buyerName} · revisión {quote.revision}</small>
                      </div>
                      <strong>{formatMoney(quote.amount)}</strong>
                      <span>{new Date(quote.validUntil).toLocaleDateString('es-MX')}</span>
                      <StatusPill
                        status={quote.status}
                        label={
                          quote.status === 'issued'
                            ? expired
                              ? 'Vencida'
                              : isWaiting
                                ? 'Esperando comprador'
                                : 'Emitida'
                            : quote.status === 'accepted'
                              ? 'Aceptada'
                              : 'Rechazada'
                        }
                      />
                      <div className="row-actions">
                        {quote.status === 'accepted' && (
                          <a className="link-button" href={`#/commission/${quote.requestId}`}>
                            Ver expediente <Icon name="arrow" size={14} />
                          </a>
                        )}
                        {quote.status === 'rejected' && request && (
                          <button
                            type="button"
                            className="link-button"
                            onClick={() => {
                              setTab('requests')
                              setSelectedId(request.id)
                              setQuoting(true)
                            }}
                          >
                            Nueva revisión
                          </button>
                        )}
                        {isWaiting && <span className="muted-note">Sin acción pendiente</span>}
                      </div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <EmptyState icon="file" title="Aún no enviaste cotizaciones">
              Prepara una propuesta desde la pestaña de solicitudes.
            </EmptyState>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="table-card">
          {myOrders.length ? (
            <div className="data-table">
              <div className="data-row data-head">
                <span>Encargo</span>
                <span>Importe</span>
                <span>Estado</span>
                <span>Neto simulado</span>
                <span />
              </div>
              {myOrders
                .slice()
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((order) => {
                  const request = myRequests.find((item) => item.id === order.requestId)
                  return (
                    <div className="data-row" key={order.id}>
                      <div>
                        <strong>{request?.title ?? order.folio}</strong>
                        <small>{order.buyerName} · {order.folio}</small>
                      </div>
                      <strong>{formatMoney(order.amount)}</strong>
                      <StatusPill status={order.status} label={ORDER_STATUS_LABEL[order.status]} />
                      <span>{formatMoney(order.creatorNet)}</span>
                      <div className="row-actions">
                        <a className="link-button" href={`#/commission/${order.requestId}`}>
                          Abrir <Icon name="arrow" size={14} />
                        </a>
                        {order.status === 'in_progress' && (
                          <button
                            type="button"
                            className="link-button"
                            onClick={() => {
                              try {
                                service.advanceOrder(order.id)
                                notify('Encargo marcado como completado.', 'success')
                              } catch (error) {
                                notify(error instanceof Error ? error.message : 'No pudimos actualizar el encargo.', 'error')
                              }
                            }}
                          >
                            Completar
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <EmptyState icon="package" title="Todavía no tienes encargos">
              Un encargo se crea cuando el comprador acepta una cotización.
            </EmptyState>
          )}
        </div>
      )}

      <InfoNote tone="warn">
        Los permisos, la identidad del creador y los importes reales dependen de decisiones humanas
        pendientes. Este panel no representa autenticación ni cobros reales.
      </InfoNote>
    </div>
  )
}
