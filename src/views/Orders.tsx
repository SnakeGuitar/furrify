import { useMemo, useState } from 'react'
import { DEMO_BUYER, ORDER_STATUS_LABEL, type OrderStatus } from '../domain/models'
import { formatMoney } from '../domain/rules'
import { useDemo } from '../state/DemoContext'
import { EmptyState, StatCard, StatusPill } from '../components/Cards'
import { Icon } from '../components/Icon'

type Filter = 'all' | 'active' | 'completed'

export function Orders() {
  const { state, creators, notify, service } = useDemo()
  const [filter, setFilter] = useState<Filter>('all')
  const requests = state.requests.filter((request) => request.buyerId === DEMO_BUYER.id)
  const saved = creators.filter((creator) => state.savedCreatorIds.includes(creator.id))

  const rows = useMemo(
    () =>
      requests
        .map((request) => {
          const order = state.orders.find((item) => item.requestId === request.id)
          const quote = state.quotes.find((item) => item.requestId === request.id)
          return { request, order, quote }
        })
        .sort((a, b) => b.request.createdAt.localeCompare(a.request.createdAt)),
    [requests, state.orders, state.quotes],
  )

  const visible = rows.filter(({ order }) => {
    if (filter === 'all') return true
    if (filter === 'completed') return order?.status === 'completed'
    return order ? order.status !== 'completed' && order.status !== 'cancelled' : true
  })

  const active = rows.filter(
    ({ order }) => order && order.status !== 'completed' && order.status !== 'cancelled',
  ).length
  const completed = rows.filter(({ order }) => order?.status === 'completed').length
  const simulatedTotal = state.payments
    .filter((payment) =>
      state.orders.some(
        (order) => order.id === payment.orderId && order.buyerId === DEMO_BUYER.id,
      ),
    )
    .reduce(
      (total, payment) => total + (payment.amount.currency === 'MXN' ? payment.amount.amount : 0),
      0,
    )
  const mixedCurrency = state.payments.some((payment) => payment.amount.currency !== 'MXN')

  return (
    <div className="page">
      <header className="page-header split-header">
        <div>
          <span className="eyebrow">Comprador</span>
          <h1>Mis encargos</h1>
          <p>Solicitudes, cotizaciones y expedientes de {DEMO_BUYER.name}, un comprador ficticio.</p>
        </div>
        <a className="button lime" href="#/explore">
          <Icon name="plus" size={16} />
          Nueva solicitud
        </a>
      </header>

      <div className="stats-grid four">
        <StatCard value={active} label="Encargos activos" icon="package" />
        <StatCard value={completed} label="Completados" icon="check" />
        <StatCard
          value={`$${simulatedTotal.toLocaleString('es-MX')}${mixedCurrency ? '+' : ''}`}
          label="Pagos simulados MXN"
          icon="wallet"
          hint={mixedCurrency ? 'Incluye registros en otras monedas sin convertir' : 'Solo registros ficticios'}
        />
        <StatCard value={saved.length} label="Perfiles guardados" icon="heart" />
      </div>

      <div className="list-toolbar">
        <div className="segmented" role="group" aria-label="Filtrar encargos">
          {(
            [
              ['all', 'Todos'],
              ['active', 'Activos'],
              ['completed', 'Completados'],
            ] as [Filter, string][]
          ).map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={filter === key ? 'selected' : ''}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <a className="link-button" href="#/lookup">
          <Icon name="file" size={15} />
          Consultar por código
        </a>
      </div>

      {visible.length ? (
        <div className="order-grid">
          {visible.map(({ request, order, quote }) => {
            const creator = creators.find((item) => item.id === request.creatorId)
            const amount = order?.amount ?? quote?.amount ?? request.budget
            const status = (order?.status ?? request.status) as OrderStatus | string
            const statusLabel = order
              ? ORDER_STATUS_LABEL[order.status]
              : request.status === 'submitted'
                ? 'Solicitud enviada'
                : request.status === 'quoted'
                  ? 'Cotización recibida'
                  : request.status === 'rejected'
                    ? 'Cotización rechazada'
                    : 'En revisión'
            return (
              <a className="order-card" key={request.id} href={`#/commission/${request.id}`}>
                <div className="order-card-media">
                  {creator?.portfolio[0] && (
                    <img src={creator.portfolio[0].image} alt={creator.portfolio[0].alt} loading="lazy" />
                  )}
                  <div className="order-card-shade" />
                  <div className="order-card-top">
                    <StatusPill status={status} label={statusLabel} />
                    <span className="folio">{request.id}</span>
                  </div>
                  <div className="order-card-bottom">
                    <span>{request.productType}</span>
                    <strong>{request.title}</strong>
                  </div>
                </div>
                <div className="order-card-body">
                  <div className="order-card-creator">
                    <span>{creator?.name}</span>
                    <small>
                      {request.deadline
                        ? `Entrega deseada · ${new Date(request.deadline).toLocaleDateString('es-MX', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}`
                        : 'Fecha flexible'}
                    </small>
                  </div>
                  <div className="order-card-total">
                    <small>{order ? 'Total acordado' : 'Presupuesto'}</small>
                    <strong>{formatMoney(amount)}</strong>
                  </div>
                  <span className="card-arrow">
                    <Icon name="arrow" size={16} />
                  </span>
                </div>
              </a>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon="package"
          title={filter === 'completed' ? 'Todavía no hay encargos completados' : 'No hay encargos en esta vista'}
          action={
            <a className="button outline" href="#/explore">
              Explorar creadores
            </a>
          }
        >
          {filter === 'completed'
            ? 'Cuando un encargo llegue al final del recorrido aparecerá aquí.'
            : 'Envía una solicitud a un creador para empezar el recorrido.'}
        </EmptyState>
      )}

      <section className="saved-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Lista de deseos</span>
            <h2>Perfiles guardados</h2>
          </div>
          <a className="link-button" href="#/explore">
            Explorar más <Icon name="arrow" size={14} />
          </a>
        </div>
        {saved.length ? (
          <div className="saved-grid">
            {saved.map((creator) => (
              <div className="saved-item" key={creator.id}>
                <a href={`#/creator/${creator.id}`}>
                  <img src={creator.portfolio[0].image} alt={creator.portfolio[0].alt} />
                  <div>
                    <strong>{creator.name}</strong>
                    <span>{creator.specialty}</span>
                  </div>
                </a>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Quitar ${creator.name} de guardados`}
                  onClick={() => {
                    service.toggleSaved(creator.id)
                    notify('Perfil quitado de guardados.', 'info')
                  }}
                >
                  <Icon name="close" size={15} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="heart" title="Aún no guardaste perfiles">
            Usa el corazón de una tarjeta para comparar creadores más tarde.
          </EmptyState>
        )}
      </section>

      <section className="lookup-callout">
        <div>
          <span className="eyebrow">Consulta manual</span>
          <h2>¿Tienes un código FUR?</h2>
          <p>
            Recupera una selección de ejemplo con los códigos <code>FUR-101</code>, <code>FUR-000</code> o{' '}
            <code>FUR-503</code>.
          </p>
        </div>
        <a className="button outline" href="#/lookup">
          Abrir consulta <Icon name="arrow" size={16} />
        </a>
      </section>
    </div>
  )
}
