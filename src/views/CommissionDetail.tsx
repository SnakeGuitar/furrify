import { useMemo, useState } from 'react'
import {
  COMMISSION_RATE,
  ORDER_STATUS_LABEL,
  type Money,
  type OrderEvent,
} from '../domain/models'
import { commissionSplit, formatMoney, isQuoteExpired } from '../domain/rules'
import { useDemo } from '../state/DemoContext'
import { CreatorMini, InfoNote, Modal, StatusPill } from '../components/Cards'
import { Icon } from '../components/Icon'

const steps = [
  'Solicitud',
  'Cotización',
  'Aceptación',
  'Pendiente de pago',
  'Pago simulado',
  'En proceso',
  'Completado',
]

function stageIndex(status?: string, hasQuote?: boolean): number {
  if (!hasQuote) return 0
  switch (status) {
    case 'payment_pending':
      return 3
    case 'paid':
      return 4
    case 'in_progress':
      return 5
    case 'completed':
      return 6
    case 'accepted':
    case 'quoted':
      return 2
    default:
      return 1
  }
}

function eventIcon(type: OrderEvent['type']) {
  if (type.startsWith('payment')) return 'wallet' as const
  if (type.startsWith('quote')) return 'file' as const
  if (type === 'order.completed') return 'check' as const
  if (type === 'order.in_progress') return 'brush' as const
  return 'package' as const
}

function actorLabel(actor: OrderEvent['actor']) {
  return actor === 'buyer' ? 'Comprador' : actor === 'creator' ? 'Creador' : actor === 'admin' ? 'Equipo' : 'Sistema'
}

function dateLabel(value: string, withTime = false) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

function PaymentSummary({ amount }: { amount: Money }) {
  const split = commissionSplit(amount)
  return (
    <div className="payment-breakdown">
      <div>
        <span>Valor base</span>
        <strong>{formatMoney(amount)}</strong>
      </div>
      <div>
        <span>Comisión Furrify ({Math.round(COMMISSION_RATE * 100)}%)</span>
        <strong>{formatMoney(split.commission)}</strong>
      </div>
      <div className="payment-net">
        <span>Importe para el creador</span>
        <strong>{formatMoney(split.creatorNet)}</strong>
      </div>
      <p>
        Antes de otros cargos e impuestos. Cálculo ilustrativo del modelo propuesto; no es una
        política aprobada.
      </p>
    </div>
  )
}

