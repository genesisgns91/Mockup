import { useEffect, useRef } from 'react'
import { OFFSET_LIMIT, clampOffset } from '../utils/stage.js'

/*
  ==========================================================
  POSIÇÃO DO MODELO NO QUADRO

  Setas (clique = passo pequeno; segurar = continua andando;
  Shift = passo maior), botão "Centralizar" no meio e dois
  controles deslizantes para ajuste fino. Os valores são
  frações do quadro (−40% a +40%), por isso a composição se
  mantém em qualquer formato de exportação.
  ==========================================================
*/

const STEP = 0.02
const BIG_STEP = 0.05

function Arrow({ rotate }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: `rotate(${rotate}deg)` }}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  )
}

export function PositionPad({ stage, setStage, onClose, onCenter }) {
  const repeat = useRef(null)

  const stop = () => {
    if (repeat.current) {
      clearTimeout(repeat.current.t)
      clearInterval(repeat.current.i)
      repeat.current = null
    }
  }

  useEffect(() => stop, [])

  const nudge = (dx, dy, big) => {
    const step = big ? BIG_STEP : STEP
    setStage((st) => ({
      ...st,
      offsetX: clampOffset(st.offsetX + dx * step),
      offsetY: clampOffset(st.offsetY + dy * step),
    }))
  }

  const press = (dx, dy) => (e) => {
    e.preventDefault()
    stop()
    nudge(dx, dy, e.shiftKey)

    // segurando: começa a repetir depois de um instante
    const big = e.shiftKey
    repeat.current = {
      t: setTimeout(() => {
        repeat.current.i = setInterval(() => nudge(dx, dy, big), 45)
      }, 320),
    }
  }

  const arrowProps = (dx, dy, label) => ({
    type: 'button',
    className: 'position-pad-btn',
    'aria-label': label,
    title: `${label} (Shift = passo maior)`,
    onPointerDown: press(dx, dy),
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        nudge(dx, dy, e.shiftKey)
      }
    },
  })

  const pct = (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`
  const centered = !stage.offsetX && !stage.offsetY

  return (
    <div
      className="position-pad"
      role="dialog"
      aria-label="Posição do modelo"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="position-pad-head">
        <strong>Posição do modelo</strong>
        <button type="button" className="position-pad-close" onClick={onClose} aria-label="Fechar">✕</button>
      </div>

      <div className="position-pad-grid">
        <span />
        <button {...arrowProps(0, 1, 'Mover para cima')}><Arrow rotate={0} /></button>
        <span />
        <button {...arrowProps(-1, 0, 'Mover para a esquerda')}><Arrow rotate={-90} /></button>
        <button
          type="button"
          className={`position-pad-btn center${centered ? ' is-centered' : ''}`}
          onClick={onCenter}
          aria-label="Centralizar"
          title="Centralizar no quadro"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
          </svg>
        </button>
        <button {...arrowProps(1, 0, 'Mover para a direita')}><Arrow rotate={90} /></button>
        <span />
        <button {...arrowProps(0, -1, 'Mover para baixo')}><Arrow rotate={180} /></button>
        <span />
      </div>

      <label className="position-pad-range">
        <span>Horizontal <b>{pct(stage.offsetX)}</b></span>
        <input
          type="range"
          min={-OFFSET_LIMIT}
          max={OFFSET_LIMIT}
          step="0.005"
          value={stage.offsetX}
          onChange={(e) => setStage((st) => ({ ...st, offsetX: clampOffset(e.target.value) }))}
        />
      </label>

      <label className="position-pad-range">
        <span>Vertical <b>{pct(stage.offsetY)}</b></span>
        <input
          type="range"
          min={-OFFSET_LIMIT}
          max={OFFSET_LIMIT}
          step="0.005"
          value={stage.offsetY}
          onChange={(e) => setStage((st) => ({ ...st, offsetY: clampOffset(e.target.value) }))}
        />
      </label>

      <button type="button" className="btn btn-secondary position-pad-center" onClick={onCenter} disabled={centered}>
        Centralizar
      </button>
    </div>
  )
}
