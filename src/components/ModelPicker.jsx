import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MODELS, MODEL_GROUPS } from '../config/models.js'
import { modeloNivel, useConta } from '../conta/conta.js'


export function thumbUrl(id) {
  return `${import.meta.env.BASE_URL}thumbnails/${id}.png`
}


const ALL = 'Todos'

function normalize(text) {
  return (text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

/*
  Filtra o catálogo por categoria e por texto (sem acento, sem
  diferenciar maiúsculas): "cafe" encontra "Xícara de Café".
*/
export function filterModels(modelsByGroup, group, query) {
  const q = normalize(query).trim()

  return modelsByGroup
    .filter((g) => group === ALL || g.group === group)
    .map((g) => ({
      group: g.group,
      items: g.items.filter((m) =>
        !q ||
        normalize(`${m.name} ${m.shortName} ${m.group}`).includes(q)
      ),
    }))
    .filter((g) => g.items.length > 0)
}


/*
  ==========================================================
  NAVEGADOR DE MODELOS

  Busca + filtro por categoria + grade de cartões com miniatura
  grande. Usado em dois lugares:
  - "inline": dentro do painel lateral (2 colunas)
  - "gallery": na galeria em tela cheia (grade larga)
  ==========================================================
*/
export function ModelBrowser({
  modelsByGroup,
  activeModelId,
  onSelect,
  layout = 'inline',
  initialGroup = ALL,
  autoFocus = false,
}) {
  const [group, setGroup] = useState(initialGroup)
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)
  useConta() // redesenha os ★ premium quando o plano muda

  useEffect(() => {
    if (autoFocus) searchRef.current?.focus({ preventScroll: true })
  }, [autoFocus])

  const results = useMemo(
    () => filterModels(modelsByGroup, query ? ALL : group, query),
    [modelsByGroup, group, query]
  )

  const total = results.reduce((n, g) => n + g.items.length, 0)
  const showGroupTitles = results.length > 1

  return (
    <div className={`model-browser model-browser-${layout}`}>

      <div className="model-browser-tools">

        <label className="model-search">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>

          <input
            ref={searchRef}
            type="search"
            placeholder="Buscar modelo (ex.: garrafa, polo, caneca)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]?.items[0]) {
                onSelect(results[0].items[0].id)
              }
            }}
            aria-label="Buscar modelo"
          />

          {query && (
            <button
              type="button"
              className="model-search-clear"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
            >
              ✕
            </button>
          )}
        </label>

        <div className="model-chips" role="tablist" aria-label="Categorias">
          {[ALL, ...modelsByGroup.map((g) => g.group)].map((name) => {
            const count = name === ALL
              ? modelsByGroup.reduce((n, g) => n + g.items.length, 0)
              : modelsByGroup.find((g) => g.group === name)?.items.length || 0

            const active = !query && group === name

            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={active}
                className={`model-chip${active ? ' active' : ''}`}
                onClick={() => {
                  setQuery('')
                  setGroup(name)
                }}
              >
                {name}
                <span>{count}</span>
              </button>
            )
          })}
        </div>

      </div>

      {total === 0 && (
        <p className="model-browser-empty">
          Nenhum modelo encontrado para “{query}”.
        </p>
      )}

      {results.map(({ group: groupName, items }) => (
        <section key={groupName} className="model-browser-group">

          {showGroupTitles && (
            <h4 className="model-browser-group-title">
              {groupName}
              <span>{items.length}</span>
            </h4>
          )}

          <div className="model-browser-grid">
            {items.map((model) => {
              const active = model.id === activeModelId

              return (
                <button
                  key={model.id}
                  type="button"
                  className={`model-tile${active ? ' active' : ''}`}
                  onClick={() => onSelect(model.id)}
                  aria-pressed={active}
                  title={model.name}
                >
                  <span className="model-tile-thumb">
                    <img src={thumbUrl(model.id)} alt="" loading="lazy" />

                    {active && (
                      <span className="model-tile-check" aria-hidden="true">✓</span>
                    )}

                    {modeloNivel(model.id) === 1 && (
                      <span className="model-tile-premium pro" title="Modelo PRO">PRO</span>
                    )}

                    {modeloNivel(model.id) === 2 && (
                      <span className="model-tile-premium" title="Modelo ★ Premium">★</span>
                    )}
                  </span>

                  <span className="model-tile-name">{model.name}</span>

                  <span className="model-tile-meta">
                    {model.printZones.length}
                    {model.printZones.length > 1 ? ' áreas de arte' : ' área de arte'}
                  </span>
                </button>
              )
            })}
          </div>

        </section>
      ))}

    </div>
  )
}


/*
  ==========================================================
  GALERIA DE MODELOS (tela cheia)

  Renderizada direto no <body> (portal): antes ela ficava presa
  dentro do painel lateral, num quadro estreito.
  ==========================================================
*/
export function ModelPickerModal({
  variant = 'dialog',
  modelsByGroup,
  activeModelId,
  onSelect,
  onClose,
}) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKeyDown)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  const activeGroup = MODELS[activeModelId]?.group || ALL

  const modal = (
    <div
      className={
        variant === 'sheet'
          ? 'model-picker-backdrop m-picker'
          : 'model-picker-backdrop'
      }
      onClick={onClose}
    >
      <div
        className="model-picker-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Escolha o modelo"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="model-picker-header">
          <div>
            <h3>Escolha o modelo</h3>
            <p>
              {modelsByGroup.reduce((n, g) => n + g.items.length, 0)} produtos em{' '}
              {modelsByGroup.length} categorias · clique para usar
            </p>
          </div>

          <button
            type="button"
            className="model-picker-close"
            onClick={onClose}
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        <div className="model-picker-body">
          <ModelBrowser
            layout="gallery"
            modelsByGroup={modelsByGroup}
            activeModelId={activeModelId}
            onSelect={onSelect}
            initialGroup={activeGroup}
            autoFocus={variant !== 'sheet'}
          />
        </div>
      </div>
    </div>
  )

  if (typeof document === 'undefined') return modal

  return createPortal(modal, document.body)
}


/*
  Lista de modelos vem do catálogo central (src/config/models.js),
  agrupada por categoria para ficar navegável mesmo com dezenas
  de opções.
*/
export function getModelsByGroup() {
  return MODEL_GROUPS.map((group) => ({
    group,
    items: Object.values(MODELS).filter(
      (m) => m.group === group && !m.hidden
    ),
  })).filter((g) => g.items.length > 0)
}
