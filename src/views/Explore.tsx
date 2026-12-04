import { useMemo, useRef, useState } from 'react'
import { CATEGORY_LABEL, type Category } from '../domain/models'
import { filterCreators, formatMoney } from '../domain/rules'
import { useDemo } from '../state/DemoContext'
import { CreatorCard, EmptyState } from '../components/Cards'
import { Icon } from '../components/Icon'

const categories: { key: Category; image: string; copy: string }[] = [
  {
    key: 'fursuit',
    image: '/imagenes/lumbre-canido.jpeg',
    copy: 'Trajes, parciales, cabezas, patas y accesorios.',
  },
  {
    key: 'cosplay',
    image: '/imagenes/kitsune-verde.jpeg',
    copy: 'Vestuario, personajes, máscaras y utilería.',
  },
  {
    key: 'illustration',
    image: '/imagenes/tinta-diner.jpeg',
    copy: 'Escenas, retratos, reference sheets y arte digital.',
  },
]

export function Explore() {
  const { creators, state, service, notify } = useDemo()
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [budget, setBudget] = useState('any')
  const [openOnly, setOpenOnly] = useState(false)
  const catalog = useRef<HTMLElement>(null)
  const featured = creators.find((creator) => creator.id === 'bruma')!

  const filtered = useMemo(
    () => filterCreators(creators, { category, query, budget, openOnly }),
    [creators, category, query, budget, openOnly],
  )

  const resetFilters = () => {
    setCategory('all')
    setQuery('')
    setBudget('any')
    setOpenOnly(false)
  }

  const pickCategory = (key: Category) => {
    setCategory(key)
    catalog.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="page explore-page">
      <section className="market-hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="live-dot" />
            Marketplace de encargos personalizados
          </span>
          <h1>
            Tu próximo personaje empieza con <em>la persona correcta.</em>
          </h1>
          <p className="hero-lede">
            Encuentra creadores independientes de fursuits, cosplay e ilustración. Compara estilos,
            disponibilidad y presupuestos antes de encargar.
          </p>
          <label className="hero-search">
            <Icon name="search" size={19} />
            <input
              type="search"
              aria-label="Buscar creadores"
              placeholder="Busca por estilo, especialidad o país"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                catalog.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            />
            {query && (
              <button type="button" aria-label="Limpiar búsqueda" onClick={() => setQuery('')}>
                <Icon name="close" size={15} />
              </button>
            )}
          </label>
          <div className="hero-stats">
            <div>
              <b>{creators.length}</b>
              <span>creadores ficticios</span>
            </div>
            <div>
              <b>3</b>
              <span>categorías de encargo</span>
            </div>
            <div>
              <b>5%</b>
              <span>comisión simulada</span>
            </div>
          </div>
        </div>
        <a className="hero-feature" href={`#/creator/${featured.id}`}>
          <img src={featured.portfolio[0].image} alt={featured.portfolio[0].alt} />
          <div className="hero-feature-overlay">
            <span className="feature-label">
              <Icon name="sparkle" size={13} /> Estudio destacado
            </span>
            <div className="hero-feature-info">
              <div>
                <h2>{featured.name}</h2>
                <p>{featured.tagline}</p>
              </div>
              <span className="feature-arrow">
                <Icon name="arrow" size={18} />
              </span>
            </div>
            <div className="hero-feature-meta">
              <span>
                <Icon name="pin" size={13} />
                {featured.city}
              </span>
              <span>Desde {formatMoney(featured.startingPrice)}</span>
            </div>
          </div>
        </a>
      </section>

      <section className="category-rail" aria-label="Categorías">
        {categories.map((item) => {
          const count = creators.filter((creator) => creator.categories.includes(item.key)).length
          return (
            <button
              key={item.key}
              type="button"
              className={'category-tile ' + (category === item.key ? 'active' : '')}
              onClick={() => pickCategory(item.key)}
            >
              <img src={item.image} alt="" />
              <span className="category-tile-shade" />
              <span className="category-tile-copy">
                <small>{count} creadores</small>
                <strong>{CATEGORY_LABEL[item.key]}</strong>
                <span>{item.copy}</span>
              </span>
              <span className="category-tile-arrow">
                <Icon name="arrow" size={17} />
              </span>
            </button>
          )
        })}
      </section>

      <section className="catalog" ref={catalog} id="catalogo">
        <div className="catalog-head">
          <div>
            <span className="eyebrow">Directorio</span>
            <h2>Creadores para tu próximo encargo</h2>
            <p>Perfiles y portafolios de ejemplo. Los precios son orientativos y ficticios.</p>
          </div>
          <div className="catalog-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              aria-label="Buscar en el directorio"
              placeholder="Buscar en el directorio"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>

        <div className="catalog-toolbar">
          <div className="segmented" role="group" aria-label="Categoría">
            <button
              type="button"
              className={category === 'all' ? 'selected' : ''}
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              Todos
            </button>
            {categories.map((item) => (
              <button
                type="button"
                key={item.key}
                className={category === item.key ? 'selected' : ''}
                aria-pressed={category === item.key}
                onClick={() => setCategory(item.key)}
              >
                {item.key === 'fursuit' ? 'Fursuits' : item.key === 'cosplay' ? 'Cosplay' : 'Ilustración'}
              </button>
            ))}
          </div>
          <div className="toolbar-filters">
            <label className="select-field compact">
              <Icon name="wallet" size={15} />
              <span className="sr-only">Presupuesto máximo</span>
              <select
                aria-label="Presupuesto máximo"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              >
                <option value="any">Cualquier presupuesto</option>
                <option value="low">Hasta 5,000 MXN aprox.</option>
                <option value="mid">Hasta 15,000 MXN aprox.</option>
                <option value="high">Hasta 40,000 MXN aprox.</option>
              </select>
            </label>
            <label className="check-pill">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(event) => setOpenOnly(event.target.checked)}
              />
              <span className="switch" aria-hidden="true" />
              Solo con cupo
            </label>
          </div>
        </div>

        <div className="results-line">
          <p role="status">
            <strong>{filtered.length}</strong> {filtered.length === 1 ? 'creador' : 'creadores'}
            {category !== 'all' && <> en {CATEGORY_LABEL[category as Category]}</>}
            {query && <> para «{query}»</>}
          </p>
          {(category !== 'all' || query || budget !== 'any' || openOnly) && (
            <button type="button" className="link-button" onClick={resetFilters}>
              <Icon name="refresh" size={14} />
              Limpiar filtros
            </button>
          )}
        </div>

        {filtered.length ? (
          <div className="creator-grid">
            {filtered.map((creator) => (
              <CreatorCard
                key={creator.id}
                creator={creator}
                saved={state.savedCreatorIds.includes(creator.id)}
                onSave={(id) => {
                  service.toggleSaved(id)
                  notify(
                    state.savedCreatorIds.includes(id)
                      ? `${creator.name} se quitó de guardados.`
                      : `${creator.name} se guardó en tu lista.`,
                    'info',
                  )
                }}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No encontramos creadores con esos filtros"
            action={
              <button type="button" className="button outline" onClick={resetFilters}>
                Limpiar filtros
              </button>
            }
          >
            Prueba otra categoría, amplía el presupuesto o desactiva el filtro de cupo.
          </EmptyState>
        )}
      </section>

      <section className="how-strip">
        <div>
          <span className="step-number">01</span>
          <h3>Describe tu idea</h3>
          <p>Comparte referencias, presupuesto y fecha deseada en una sola solicitud.</p>
        </div>
        <div>
          <span className="step-number">02</span>
          <h3>Recibe una cotización</h3>
          <p>El creador define alcance, precio, plazo y número de revisiones.</p>
        </div>
        <div>
          <span className="step-number">03</span>
          <h3>Contrata con claridad</h3>
          <p>Acepta los términos y sigue cada avance desde el expediente del encargo.</p>
        </div>
      </section>

      <section className="saved-strip">
        <div>
          <span className="eyebrow">Tu lista</span>
          <h2>Guardados para después</h2>
          <p>
            {state.savedCreatorIds.length
              ? `Tienes ${state.savedCreatorIds.length} creador${state.savedCreatorIds.length === 1 ? '' : 'es'} guardado${state.savedCreatorIds.length === 1 ? '' : 's'}.`
              : 'Guarda perfiles con el corazón para compararlos más tarde.'}
          </p>
        </div>
        <a className="button outline" href="#/orders">
          Ver mi actividad <Icon name="arrow" size={16} />
        </a>
      </section>
    </div>
  )
}
