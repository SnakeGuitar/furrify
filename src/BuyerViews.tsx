import { useState, type FormEvent } from 'react'
import { type Brief, type BuyerRequest, sampleRequest } from './buyer'
import { Cards, type SaveProps } from './Feed'
import { Icon } from './Icons'
import type { Workshop } from './workshops'

const ready = (r: BuyerRequest) => r.id === sampleRequest.id
function Status({ request }: { request: BuyerRequest }) {
  return (
    <span className={'status ' + (ready(request) ? 'ready' : '')}>
      {ready(request) ? 'Selección lista' : 'Pendiente de revisión'}
    </span>
  )
}
export function Panel({
  workshops,
  requests,
  ...save
}: SaveProps & { workshops: Workshop[]; requests: BuyerRequest[] }) {
  const favorites = workshops.filter((w) => save.saved.includes(w.id))
  return (
    <>
      <div className="pageTitle">
        <h1>Mi panel</h1>
        <p>Tus solicitudes, selecciones y talleres guardados.</p>
      </div>
      <div className="stats">
        {[
          [requests.length, 'Solicitudes', 'file'],
          [requests.filter(ready).length, 'Selecciones listas', 'sparkle'],
          [favorites.length, 'Talleres guardados', 'heart'],
        ].map(([n, label, icon]) => (
          <div key={label}>
            <span className="statIcon">
              <Icon name={icon as 'file' | 'sparkle' | 'heart'} />
            </span>
            <div>
              <b>{n}</b>
              <span>{label}</span>
            </div>
          </div>
        ))}
      </div>
      <section>
        <div className="sectionHead">
          <h2>Mis solicitudes</h2>
          <a className="link" href="#consulta">
            Consultar por código <Icon name="arrow" />
          </a>
        </div>
        <div className="requestList">
          {requests.map((r) => (
            <a key={r.id} href={'#solicitud/' + r.id}>
              <div>
                <b>{r.title}</b>
                <small>
                  {r.product} ·{' '}
                  {ready(r) ? 'Ejemplo FUR-101' : new Date(r.created).toLocaleDateString('es-MX')}
                </small>
              </div>
              <Status request={r} />
              <Icon name="arrow" />
            </a>
          ))}
        </div>
      </section>
      <section className="savedSection">
        <div className="sectionHead">
          <h2>Talleres guardados</h2>
          <a className="link" href="#explorar">
            Explorar <Icon name="arrow" />
          </a>
        </div>
        {favorites.length ? (
          <Cards workshops={favorites} {...save} />
        ) : (
          <div className="empty">
            <Icon name="heart" />
            <h3>Tu lista empieza en el feed</h3>
            <p>Guarda los talleres que te interesan pulsando el corazón de su tarjeta.</p>
            <a className="link" href="#explorar">
              Explorar talleres <Icon name="arrow" />
            </a>
          </div>
        )}
      </section>
    </>
  )
}
export function RequestForm({
  preferred,
  onCreate,
}: {
  preferred?: Workshop
  onCreate: (brief: Brief) => void
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    for (const input of Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[type=text], textarea'),
    )) {
      if (!input.value.trim()) {
        input.setCustomValidity('Escribe algún texto.')
        input.reportValidity()
        return
      }
    }
    const data = new FormData(form)
    const value = (name: string) => String(data.get(name) ?? '').trim()
    onCreate({
      title: value('title'),
      product: value('product'),
      reference: value('reference'),
      budget: value('budget'),
      currency: value('currency'),
      country: value('country'),
      language: value('language'),
      deadline: value('deadline'),
      preferred: preferred?.id ?? '',
    })
  }
  return (
    <>
      <a className="back" href={preferred ? '#taller/' + preferred.id : '#panel'}>
        <Icon name="back" />
        {preferred ? 'Volver al taller' : 'Mi panel'}
      </a>
      <div className="formWrap sheet">
        <h1>Nueva solicitud</h1>
        <p>
          Describe un encargo ficticio. Los datos se guardan en este perfil de navegador. La prueba no se
          envía al taller.
        </p>
        {preferred && (
          <p className="preference">
            Taller de interés · <strong>{preferred.name}</strong>
          </p>
        )}
        <form
          className="brief"
          onSubmit={submit}
          onInput={(event) => {
            const target = event.target
            if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)
              target.setCustomValidity('')
          }}
        >
          <label className="wide">
            Nombre del proyecto
            <input
              name="title"
              type="text"
              required
              maxLength={90}
              placeholder="Por ejemplo, mi primer lobo"
            />
          </label>
          <label>
            Producto
            <select
              name="product"
              defaultValue={
                preferred?.category === 'Accesorios'
                  ? 'Accesorios'
                  : preferred?.category === 'Fursuits'
                    ? 'Fursuit completo'
                    : 'Cabeza de fursuit'
              }
            >
              <option>Cabeza de fursuit</option>
              <option>Fursuit completo</option>
              <option>Fursuit parcial</option>
              <option>Accesorios</option>
            </select>
          </label>
          <label>
            Fecha deseada
            <input type="date" name="deadline" required />
          </label>
          <label>
            Presupuesto estimado
            <input name="budget" type="number" step="0.01" min="0.01" required placeholder="15000" />
          </label>
          <label>
            Moneda
            <select name="currency">
              <option>MXN</option>
              <option>EUR</option>
              <option>USD</option>
              <option>ARS</option>
            </select>
          </label>
          <label>
            País
            <input type="text" name="country" maxLength={60} required placeholder="México" />
          </label>
          <label>
            Idioma
            <input type="text" name="language" maxLength={60} required defaultValue="Español" />
          </label>
          <label className="wide">
            Descripción o referencia
            <textarea
              name="reference"
              required
              rows={3}
              maxLength={1200}
              placeholder="Especie, colores y detalles de tu personaje…"
            />
          </label>
          <label className="adult wide">
            <input type="checkbox" required />
            Declaro que tengo 18 años o más.
          </label>
          <div className="actions wide">
            <button className="button primary">
              Crear solicitud de prueba <Icon name="arrow" />
            </button>
            <a className="link" href="#panel">
              Cancelar
            </a>
          </div>
        </form>
      </div>
    </>
  )
}
export function RequestDetail({
  request: r,
  preferred,
  selection,
}: {
  request: BuyerRequest
  preferred?: Workshop
  selection: React.ReactNode
}) {
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <a href="#panel" className="back">
        <Icon name="back" />
        Mi panel
      </a>
      <section className="sheet detail">
        <Status request={r} />
        <h1>{r.title}</h1>
        <p>
          {ready(r)
            ? 'El equipo preparó dos recomendaciones para este proyecto de ejemplo.'
            : 'La solicitud quedó registrada en este navegador. Está pendiente de revisión y todavía no tiene una selección.'}
        </p>
        <dl>
          {[
            ['Producto', r.product],
            ['Presupuesto', r.budget + ' ' + r.currency],
            ['País e idioma', r.country + ' · ' + r.language],
            ['Fecha deseada', r.deadline || 'Flexible'],
            ...(preferred ? [['Taller de interés', preferred.name]] : []),
          ].map(([key, val]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{val}</dd>
            </div>
          ))}
        </dl>
        <h3>Descripción o referencia</h3>
        <p>{r.reference}</p>
        {ready(r) && (
          <button
            className="button primary"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Ocultar selección' : 'Ver selección'} <Icon name="arrow" />
          </button>
        )}
        {expanded && selection}
      </section>
    </>
  )
}
