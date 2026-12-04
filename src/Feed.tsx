import { useState } from 'react'
import { filterWorkshops, type Category, type Workshop } from './workshops'
import { Icon } from './Icons'

export type SaveProps = { saved: string[]; onSave: (id: string) => void }
export function Availability({ available }: { available: boolean }) {
  return (
    <span className={'availability ' + (available ? 'open' : 'closed')}>
      <i />
      {available ? 'Agenda abierta' : 'Agenda cerrada'}
    </span>
  )
}
export function SaveButton({ workshop, saved, onSave }: SaveProps & { workshop: Workshop }) {
  const active = saved.includes(workshop.id)
  return (
    <button
      type="button"
      className={'save ' + (active ? 'active' : '')}
      aria-pressed={active}
      aria-label={'Guardar ' + workshop.name}
      onClick={() => onSave(workshop.id)}
    >
      <Icon name="heart" />
    </button>
  )
}
export function Cards({ workshops, ...save }: SaveProps & { workshops: Workshop[] }) {
  return (
    <div className="cards">
      {workshops.map((w) => (
        <article className="card" key={w.id}>
          <a className="cardLink" href={'#taller/' + w.id} aria-label={'Ver perfil de ' + w.name}>
            <div className={'photo tone-' + w.id}>
              {w.work && <img src={w.work.image} alt={w.work.alt} />}
            </div>
            <div className="cardBody">
              <Availability available={w.available} />
              <h3>{w.name}</h3>
              <span className="place">
                <Icon name="pin" />
                {w.city}, {w.country}
              </span>
              <div className="tags">
                {[w.category, ...w.tags.slice(0, 1)].map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
          </a>
          <SaveButton workshop={w} {...save} />
        </article>
      ))}
    </div>
  )
}
export function Feed({ workshops, ...save }: SaveProps & { workshops: Workshop[] }) {
  const [category, setCategory] = useState<Category | 'Todos'>('Todos')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const featured = workshops.find((w) => w.id === 'bruma')
  const matches = filterWorkshops(workshops, category, query, open)
  return (
    <>
      {featured && (
        <section className="hero">
          <div className="heroText">
            <div className="featuredLabel">
              <Icon name="sparkle" />
              Taller destacado
            </div>
            <h1>{featured.name}</h1>
            <p>{featured.description}</p>
            <a className="button lime" href={'#taller/' + featured.id}>
              Conocer el taller <Icon name="arrow" />
            </a>
          </div>
          {featured.work && (
            <div className="heroImage">
              <img src={featured.work.image} alt={featured.work.alt} />
              <span className="caption">{featured.work.title}</span>
            </div>
          )}
        </section>
      )}
      <section className="directory">
        <div className="sectionHead">
          <div>
            <h2>Explorar talleres</h2>
            <p>Encuentra quién puede dar forma a tu personaje.</p>
          </div>
          <label className="search">
            <Icon name="search" />
            <input
              type="search"
              aria-label="Buscar talleres"
              placeholder="Buscar taller o ciudad"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="filters">
          <div role="group" aria-label="Especialidad" className="chips">
            {(['Todos', 'Cabezas', 'Fursuits', 'Accesorios'] as const).map((c) => (
              <button
                key={c}
                className={category === c ? 'selected' : ''}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <label className="toggle">
            <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />
            <span aria-hidden="true" />
            Agenda abierta
          </label>
        </div>
        <p className="sr" role="status">
          {matches.length} talleres encontrados
        </p>
        {matches.length ? (
          <Cards workshops={matches} {...save} />
        ) : (
          <div className="empty">
            <h3>Sin talleres para esta búsqueda</h3>
            <p>Prueba otra ciudad o especialidad.</p>
            <button
              onClick={() => {
                setQuery('')
                setCategory('Todos')
                setOpen(false)
              }}
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </section>
    </>
  )
}
export function Profile({ workshop: w, ...save }: SaveProps & { workshop: Workshop }) {
  return (
    <>
      <a className="back" href="#explorar">
        <Icon name="back" />
        Explorar talleres
      </a>
      <section className="profile sheet">
        <div className={'profilePhoto tone-' + w.id}>
          {w.work && <img src={w.work.image} alt={w.work.alt} />}
        </div>
        <div className="profileInfo">
          <Availability available={w.available} />
          <h1>{w.name}</h1>
          <span className="place">
            <Icon name="pin" />
            {w.city}, {w.country}
          </span>
          <p>{w.description}</p>
          <div className="tags">
            {[w.category, ...w.tags].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          {w.work && (
            <p className="workTitle">
              Obra del portafolio · <strong>{w.work.title}</strong>
            </p>
          )}
          <div className="actions">
            {w.available && (
              <a className="button primary" href={'#nueva/' + w.id}>
                Preparar solicitud <Icon name="arrow" />
              </a>
            )}
            <button
              className="button outline"
              onClick={() => save.onSave(w.id)}
              aria-pressed={save.saved.includes(w.id)}
            >
              <Icon name="heart" />
              {save.saved.includes(w.id) ? 'Guardado' : 'Guardar taller'}
            </button>
          </div>
        </div>
      </section>
    </>
  )
}