export function CommissionDetail({ requestId }: { requestId: string }) {
  const { state, creators, service, notify } = useDemo()
  const request = state.requests.find((item) => item.id === requestId)
  const creator = request ? creators.find((item) => item.id === request.creatorId) : undefined
  const quote = useMemo(
    () =>
      state.quotes
        .filter((item) => item.requestId === requestId)
        .sort((a, b) => b.revision - a.revision)[0],
    [state.quotes, requestId],
  )
  const order = state.orders.find((item) => item.requestId === requestId)
  const payment = order ? state.payments.find((item) => item.orderId === order.id) : undefined
  const events = state.events
    .filter((event) => event.requestId === requestId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const [acceptOpen, setAcceptOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [payChecked, setPayChecked] = useState(false)
  const [paying, setPaying] = useState(false)
  const [quoteError, setQuoteError] = useState('')

  if (!request || !creator)
    return (
      <div className="page narrow-page">
        <div className="empty-state">
          <h2>Expediente no disponible</h2>
          <p>La solicitud no existe en esta demostración.</p>
          <a className="button lime" href="#/explore">
            Volver a explorar
          </a>
        </div>
      </div>
    )

  const status = order?.status ?? request.status
  const statusLabel = order ? ORDER_STATUS_LABEL[order.status] : request.status === 'submitted' ? 'Solicitud enviada' : request.status === 'quoted' ? 'Cotización recibida' : request.status === 'rejected' ? 'Cotización rechazada' : 'En revisión'
  const current = stageIndex(order?.status ?? (quote ? 'quoted' : 'submitted'), Boolean(quote))
  const total = order?.amount ?? quote?.amount ?? request.budget
  const expired = quote ? isQuoteExpired(quote) : false
  const canDecide = state.role === 'buyer' && quote && !order && quote.status === 'issued'
  const backHref =
    state.role === 'creator' ? '#/studio' : state.role === 'admin' ? '#/admin' : '#/orders'
  const backLabel =
    state.role === 'creator' ? 'Mi estudio' : state.role === 'admin' ? 'Panel admin' : 'Mis encargos'
  const progress = [
    { title: 'Brief y referencias', copy: 'Paleta, silueta y detalles acordados.', image: creator.portfolio[0] },
    { title: 'Producción', copy: 'Materiales, patrón y construcción del encargo.', image: creator.portfolio[1] ?? creator.portfolio[0] },
    { title: 'Acabado y entrega', copy: 'Ajustes finales y preparación del envío.', image: creator.portfolio[2] ?? creator.portfolio[0] },
  ]
  const progressActive =
    order?.status === 'completed' ? 2 : order?.status === 'in_progress' ? 1 : order?.status === 'paid' ? 0 : -1

  function accept() {
    if (!quote) return
    try {
      service.acceptQuote(quote.id)
      setQuoteError('')
      setAcceptOpen(false)
      notify('Cotización aceptada. El expediente quedó creado y el pago está pendiente.', 'success')
    } catch (error) {
      setQuoteError(error instanceof Error ? error.message : 'No pudimos aceptar la cotización.')
    }
  }

  function reject() {
    if (!quote) return
    try {
      service.rejectQuote(quote.id)
      setRejectOpen(false)
      notify('Cotización rechazada. Puedes pedir una nueva revisión.', 'info')
    } catch (error) {
      setQuoteError(error instanceof Error ? error.message : 'No pudimos rechazar la cotización.')
    }
  }

  function pay() {
    if (!order || !payChecked || paying) return
    setPaying(true)
    window.setTimeout(() => {
      try {
        service.simulatePayment(order.id)
        setPayOpen(false)
        setPaying(false)
        setPayChecked(false)
        notify('Pago simulado confirmado. El encargo pasó a producción.', 'success')
      } catch (error) {
        setPaying(false)
        notify(error instanceof Error ? error.message : 'No pudimos simular el pago.', 'error')
      }
    }, 550)
  }

  return (
    <div className="page commission-page">
      <a className="back-link" href={backHref}>
        <Icon name="back" size={16} />
        {backLabel}
      </a>

      <header className="commission-header">
        <div>
          <div className="commission-badges">
            <StatusPill status={status} label={statusLabel} />
            <span className="folio">Folio {request.id}</span>
            {order && <span className="soft-badge">Expediente activo</span>}
          </div>
          <h1>{request.title}</h1>
          <p>
            {creator.name} · {request.productType} · Creado el {dateLabel(request.createdAt)}
          </p>
        </div>
        <div className="commission-header-actions">
          <a className="button ghost" href={`#/creator/${creator.id}`}>
            <Icon name="eye" size={15} />
            Ver perfil
          </a>
          {order ? (
            <a className="button ghost" href="#/orders">
              <Icon name="file" size={15} />
              Todos mis encargos
            </a>
          ) : (
            <button
              type="button"
              className="button outline"
              onClick={() => {
                service.setActingCreator(creator.id)
                service.setRole('creator')
                notify(`Vista de creador: ${creator.name}.`, 'info')
                location.hash = '#/studio'
              }}
            >
              <Icon name="brush" size={15} />
              Cotizar como creador
            </button>
          )}
        </div>
      </header>

      <section className="state-machine" aria-label="Estado del encargo">
        <div className="state-machine-head">
          <div>
            <span className="eyebrow">Recorrido demostrativo</span>
            <p>Máquina de estados del prototipo, no una política definitiva del producto.</p>
          </div>
          <span className="state-current">Paso {Math.min(current + 1, steps.length)} de {steps.length}</span>
        </div>
        <ol className="stepper">
          {steps.map((step, index) => (
            <li
              key={step}
              className={index < current ? 'done' : index === current ? 'current' : 'pending'}
            >
              <span className="step-dot">
                {index < current ? <Icon name="check" size={12} /> : index + 1}
              </span>
              <span className="step-label">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="commission-layout">
        <div className="commission-main">
          {quote && !order && (
            <section className={`quote-card ${expired ? 'expired' : ''}`}>
              <div className="quote-head">
                <div>
                  <span className="eyebrow">Cotización · revisión {quote.revision}</span>
                  <h2>{formatMoney(quote.amount)}</h2>
                  <p>Emitida el {dateLabel(quote.createdAt)} · Válida hasta {dateLabel(quote.validUntil)}</p>
                </div>
                <StatusPill
                  status={quote.status}
                  label={
                    quote.status === 'rejected'
                      ? 'Rechazada'
                      : expired
                        ? 'Vencida'
                        : quote.status === 'accepted'
                          ? 'Aceptada'
                          : 'Emitida'
                  }
                />
              </div>
              {expired && quote.status === 'issued' && (
                <InfoNote tone="warn">
                  Esta cotización venció el {dateLabel(quote.validUntil)}. Pide al creador una nueva
                  revisión antes de aceptar.
                </InfoNote>
              )}
              {quoteError && (
                <p className="inline-error" role="alert">
                  <Icon name="alert" size={15} /> {quoteError}
                </p>
              )}
              <div className="quote-grid">
                <div>
                  <span>Alcance</span>
                  <p>{quote.scope}</p>
                </div>
                <div>
                  <span>Plazo</span>
                  <p>{quote.leadTimeDays} días</p>
                </div>
                <div>
                  <span>Revisiones</span>
                  <p>{quote.revisions} incluidas</p>
                </div>
                <div>
                  <span>Términos</span>
                  <p>{quote.terms}</p>
                </div>
              </div>
              <div className="quote-actions">
                {canDecide && !expired && (
                  <>
                    <button type="button" className="button lime" onClick={() => setAcceptOpen(true)}>
                      <Icon name="check" size={16} />
                      Aceptar cotización
                    </button>
                    <button type="button" className="button ghost" onClick={() => setRejectOpen(true)}>
                      Rechazar
                    </button>
                  </>
                )}
                {!canDecide && quote.status === 'issued' && !expired && (
                  <InfoNote>
                    Cambia al rol comprador para aceptar o rechazar esta cotización.
                  </InfoNote>
                )}
                <span className="quote-footnote">
                  Aceptar crea un expediente con los términos congelados. Aún no se cobra nada.
                </span>
              </div>
            </section>
          )}

          {!quote && (
            <section className="waiting-card">
              <span className="waiting-icon">
                <Icon name="clock" size={24} />
              </span>
              <div>
                <span className="eyebrow">Solicitud enviada</span>
                <h2>Esperando cotización del creador</h2>
                <p>
                  {creator.name} revisará el brief y responderá con alcance, precio, plazo y
                  condiciones. Mientras tanto puedes revisar los detalles de tu solicitud.
                </p>
              </div>
              <button
                type="button"
                className="button outline"
                onClick={() => {
                  service.setActingCreator(creator.id)
                  service.setRole('creator')
                  notify(`Ahora puedes cotizar como ${creator.name}.`, 'info')
                  location.hash = '#/studio'
                }}
              >
                Abrir panel del creador <Icon name="arrow" size={16} />
              </button>
            </section>
          )}

          <section className="detail-card">
            <div className="card-section-head">
              <div>
                <span className="eyebrow">Solicitud original</span>
                <h2>El brief que inició todo</h2>
              </div>
              <span className="muted-note">Guardado en este navegador</span>
            </div>
            <p className="long-copy">{request.description}</p>
            <div className="reference-gallery">
              {request.references.map((reference) => (
                <figure key={reference.id}>
                  {reference.image ? (
                    <img src={reference.image} alt={reference.note} />
                  ) : (
                    <span className="reference-placeholder">
                      <Icon name="image" size={20} />
                    </span>
                  )}
                  <figcaption>{reference.title}</figcaption>
                </figure>
              ))}
            </div>
            <dl className="detail-grid">
              <div>
                <dt>Categoría</dt>
                <dd>{request.category === 'fursuit' ? 'Fursuits y accesorios' : request.category === 'cosplay' ? 'Cosplay y vestuario' : 'Ilustración y arte digital'}</dd>
              </div>
              <div>
                <dt>Tipo de producto</dt>
                <dd>{request.productType}</dd>
              </div>
              <div>
                <dt>Presupuesto declarado</dt>
                <dd>{formatMoney(request.budget)}</dd>
              </div>
              <div>
                <dt>Fecha deseada</dt>
                <dd>{dateLabel(request.deadline)}</dd>
              </div>
              <div>
                <dt>País e idioma</dt>
                <dd>{request.country} · {request.language}</dd>
              </div>
              <div>
                <dt>Mayoría de edad</dt>
                <dd>{request.adultConfirmed ? 'Declarada por el comprador' : 'No declarada'}</dd>
              </div>
            </dl>
          </section>

          {order && (
            <>
              <section className="detail-card">
                <div className="card-section-head">
                  <div>
                    <span className="eyebrow">Términos aceptados</span>
                    <h2>Cotización congelada</h2>
                  </div>
                  <StatusPill status="accepted" label="Aceptada" />
                </div>
                {quote && (
                  <div className="accepted-quote">
                    <div className="accepted-amount">
                      <small>Precio total del encargo</small>
                      <strong>{formatMoney(order.amount)}</strong>
                    </div>
                    <div className="accepted-meta">
                      <span>{quote.leadTimeDays} días de plazo</span>
                      <span>{quote.revisions} revisiones</span>
                      <span>Revisión {quote.revision}</span>
                    </div>
                    <div className="accepted-terms">
                      <div>
                        <span>Alcance</span>
                        <p>{quote.scope}</p>
                      </div>
                      <div>
                        <span>Condiciones</span>
                        <p>{quote.terms}</p>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              <section className="detail-card">
                <div className="card-section-head">
                  <div>
                    <span className="eyebrow">Avances ilustrativos</span>
                    <h2>Seguimiento del trabajo</h2>
                  </div>
                  <span className="soft-badge">Contenido de ejemplo</span>
                </div>
                <div className="progress-grid">
                  {progress.map((item, index) => {
                    const stateClass =
                      index < progressActive || order.status === 'completed'
                        ? 'complete'
                        : index === progressActive
                          ? 'active'
                          : 'pending'
                    return (
                      <article className={`progress-card ${stateClass}`} key={item.title}>
                        <div className="progress-image">
                          {item.image && <img src={item.image.image} alt={item.image.alt} />}
                          <span className="progress-state">
                            {stateClass === 'complete' ? (
                              <><Icon name="check" size={12} /> Completado</>
                            ) : stateClass === 'active' ? (
                              <>En curso</>
                            ) : (
                              <>Pendiente</>
                            )}
                          </span>
                        </div>
                        <div>
                          <strong>{item.title}</strong>
                          <p>{item.copy}</p>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            </>
          )}

          <section className="detail-card">
            <div className="card-section-head">
              <div>
                <span className="eyebrow">Historial de cambios</span>
                <h2>Línea de tiempo</h2>
              </div>
              <span className="muted-note">{events.length} eventos</span>
            </div>
            {events.length ? (
              <ol className="timeline">
                {events.map((event) => (
                  <li key={event.id}>
                    <span className={`timeline-icon ${event.actor}`}>
                      <Icon name={eventIcon(event.type)} size={15} />
                    </span>
                    <div>
                      <div className="timeline-head">
                        <strong>{event.title}</strong>
                        <small>{dateLabel(event.createdAt, true)}</small>
                      </div>
                      <p>{event.detail}</p>
                      <span className="timeline-actor">{actorLabel(event.actor)}</span>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted-note">Aún no hay eventos registrados.</p>
            )}
          </section>
        </div>

        <aside className="commission-sidebar">
          <div className="summary-card">
            <span className="eyebrow">Resumen del encargo</span>
            <div className="summary-total">
              <small>{order ? 'Precio total' : 'Presupuesto / cotización'}</small>
              <strong>{formatMoney(total)}</strong>
              <span>{order ? ORDER_STATUS_LABEL[order.status] : 'Sin contrato todavía'}</span>
            </div>
            <div className="summary-rows">
              <div>
                <span>Comprador</span>
                <strong>{request.buyerName}</strong>
              </div>
              <div>
                <span>Creador</span>
                <strong>{creator.name}</strong>
              </div>
              <div>
                <span>Folio</span>
                <strong>{request.id}</strong>
              </div>
              <div>
                <span>Pago</span>
                <strong>
                  {payment ? 'Simulado · confirmado' : order ? 'Pendiente' : 'No iniciado'}
                </strong>
              </div>
            </div>

            {!order && quote?.status === 'issued' && !expired && state.role === 'buyer' && (
              <button type="button" className="button lime full" onClick={() => setAcceptOpen(true)}>
                Aceptar cotización <Icon name="arrow" size={16} />
              </button>
            )}
            {order && order.status === 'payment_pending' && state.role === 'buyer' && (
              <button type="button" className="button lime full" onClick={() => setPayOpen(true)}>
                <Icon name="card" size={16} />
                Simular pago
              </button>
            )}
            {order && (order.status === 'paid' || order.status === 'in_progress') && state.role === 'creator' && (
              <button
                type="button"
                className="button lime full"
                onClick={() => {
                  try {
                    service.advanceOrder(order.id)
                    notify(
                      order.status === 'in_progress'
                        ? 'Encargo marcado como completado.'
                        : 'Trabajo iniciado.',
                      'success',
                    )
                  } catch (error) {
                    notify(error instanceof Error ? error.message : 'No pudimos actualizar el encargo.', 'error')
                  }
                }}
              >
                <Icon name="check" size={16} />
                {order.status === 'in_progress' ? 'Marcar completado' : 'Iniciar trabajo'}
              </button>
            )}
            {order && order.status === 'completed' && (
              <div className="completed-note">
                <Icon name="check" size={16} />
                Encargo completado · {dateLabel(order.updatedAt)}
              </div>
            )}
            {!order && (
              <p className="summary-hint">
                La cotización aún no se ha aceptado. No existe una obligación de pago.
              </p>
            )}
            {order && (
              <button
                type="button"
                className="button ghost full"
                onClick={() => {
                  const text = `Furrify · ${order.folio}\n${request.title}\n${formatMoney(order.amount)}\nEstado: ${ORDER_STATUS_LABEL[order.status]}`
                  void navigator.clipboard?.writeText(text).then(
                    () => notify('Resumen copiado al portapapeles.', 'info'),
                    () => notify('No se pudo copiar el resumen.', 'error'),
                  )
                }}
              >
                <Icon name="file" size={15} />
                Copiar resumen
              </button>
            )}
          </div>

          <div className="side-card">
            <div className="side-card-head">
              <span className="eyebrow">Partes del encargo</span>
              <Icon name="user" size={16} />
            </div>
            <div className="party">
              <span className="party-avatar">AV</span>
              <div>
                <strong>{request.buyerName}</strong>
                <span>Comprador · {request.country}</span>
              </div>
            </div>
            <CreatorMini creator={creator} label="Creador" />
            <p className="muted-note">
              Identidades ficticias. No se comparten datos de contacto reales.
            </p>
          </div>

          <div className="side-card payment-card">
            <div className="side-card-head">
              <span className="eyebrow">Estado de pago</span>
              <Icon name="wallet" size={16} />
            </div>
            {payment ? (
              <>
                <div className="payment-status success">
                  <span className="pulse-dot" />
                  <div>
                    <strong>Pago simulado confirmado</strong>
                    <small>{dateLabel(payment.simulatedAt, true)}</small>
                  </div>
                </div>
                <div className="payment-reference">
                  <span>Referencia</span>
                  <code>{payment.reference}</code>
                </div>
                <InfoNote>No se procesó dinero real ni se solicitó una tarjeta.</InfoNote>
              </>
            ) : (
              <>
                <div className="payment-status pending">
                  <span className="pulse-dot" />
                  <div>
                    <strong>{order ? 'Pendiente de pago' : 'Sin obligación de pago'}</strong>
                    <small>{order ? 'Simulación disponible' : 'Primero acepta una cotización'}</small>
                  </div>
                </div>
                {order?.status === 'payment_pending' && state.role === 'buyer' && (
                  <button type="button" className="button outline full" onClick={() => setPayOpen(true)}>
                    Abrir simulación de pago
                  </button>
                )}
              </>
            )}
          </div>

          <div className="side-card commission-card">
            <div className="side-card-head">
              <span className="eyebrow">Modelo de comisión</span>
              <span className="soft-badge">Propuesta</span>
            </div>
            <PaymentSummary amount={total} />
            <div className="commission-example">
              <span>Ejemplo con 10,000 MXN</span>
              <p>
                Valor base 10,000 MXN · comisión 500 MXN · 9,500 MXN para el creador antes de otros
                cargos e impuestos.
              </p>
            </div>
          </div>

          <InfoNote tone="warn">
            Este expediente usa una máquina de estados de demostración. Las políticas de pago,
            cancelación y reembolso siguen pendientes de aprobación.
          </InfoNote>
        </aside>
      </div>

      {acceptOpen && quote && (
        <Modal title="Aceptar cotización" onClose={() => setAcceptOpen(false)}>
          <div className="modal-body">
            <p>
              Vas a aceptar la revisión <strong>{quote.revision}</strong> de {creator.name} por{' '}
              <strong>{formatMoney(quote.amount)}</strong>.
            </p>
            <div className="modal-summary">
              <div><span>Plazo</span><strong>{quote.leadTimeDays} días</strong></div>
              <div><span>Revisiones</span><strong>{quote.revisions}</strong></div>
              <div><span>Válida hasta</span><strong>{dateLabel(quote.validUntil)}</strong></div>
            </div>
            <p className="muted-note">{quote.scope}</p>
            <InfoNote>
              Se creará un expediente con estos términos congelados. El siguiente paso es una
              simulación de pago; no se cobrará dinero real.
            </InfoNote>
            {quoteError && <p className="inline-error" role="alert">{quoteError}</p>}
            <div className="modal-actions">
              <button type="button" className="button lime" onClick={accept}>
                Aceptar y crear expediente <Icon name="arrow" size={16} />
              </button>
              <button type="button" className="button ghost" onClick={() => setAcceptOpen(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {rejectOpen && quote && (
        <Modal title="Rechazar cotización" onClose={() => setRejectOpen(false)}>
          <div className="modal-body">
            <p>La cotización quedará marcada como rechazada y no se creará ningún encargo.</p>
            <p className="muted-note">
              El creador podrá enviar una nueva revisión si ambos siguen interesados.
            </p>
            {quoteError && <p className="inline-error" role="alert">{quoteError}</p>}
            <div className="modal-actions">
              <button type="button" className="button outline" onClick={reject}>
                Rechazar cotización
              </button>
              <button type="button" className="button ghost" onClick={() => setRejectOpen(false)}>
                Volver
              </button>
            </div>
          </div>
        </Modal>
      )}

      {payOpen && order && (
        <Modal title="Simulación de pago" onClose={() => (!paying ? setPayOpen(false) : undefined)}>
          <div className="modal-body">
            <div className="pay-hero">
              <span className="eyebrow">Importe a simular</span>
              <h2>{formatMoney(order.amount)}</h2>
              <p>Orden {order.folio} · {creator.name}</p>
            </div>
            <PaymentSummary amount={order.amount} />
            <label className="adult-check payment-consent">
              <input
                type="checkbox"
                checked={payChecked}
                onChange={(event) => setPayChecked(event.target.checked)}
              />
              <span className="checkbox-ui">
                <Icon name="check" size={14} />
              </span>
              <span>
                <strong>Entiendo que este pago es una simulación.</strong>
                <small>No se procesará dinero real ni se solicitarán datos de tarjeta.</small>
              </span>
            </label>
            <InfoNote tone="warn">
              Al confirmar, el encargo pasa a «En proceso» y se registra un evento en el historial.
              Los clics repetidos no generan pagos duplicados.
            </InfoNote>
            <div className="modal-actions">
              <button
                type="button"
                className="button lime"
                disabled={!payChecked || paying}
                onClick={pay}
              >
                {paying ? 'Simulando pago…' : 'Confirmar pago simulado'}
                {!paying && <Icon name="card" size={16} />}
              </button>
              <button
                type="button"
                className="button ghost"
                disabled={paying}
                onClick={() => setPayOpen(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
