import { useState } from 'react'
import { CATEGORY_LABEL, type PortfolioWork } from '../domain/models'
import { availabilityLabel, formatMoney } from '../domain/rules'
import { useDemo } from '../state/DemoContext'
import { AvailabilityBadge, InfoNote, Modal, VerifiedBadge } from '../components/Cards'
import { Icon } from '../components/Icon'

export function CreatorProfile({ creatorId }: { creatorId: string }) {
  const { creators, state, service, notify } = useDemo()
  const creator = creators.find((item) => item.id === creatorId)
  const [selectedWork, setSelectedWork] = useState<PortfolioWork | null>(null)
  if (!creator)
    return (
      <div className="page narrow-page">
        <div className="empty-state">
          <h2>Este perfil no está disponible</h2>
          <p>El creador no existe o dejó de publicarse en esta demostración.</p>
          <a className="button lime" href="#/explore">
            Volver a explorar
          </a>
        </div>
      </div>
    )
  const saved = state.savedCreatorIds.includes(creator.id)
  const related = creators
    .filter((item) => item.id !== creator.id && item.categories.some((category) => creator.categories.includes(category)))
    .slice(0, 3)
  const cover = creator.portfolio[0]
  const secondary = creator.portfolio.slice(1, 3)

  return (
    <div className="page profile-page">
      <a className="back-link" href="#/explore">
        <Icon name="back" size={16} />
        Explorar creadores
      </a>

      <section className="profile-gallery">
        {cover && (
          <button type="button" className="gallery-main" onClick={() => setSelectedWork(cover)}>
            <img src={cover.image} alt={cover.alt} />
            <span className="gallery-caption">{cover.title}</span>
          </button>
        )}
        <div className="gallery-side">
          {secondary.map((work) => (
            <button type="button" key={work.id} onClick={() => setSelectedWork(work)}>
              <img src={work.image} alt={work.alt} />
              <span>{work.title}</span>
            </button>
          ))}
        </div>
        <div className="gallery-badge">
          <Icon name="image" size={14} />
          Portafolio de ejemplo · {creator.portfolio.length} piezas
        </div>
      </section>

      <div className="profile-layout">
        <div className="profile-main">
          <header className="profile-header">
            <div className="profile-badges">
              <AvailabilityBadge creator={creator} />
              <VerifiedBadge creator={creator} />
              <span className="soft-badge">{CATEGORY_LABEL[creator.categories[0]]}</span>
            </div>
            <h1>{creator.name}</h1>
            <p className="profile-handle">
              {creator.handle} · {creator.city}, {creator.country}
            </p>
            <p className="profile-tagline">{creator.tagline}</p>
            <div className="profile-facts">
              <span>
                <Icon name="pin" size={15} />
                {creator.country}
              </span>
              <span>
                <Icon name="globe" size={15} />
                {creator.languages.join(' · ')}
              </span>
              <span>
                <Icon name="calendar" size={15} />
                En Furrify desde {creator.memberSince}
              </span>
              <span>
                <Icon name="star" size={15} />
                Muestra ficticia
              </span>
            </div>
          </header>

          <section className="content-block">
            <span className="eyebrow">Sobre el estudio</span>
            <h2>Diseño, oficio y una idea clara.</h2>
            <p className="long-copy">{creator.bio}</p>
            <div className="tags large">
              {creator.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </section>

          <section className="content-block">
            <div className="block-heading">
              <div>
                <span className="eyebrow">Portafolio</span>
                <h2>Trabajo reciente</h2>
              </div>
              <span className="muted-note">Imágenes de ejemplo</span>
            </div>
            <div className="portfolio-grid">
              {creator.portfolio.map((work) => (
                <button
                  type="button"
                  key={work.id}
                  className="portfolio-item"
                  onClick={() => setSelectedWork(work)}
                >
                  <img src={work.image} alt={work.alt} loading="lazy" />
                  <span className="portfolio-info">
                    <strong>{work.title}</strong>
                    <small>{work.year}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="content-block">
            <span className="eyebrow">Servicios</span>
            <h2>Qué puedes encargar</h2>
            <div className="service-list">
              {creator.services.map((item) => (
                <article key={item.id} className="service-row">
                  <div>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                  </div>
                  <div className="service-meta">
                    <strong>Desde {formatMoney(item.from)}</strong>
                    <span>
                      <Icon name="clock" size={13} />
                      {item.leadTime}
                    </span>
                  </div>
                </article>
              ))}
            </div>
            <InfoNote>
              Los importes son ejemplos orientativos del prototipo, no tarifas publicadas por creadores
              reales.
            </InfoNote>
          </section>

          <section className="content-block process-block">
            <span className="eyebrow">Cómo trabaja</span>
            <h2>Proceso y condiciones</h2>
            <div className="process-grid">
              <div>
                <span className="step-number">01</span>
                <h3>Brief y cotización</h3>
                <p>Revisa la solicitud y responde con alcance, precio, plazo y condiciones.</p>
              </div>
              <div>
                <span className="step-number">02</span>
                <h3>Diseño y aprobación</h3>
                <p>Acordáis referencias y una primera propuesta antes de producir.</p>
              </div>
              <div>
                <span className="step-number">03</span>
                <h3>Producción y entrega</h3>
                <p>Seguimiento desde el expediente y entrega según las condiciones aceptadas.</p>
              </div>
            </div>
            <div className="conditions-box">
              <h3>Condiciones del taller</h3>
              <p>{creator.conditions}</p>
              <ul>
                <li>{creator.revisions} ronda{creator.revisions === 1 ? '' : 's'} de revisiones incluidas.</li>
                <li>Tiempo estimado: {creator.leadTime}.</li>
                <li>{availabilityLabel(creator)}.</li>
              </ul>
            </div>
          </section>
        </div>

        <aside className="booking-card">
          <div className="booking-head">
            <span className="eyebrow">Encargo a medida</span>
            <h2>{formatMoney(creator.startingPrice)}</h2>
            <p>Precio de ejemplo «desde». La cotización final depende del alcance.</p>
          </div>
          <div className="booking-rows">
            <div>
              <span>Disponibilidad</span>
              <strong>{availabilityLabel(creator)}</strong>
            </div>
            <div>
              <span>Cupos</span>
              <strong>{creator.slots} disponible{creator.slots === 1 ? '' : 's'}</strong>
            </div>
            <div>
              <span>Tiempo estimado</span>
              <strong>{creator.leadTime}</strong>
            </div>
            <div>
              <span>Revisiones</span>
              <strong>{creator.revisions} incluidas</strong>
            </div>
            <div>
              <span>Idiomas</span>
              <strong>{creator.languages.join(', ')}</strong>
            </div>
          </div>
          {creator.availability === 'closed' ? (
            <>
              <button type="button" className="button lime full" disabled>
                Agenda cerrada
              </button>
              <p className="booking-note">Este perfil no acepta solicitudes en este momento.</p>
            </>
          ) : (
            <>
              <a className="button lime full" href={`#/request/new/${creator.id}`}>
                Solicitar cotización <Icon name="arrow" size={16} />
              </a>
              <p className="booking-note">
                Enviar una solicitud no crea un encargo ni genera un cobro.
              </p>
            </>
          )}
          <button
            type="button"
            className={'button ghost full ' + (saved ? 'saved' : '')}
            aria-pressed={saved}
            onClick={() => {
              service.toggleSaved(creator.id)
              notify(saved ? 'Perfil quitado de guardados.' : 'Perfil guardado para comparar.', 'info')
            }}
          >
            <Icon name="heart" size={16} />
            {saved ? 'Guardado' : 'Guardar perfil'}
          </button>
          <div className="booking-trust">
            <span>
              <Icon name="shield" size={14} /> Perfil de demostración
            </span>
            <span>
              <Icon name="lock" size={14} /> Sin pagos reales
            </span>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="related-section">
          <div className="block-heading">
            <div>
              <span className="eyebrow">También te puede interesar</span>
              <h2>Perfiles con un estilo cercano</h2>
            </div>
            <a className="link-button" href="#/explore">
              Ver directorio <Icon name="arrow" size={14} />
            </a>
          </div>
          <div className="related-grid">
            {related.map((item) => (
              <a key={item.id} href={`#/creator/${item.id}`} className="related-card">
                <img src={item.portfolio[0].image} alt={item.portfolio[0].alt} loading="lazy" />
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.specialty}</span>
                  <small>Desde {formatMoney(item.startingPrice)}</small>
                </div>
                <Icon name="arrow" size={16} />
              </a>
            ))}
          </div>
        </section>
      )}

      {selectedWork && (
        <Modal title={selectedWork.title} onClose={() => setSelectedWork(null)} wide>
          <div className="lightbox">
            <img src={selectedWork.image} alt={selectedWork.alt} />
            <p>{selectedWork.alt} · Pieza ficticia de portafolio.</p>
          </div>
        </Modal>
      )}
    </div>
  )
}
