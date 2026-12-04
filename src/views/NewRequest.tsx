import { useMemo, useRef, useState, type FormEvent } from 'react'
import { CATEGORY_LABEL, type Category, type Currency, type Reference } from '../domain/models'
import { formatMoney, productsFor } from '../domain/rules'
import { compressImage } from '../lib/images'
import { useDemo } from '../state/DemoContext'
import { CreatorMini, InfoNote } from '../components/Cards'
import { Icon } from '../components/Icon'

type Errors = Record<string, string>

const countries = ['México', 'España', 'Argentina', 'Chile', 'Colombia', 'Perú', 'Estados Unidos']
const languages = ['Español', 'Inglés', 'Portugués']
const currencies: Currency[] = ['MXN', 'EUR', 'USD', 'ARS', 'COP']

export function NewRequest({ preferredId }: { preferredId?: string }) {
  const { creators, service, notify } = useDemo()
  const available = creators.filter((creator) => creator.availability !== 'closed')
  const initial = available.find((creator) => creator.id === preferredId) ?? available[0]
  const [creatorId, setCreatorId] = useState(initial?.id ?? '')
  const creator = creators.find((item) => item.id === creatorId) ?? initial
  const [category, setCategory] = useState<Category>(creator?.categories[0] ?? 'fursuit')
  const [productType, setProductType] = useState(() =>
    creator ? productsFor(creator.categories[0])[0] : 'Fursuit completo',
  )
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [references, setReferences] = useState<Reference[]>([])
  const [budget, setBudget] = useState('')
  const [currency, setCurrency] = useState<Currency>(creator?.startingPrice.currency ?? 'MXN')
  const [deadline, setDeadline] = useState('')
  const [country, setCountry] = useState('México')
  const [language, setLanguage] = useState('Español')
  const [adult, setAdult] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const products = useMemo(() => productsFor(category), [category])
  const minDate = useMemo(() => {
    const date = new Date()
    date.setDate(date.getDate() + 1)
    return date.toISOString().slice(0, 10)
  }, [])

  if (!creator)
    return (
      <div className="page narrow-page">
        <div className="empty-state">
          <h2>No hay creadores disponibles</h2>
          <p>Vuelve al directorio para elegir otro perfil.</p>
          <a className="button lime" href="#/explore">
            Explorar
          </a>
        </div>
      </div>
    )

  const changeCreator = (id: string) => {
    const next = creators.find((item) => item.id === id)
    if (!next) return
    setCreatorId(id)
    setCategory(next.categories[0])
    const nextProducts = productsFor(next.categories[0])
    setProductType(nextProducts[0])
    setCurrency(next.startingPrice.currency)
    setReferences([])
  }

  const changeCategory = (next: Category) => {
    setCategory(next)
    setProductType(productsFor(next)[0])
    if (!creator.categories.includes(next)) {
      const matching = creators.find(
        (item) => item.categories.includes(next) && item.availability !== 'closed',
      )
      if (matching) {
        setCreatorId(matching.id)
        setCurrency(matching.startingPrice.currency)
        setReferences((current) => current.filter((reference) => reference.id.startsWith('upload-')))
      }
    }
  }

  const toggleReference = (reference: Reference) => {
    setReferences((current) =>
      current.some((item) => item.id === reference.id)
        ? current.filter((item) => item.id !== reference.id)
        : [...current, reference],
    )
    setErrors((current) => ({ ...current, references: '' }))
  }

  async function upload(file: File | undefined) {
    if (!file) return
    setUploadError('')
    try {
      const image = await compressImage(file)
      const reference: Reference = {
        id: `upload-${crypto.randomUUID()}`,
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 48) || 'Referencia subida',
        image,
        note: 'Referencia local subida por el comprador.',
      }
      setReferences((current) => [...current, reference].slice(0, 4))
      setErrors((current) => ({ ...current, references: '' }))
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'No pudimos procesar la imagen.')
    }
  }

  function validate(): Errors {
    const next: Errors = {}
    if (!title.trim() || title.trim().length < 3) next.title = 'Escribe un nombre de al menos 3 caracteres.'
    if (description.trim().length < 20)
      next.description = 'Describe el encargo con al menos 20 caracteres.'
    if (!references.length) next.references = 'Selecciona o sube al menos una referencia visual.'
    const amount = Number(budget)
    if (!budget || !Number.isFinite(amount) || amount <= 0)
      next.budget = 'Indica un presupuesto mayor que cero.'
    if (!deadline) next.deadline = 'Indica una fecha deseada.'
    else if (new Date(deadline).getTime() < new Date(minDate).getTime())
      next.deadline = 'La fecha debe ser posterior a hoy.'
    if (!country.trim()) next.country = 'Indica tu país.'
    if (!language.trim()) next.language = 'Indica tu idioma.'
    if (!adult) next.adult = 'Debes confirmar que tienes 18 años o más.'
    return next
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) {
      const first = document.querySelector<HTMLElement>('[aria-invalid="true"]')
      first?.focus()
      return
    }
    setSaving(true)
    try {
      const request = service.createRequest({
        creatorId: creator.id,
        category,
        productType,
        title,
        description,
        references,
        budgetAmount: Number(budget),
        currency,
        deadline,
        country,
        language,
        adultConfirmed: adult,
      })
      notify(`Solicitud ${request.id} enviada a ${creator.name}.`, 'success')
      window.setTimeout(() => {
        location.hash = `#/commission/${request.id}`
      }, 320)
    } catch (error) {
      setSaving(false)
      notify(error instanceof Error ? error.message : 'No pudimos guardar la solicitud.', 'error')
    }
  }

  return (
    <div className="page request-page">
      <a className="back-link" href={`#/creator/${creator.id}`}>
        <Icon name="back" size={16} />
        Volver al perfil
      </a>
      <div className="request-layout">
        <form className="request-form" onSubmit={submit} noValidate>
          <header className="request-head">
            <span className="eyebrow">Nueva solicitud</span>
            <h1>Cuéntale tu idea al creador.</h1>
            <p>
              Esta solicitud se guarda en tu navegador y queda como ejemplo. No se envía ningún dato
              real ni se genera un cobro.
            </p>
          </header>

          <section className="form-section">
            <div className="form-section-head">
              <span className="form-step">01</span>
              <div>
                <h2>Creador y categoría</h2>
                <p>Elige con quién quieres trabajar y qué tipo de encargo necesitas.</p>
              </div>
            </div>
            <div className="form-grid">
              <label className="field wide">
                <span>Creador</span>
                <select value={creatorId} onChange={(event) => changeCreator(event.target.value)}>
                  {available.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} — {item.specialty} · {item.city}, {item.country}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Categoría</span>
                <select
                  value={category}
                  aria-invalid={Boolean(errors.category)}
                  onChange={(event) => changeCategory(event.target.value as Category)}
                >
                  {(Object.keys(CATEGORY_LABEL) as Category[]).map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_LABEL[key]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Tipo de producto</span>
                <select value={productType} onChange={(event) => setProductType(event.target.value)}>
                  {products.map((product) => (
                    <option key={product}>{product}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-head">
              <span className="form-step">02</span>
              <div>
                <h2>Tu idea</h2>
                <p>Un buen brief ahorra revisiones: describe el personaje y lo que no puede faltar.</p>
              </div>
            </div>
            <div className="form-grid">
              <label className="field wide">
                <span>Nombre del proyecto</span>
                <input
                  type="text"
                  value={title}
                  maxLength={90}
                  placeholder="Por ejemplo, mi lobo de niebla"
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'title-error' : undefined}
                  onChange={(event) => {
                    setTitle(event.target.value)
                    setErrors((current) => ({ ...current, title: '' }))
                  }}
                />
                {errors.title && <small className="field-error" id="title-error">{errors.title}</small>}
              </label>
              <label className="field wide">
                <span>Descripción del encargo</span>
                <textarea
                  rows={5}
                  value={description}
                  maxLength={1200}
                  placeholder="Especie, colores, expresión, materiales, referencias de estilo y cualquier detalle importante…"
                  aria-invalid={Boolean(errors.description)}
                  aria-describedby={errors.description ? 'description-error' : undefined}
                  onChange={(event) => {
                    setDescription(event.target.value)
                    setErrors((current) => ({ ...current, description: '' }))
                  }}
                />
                <span className="field-hint">{description.length}/1200 caracteres</span>
                {errors.description && (
                  <small className="field-error" id="description-error">{errors.description}</small>
                )}
              </label>
              <div className="field wide">
                <span>Referencias visuales</span>
                <div className="reference-picker">
                  {creator.portfolio.map((work) => {
                    const active = references.some((item) => item.id === work.id)
                    return (
                      <button
                        type="button"
                        key={work.id}
                        className={'reference-tile ' + (active ? 'selected' : '')}
                        aria-pressed={active}
                        onClick={() =>
                          toggleReference({
                            id: work.id,
                            title: work.title,
                            image: work.image,
                            note: 'Referencia de portafolio del creador.',
                          })
                        }
                      >
                        <img src={work.image} alt={work.alt} />
                        <span>{work.title}</span>
                        {active && (
                          <i>
                            <Icon name="check" size={13} />
                          </i>
                        )}
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    className="reference-tile upload-tile"
                    onClick={() => fileInput.current?.click()}
                  >
                    <Icon name="upload" size={20} />
                    <span>Subir imagen</span>
                  </button>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/*"
                    hidden
                    aria-label="Subir referencia visual"
                    onChange={(event) => {
                      void upload(event.target.files?.[0])
                      event.target.value = ''
                    }}
                  />
                </div>
                {references.some((item) => item.id.startsWith('upload-')) && (
                  <div className="uploaded-references">
                    {references
                      .filter((item) => item.id.startsWith('upload-'))
                      .map((item) => (
                        <span key={item.id}>
                          {item.image && <img src={item.image} alt="" />}
                          {item.title}
                          <button
                            type="button"
                            aria-label={`Quitar ${item.title}`}
                            onClick={() => toggleReference(item)}
                          >
                            <Icon name="close" size={13} />
                          </button>
                        </span>
                      ))}
                  </div>
                )}
                {uploadError && <small className="field-error">{uploadError}</small>}
                {errors.references && (
                  <small className="field-error" role="alert">{errors.references}</small>
                )}
              </div>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-head">
              <span className="form-step">03</span>
              <div>
                <h2>Presupuesto y fechas</h2>
                <p>Los importes son de ejemplo y no constituyen una oferta.</p>
              </div>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Presupuesto</span>
                <div className="input-group">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    aria-label="Presupuesto"
                    value={budget}
                    placeholder="15000"
                    aria-invalid={Boolean(errors.budget)}
                    aria-describedby={errors.budget ? 'budget-error' : undefined}
                    onChange={(event) => {
                      setBudget(event.target.value)
                      setErrors((current) => ({ ...current, budget: '' }))
                    }}
                  />
                  <select
                    aria-label="Moneda"
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value as Currency)}
                  >
                    {currencies.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>
                {errors.budget && <small className="field-error" id="budget-error">{errors.budget}</small>}
              </label>
              <label className="field">
                <span>Fecha deseada</span>
                <input
                  type="date"
                  min={minDate}
                  value={deadline}
                  aria-invalid={Boolean(errors.deadline)}
                  aria-describedby={errors.deadline ? 'deadline-error' : undefined}
                  onChange={(event) => {
                    setDeadline(event.target.value)
                    setErrors((current) => ({ ...current, deadline: '' }))
                  }}
                />
                {errors.deadline && (
                  <small className="field-error" id="deadline-error">{errors.deadline}</small>
                )}
              </label>
              <label className="field">
                <span>País</span>
                <input
                  list="paises"
                  value={country}
                  placeholder="México"
                  aria-invalid={Boolean(errors.country)}
                  onChange={(event) => {
                    setCountry(event.target.value)
                    setErrors((current) => ({ ...current, country: '' }))
                  }}
                />
                <datalist id="paises">
                  {countries.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                {errors.country && <small className="field-error">{errors.country}</small>}
              </label>
              <label className="field">
                <span>Idioma</span>
                <input
                  list="idiomas"
                  value={language}
                  aria-invalid={Boolean(errors.language)}
                  onChange={(event) => {
                    setLanguage(event.target.value)
                    setErrors((current) => ({ ...current, language: '' }))
                  }}
                />
                <datalist id="idiomas">
                  {languages.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                {errors.language && <small className="field-error">{errors.language}</small>}
              </label>
            </div>
          </section>

          <section className="form-section consent-section">
            <label className={`adult-check ${errors.adult ? 'invalid' : ''}`}>
              <input
                type="checkbox"
                checked={adult}
                aria-invalid={Boolean(errors.adult)}
                onChange={(event) => {
                  setAdult(event.target.checked)
                  setErrors((current) => ({ ...current, adult: '' }))
                }}
              />
              <span className="checkbox-ui">
                <Icon name="check" size={14} />
              </span>
              <span>
                <strong>Declaro que tengo 18 años o más.</strong>
                <small>
                  La declaración es un requisito del prototipo. No sustituye una verificación de edad
                  real.
                </small>
              </span>
            </label>
            {errors.adult && <small className="field-error" role="alert">{errors.adult}</small>}
            <InfoNote tone="warn">
              No publiques datos personales reales. Esta demostración guarda todo únicamente en tu
              navegador.
            </InfoNote>
          </section>

          <div className="form-actions">
            <button type="submit" className="button lime" disabled={saving}>
              {saving ? 'Enviando solicitud…' : 'Enviar solicitud'}
              {!saving && <Icon name="send" size={16} />}
            </button>
            <a className="button ghost" href={`#/creator/${creator.id}`}>
              Cancelar
            </a>
            <span className="form-actions-note">Sin cobro · Sin envío de datos</span>
          </div>
        </form>

        <aside className="request-sidebar">
          <div className="sidebar-card sticky-card">
            <span className="eyebrow">Resumen</span>
            <CreatorMini creator={creator} label="Creador seleccionado" />
            <div className="sidebar-rows">
              <div>
                <span>Categoría</span>
                <strong>{CATEGORY_LABEL[category]}</strong>
              </div>
              <div>
                <span>Producto</span>
                <strong>{productType}</strong>
              </div>
              <div>
                <span>Desde</span>
                <strong>{formatMoney(creator.startingPrice)}</strong>
              </div>
              <div>
                <span>Respuesta estimada</span>
                <strong>2–4 días</strong>
              </div>
            </div>
            <div className="sidebar-divider" />
            <h3>Cómo continúa</h3>
            <ol className="mini-steps">
              <li>El creador revisa tu brief.</li>
              <li>Recibes una cotización con alcance y plazo.</li>
              <li>Solo si la aceptas se crea un expediente.</li>
            </ol>
            <InfoNote>
              El pago de la demostración es simulado. No se solicitan tarjetas ni credenciales.
            </InfoNote>
          </div>
        </aside>
      </div>
    </div>
  )
}
