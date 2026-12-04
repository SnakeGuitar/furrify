import { useState, type FormEvent } from 'react'
import { normalizeCode, readSelection, type Maker } from '../catalog'
import { record } from '../events'
import { InfoNote } from '../components/Cards'
import { Icon } from '../components/Icon'

type Result =
  | { kind: 'idle' | 'invalid' | 'loading' | 'empty' | 'error' }
  | { kind: 'ready'; makers: readonly Maker[] }

export function CodeLookup() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<Result>({ kind: 'idle' })
  const busy = result.kind === 'loading'

  async function lookup(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const operationId = crypto.randomUUID()
    const code = normalizeCode(value)
    if (!code) {
      record('lookup.invalid', operationId)
      setResult({ kind: 'invalid' })
      return
    }
    record('lookup.started', operationId)
    setResult({ kind: 'loading' })
    try {
      const makers = await readSelection(code)
      record(makers.length ? 'lookup.ready' : 'lookup.empty', operationId)
      setResult(makers.length ? { kind: 'ready', makers } : { kind: 'empty' })
    } catch {
      record('adapter.failed', operationId)
      setResult({ kind: 'error' })
    }
  }

  return (
    <div className="page lookup-page">
      <a className="back-link" href="#/orders">
        <Icon name="back" size={16} />
        Mis encargos
      </a>
      <div className="lookup-layout">
        <section className="lookup-card">
          <span className="eyebrow">Consulta manual · demo</span>
          <h1>Recupera una selección por código.</h1>
          <p>
            La consulta conserva los escenarios del prototipo original. Usa un código ficticio para
            leer los motivos de una recomendación manual.
          </p>
          <form onSubmit={lookup} className="lookup-form">
            <label className="field">
              <span>Código de solicitud</span>
              <input
                autoComplete="off"
                spellCheck={false}
                placeholder="FUR-101"
                value={value}
                disabled={busy}
                aria-invalid={result.kind === 'invalid'}
                aria-describedby={result.kind === 'invalid' ? 'lookup-feedback' : 'lookup-hint'}
                onChange={(event) => {
                  setValue(event.target.value)
                  setResult({ kind: 'idle' })
                }}
              />
              <small id="lookup-hint" className="field-hint">
                Prueba con FUR-101, FUR-000 o FUR-503.
              </small>
            </label>
            <button type="submit" className="button lime" disabled={busy}>
              {busy ? 'Consultando…' : 'Ver recomendaciones'}
              {!busy && <Icon name="arrow" size={16} />}
            </button>
          </form>
          <div className="lookup-codes">
            {['FUR-101', 'FUR-000', 'FUR-503'].map((code) => (
              <button
                type="button"
                key={code}
                onClick={() => {
                  setValue(code)
                  setResult({ kind: 'idle' })
                }}
              >
                {code}
              </button>
            ))}
          </div>
          <InfoNote>
            FUR-101 muestra una selección, FUR-000 un resultado vacío y FUR-503 un fallo recuperable
            del adaptador local.
          </InfoNote>
        </section>

        <section className="lookup-result" aria-live="polite" id="lookup-feedback">
          {result.kind === 'idle' && (
            <div className="lookup-placeholder">
              <span className="empty-icon"><Icon name="search" size={24} /></span>
              <h2>Sin consulta todavía</h2>
              <p>Introduce un código para ver el resultado. No se envían datos a ningún servicio.</p>
            </div>
          )}
          {result.kind === 'invalid' && (
            <div className="lookup-message error">
              <Icon name="alert" size={20} />
              <div>
                <h2>Formato no válido</h2>
                <p>Usa el formato FUR- seguido de tres dígitos. Ejemplo: FUR-101.</p>
              </div>
            </div>
          )}
          {result.kind === 'loading' && (
            <div className="lookup-loading">
              <span className="spinner" />
              <p>Buscando la selección…</p>
            </div>
          )}
          {result.kind === 'empty' && (
            <div className="lookup-message">
              <Icon name="file" size={20} />
              <div>
                <h2>Sin recomendaciones</h2>
                <p>Aún no hay una selección publicada para este código.</p>
              </div>
            </div>
          )}
          {result.kind === 'error' && (
            <div className="lookup-message error">
              <Icon name="alert" size={20} />
              <div>
                <h2>No pudimos consultar</h2>
                <p>El adaptador local no respondió. Inténtalo de nuevo en unos segundos.</p>
              </div>
            </div>
          )}
          {result.kind === 'ready' && (
            <div className="lookup-ready">
              <div className="card-section-head">
                <div>
                  <span className="eyebrow">Selección publicada</span>
                  <h2>Talleres recomendados</h2>
                </div>
                <span className="soft-badge">{result.makers.length} de 3 máx.</span>
              </div>
              {result.makers.map((maker, index) => (
                <article className="lookup-maker" key={maker.name}>
                  <span className="maker-index">0{index + 1}</span>
                  <div>
                    <small>{maker.specialty}</small>
                    <h3>{maker.name}</h3>
                    <p>{maker.reason}</p>
                  </div>
                </article>
              ))}
              <InfoNote>
                Selección manual ficticia. En producción solo se publicaría con autorización y
                revisión de elegibilidad.
              </InfoNote>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
