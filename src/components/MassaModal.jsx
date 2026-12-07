import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { filterModels, getModelsByGroup, thumbUrl } from './ModelPicker.jsx'
import { conta, modeloNivel, useConta } from '../conta/conta.js'
import { isImageFile, prepareImage } from '../utils/imageFiles.js'

/*
  ==========================================================
  GERAR MOCKUPS EM MASSA (várias artes × vários modelos, num ZIP)

  Completo: cada arte em todos os modelos selecionados (uma pasta por arte).
  Aleatório: um mockup por arte; os modelos se alternam por sorteio,
  sem repetir até usar todos.

  Este componente só monta a lista de pares {arte, modelo}. Quem gera
  as imagens é o App (onGerar), com a mesma câmera, fundo e formato
  da exportação normal, e seguindo o plano da conta.
  ==========================================================
*/

const MAX_ARTES = 60
const MAX_IMAGENS = 300
const TODOS = 'Todos'

/* o modelo está liberado no plano de quem está usando? (sem conta: sempre) */
function liberado(id) {
  const C = conta()
  if (!C || !C.liberado) return true
  return C.liberado(modeloNivel(id))
}

function sortear(lista) {
  const a = lista.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/* monta os pares {arte, modelo} conforme o modo */
export function montarPares(artes, modelos, modo) {
  if (modelos.length > 1 && modo === 'aleatorio') {
    const pares = []
    let saco = []
    artes.forEach((arte, i) => {
      if (!saco.length) saco = sortear(modelos)
      pares.push({ arte, indiceArte: i, modelId: saco.pop() })
    })
    return pares
  }
  const pares = []
  artes.forEach((arte, i) => modelos.forEach((modelId) => pares.push({ arte, indiceArte: i, modelId })))
  return pares
}

export default function MassaModal({ aberto, onFechar, onGerar, modeloAtual, arteAtual, formatoInicial }) {
  useConta() // redesenha quando o plano muda (cadeados)

  const grupos = useMemo(() => getModelsByGroup(), [])
  const [grupo, setGrupo] = useState(TODOS)
  const [busca, setBusca] = useState('')
  const [sel, setSel] = useState(() => new Set())
  const [artes, setArtes] = useState([])
  const [modo, setModo] = useState('completo')
  const [formato, setFormato] = useState(formatoInicial === 'jpeg' ? 'jpeg' : 'png')
  const [lendo, setLendo] = useState(false)
  const [aviso, setAviso] = useState('')

  /* ao abrir: o modelo atual já vem marcado e a arte atual já vem na lista */
  useEffect(() => {
    if (!aberto) return
    setSel((s) => (s.size || !modeloAtual || !liberado(modeloAtual) ? s : new Set([modeloAtual])))
    setArtes((a) => (a.length || !arteAtual ? a : [arteAtual]))
  }, [aberto, modeloAtual, arteAtual])

  useEffect(() => {
    if (!aberto) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onFechar() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aberto, onFechar])

  const visiveis = useMemo(() => {
    if (grupo === 'selecionados') {
      return grupos.map((g) => ({ group: g.group, items: g.items.filter((m) => sel.has(m.id)) })).filter((g) => g.items.length)
    }
    return filterModels(grupos, busca ? TODOS : grupo, busca)
  }, [grupos, grupo, busca, sel])

  if (!aberto) return null

  const modelosSel = grupos.flatMap((g) => g.items).filter((m) => sel.has(m.id)).map((m) => m.id)
  const S = modelosSel.length
  const A = artes.length
  const total = !S || !A ? 0 : S > 1 && modo === 'aleatorio' ? A : A * S

  const alternar = (id) => {
    if (!liberado(id)) {
      setAviso(modeloNivel(id) === 2 ? 'Modelo ★ Premium: disponível no plano Premium.' : 'Modelo PRO: disponível nos planos pagos.')
      return
    }
    setAviso('')
    setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  const marcarTodos = () => setSel((s) => {
    const n = new Set(s)
    visiveis.forEach((g) => g.items.forEach((m) => { if (liberado(m.id)) n.add(m.id) }))
    return n
  })

  const enviar = async (e) => {
    const arquivos = [...(e.target.files || [])]
    e.target.value = ''
    if (!arquivos.length) return
    setLendo(true)
    let ignorados = 0
    const novas = []
    for (const f of arquivos) {
      if (A + novas.length >= MAX_ARTES) { setAviso(`Até ${MAX_ARTES} artes por vez.`); break }
      if (!isImageFile(f)) { ignorados++; continue }
      try {
        const { img } = await prepareImage(f, f.name, { track: false })
        novas.push({ img, fileName: f.name, nome: f.name.replace(/\.[^.]+$/, '') })
      } catch {
        ignorados++
      }
    }
    setArtes((a) => [...a, ...novas])
    setLendo(false)
    if (ignorados) setAviso(`${ignorados} arquivo(s) ignorado(s): envie imagens PNG, JPG ou WEBP.`)
  }

  const gerar = () => {
    if (!total || total > MAX_IMAGENS) return
    onGerar({ pares: montarPares(artes, modelosSel, modo), formato, completo: !(S > 1 && modo === 'aleatorio') })
  }

  const resumo = !S || !A
    ? 'Escolha os modelos e envie as artes.'
    : total > MAX_IMAGENS
      ? <><b>{total} mockups</b> passam do limite de {MAX_IMAGENS} por vez. Diminua os modelos ou as artes.</>
      : <>Serão gerados <b>{total} mockup{total === 1 ? '' : 's'}</b>
          {S > 1 && modo === 'aleatorio' ? ` (1 por arte, alternando ${S} modelos)` : A > 1 && S > 1 ? ` (${A} artes × ${S} modelos)` : ''}.</>

  return createPortal(
    <div className="massa3d" role="dialog" aria-modal="true" aria-labelledby="massa3dTitulo" onClick={(e) => { if (e.target === e.currentTarget) onFechar() }}>
      <div className="massa3d-card">
        <header className="massa3d-top">
          <div>
            <h2 id="massa3dTitulo">Gerar mockups em massa</h2>
            <p>Escolha os modelos, envie as artes e baixe tudo de uma vez num ZIP. Usa o fundo, a câmera e o formato que estão configurados agora.</p>
          </div>
          <button type="button" className="modal-close" onClick={onFechar} aria-label="Fechar">✕</button>
        </header>

        <div className="massa3d-corpo">
          <section className="massa3d-sec massa3d-sec-modelos">
            <div className="massa3d-sec-t"><span className="massa3d-n">1</span><b>Modelos</b><small>{S ? `${S} selecionado${S === 1 ? '' : 's'}` : 'nenhum selecionado'}</small></div>
            <div className="massa3d-filtros">
              <select value={grupo} onChange={(e) => setGrupo(e.target.value)} aria-label="Mostrar modelos de">
                <option value={TODOS}>Todos os modelos ({grupos.reduce((n, g) => n + g.items.length, 0)})</option>
                <option value="selecionados">✓ Só os selecionados ({S})</option>
                {grupos.map((g) => <option key={g.group} value={g.group}>{g.group} ({g.items.length})</option>)}
              </select>
              <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar modelo" aria-label="Buscar modelo" />
              <button type="button" className="massa3d-link" onClick={marcarTodos}>Marcar todos</button>
              <button type="button" className="massa3d-link" onClick={() => setSel(new Set())}>Limpar</button>
            </div>
            <div className="massa3d-grade" role="group" aria-label="Modelos">
              {visiveis.flatMap((g) => g.items).map((m) => {
                const on = sel.has(m.id)
                const livre = liberado(m.id)
                return (
                  <button key={m.id} type="button" className={`massa3d-modelo${on ? ' on' : ''}${livre ? '' : ' lock'}`}
                    aria-pressed={on} title={m.name} onClick={() => alternar(m.id)}>
                    <img src={thumbUrl(m.id)} alt="" loading="lazy" />
                    <span>{m.shortName || m.name}</span>
                  </button>
                )
              })}
              {!visiveis.length && <p className="massa3d-vazio">Nenhum modelo com esse filtro.</p>}
            </div>
          </section>

          <section className="massa3d-sec">
            <div className="massa3d-sec-t"><span className="massa3d-n">2</span><b>Artes</b><small>{A ? `${A} arte${A === 1 ? '' : 's'}` : 'nenhuma arte'}</small></div>
            <label className="massa3d-drop">
              <span className="massa3d-drop-i">⇪</span>
              <span><b>{lendo ? 'Lendo as artes…' : 'Enviar artes'}</b><small>selecione várias de uma vez · PNG, JPG ou WEBP</small></span>
              <input type="file" accept="image/*" multiple onChange={enviar} disabled={lendo} />
            </label>
            <div className="massa3d-artes">
              {artes.map((a, i) => (
                <div key={i} className="massa3d-arte" title={a.nome}>
                  <img src={a.img.src} alt="" />
                  <span>{a.nome}</span>
                  <button type="button" onClick={() => setArtes((l) => l.filter((_, k) => k !== i))} aria-label={`Tirar ${a.nome}`}>✕</button>
                </div>
              ))}
            </div>
          </section>

          {S > 1 && (
            <section className="massa3d-sec">
              <div className="massa3d-sec-t"><span className="massa3d-n">3</span><b>Como combinar</b></div>
              <div className="massa3d-modos">
                <label className={`massa3d-modo${modo === 'completo' ? ' on' : ''}`}>
                  <input type="radio" name="massa3dModo" checked={modo === 'completo'} onChange={() => setModo('completo')} />
                  <span><b>Completo</b><small>cada arte em todos os modelos selecionados (uma pasta por arte)</small></span>
                </label>
                <label className={`massa3d-modo${modo === 'aleatorio' ? ' on' : ''}`}>
                  <input type="radio" name="massa3dModo" checked={modo === 'aleatorio'} onChange={() => setModo('aleatorio')} />
                  <span><b>Aleatório</b><small>um mockup por arte, alternando os modelos selecionados por sorteio</small></span>
                </label>
              </div>
            </section>
          )}
        </div>

        <footer className="massa3d-rodape">
          <span className="massa3d-resumo">{aviso ? <span className="massa3d-aviso">{aviso}</span> : resumo}</span>
          <div className="massa3d-fmt" role="radiogroup" aria-label="Formato">
            {[['png', 'PNG'], ['jpeg', 'JPG']].map(([v, t]) => (
              <button key={v} type="button" role="radio" aria-checked={formato === v} className={formato === v ? 'on' : ''} onClick={() => setFormato(v)}>{t}</button>
            ))}
          </div>
          <button type="button" className="btn btn-primary massa3d-gerar" onClick={gerar} disabled={!total || total > MAX_IMAGENS}>Gerar e baixar ZIP</button>
        </footer>
      </div>
    </div>,
    document.body
  )
}
