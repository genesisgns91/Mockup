/*
  ==========================================================
  CENA: fundo em degradê, mesas/superfícies, cenários prontos,
  sombra e posição do modelo no quadro.

  Lógica pura (sem three.js): usada pelo painel, pela prévia
  na tela e pela exportação — assim o PNG/vídeo sai igual ao
  que aparece na tela.
  ==========================================================
*/

export const DEFAULT_GRADIENT = {
  style: 'radial', // 'linear' | 'radial'
  from: '#FFFFFF',
  to: '#E7DED2',
  angle: 180, // graus, padrão CSS (0 = para cima, 90 = para a direita)
}

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'

export const assetUrl = (path) => `${BASE}${path}`

/*
  ==========================================================
  MESAS (superfícies 3D embaixo do modelo)

  Texturas FOTOGRÁFICAS reais, licença CC0 (uso livre, inclusive
  comercial): Poly Haven (madeiras, concreto, linho, laca) e
  ambientCG (mármore). Ficam em public/textures/ (~150 KB cada,
  só baixadas quando a mesa é escolhida).

  tile: quantos "metros de cena" uma repetição da foto cobre
  (a caneca tem ~1 unidade de altura ≈ 10 cm).
  ==========================================================
*/
export const SURFACES = [
  { id: 'none', label: 'Sem mesa' },
  { id: 'oak', label: 'Carvalho', file: 'oak', tile: 4, roughness: 0.6, clearcoat: 0.12, edge: '#b48a5a' },
  { id: 'laminate', label: 'Tábuas claras', file: 'laminate', tile: 7, roughness: 0.6, clearcoat: 0.08, edge: '#a68461' },
  { id: 'walnut', label: 'Nogueira', file: 'walnut', tile: 4, roughness: 0.45, clearcoat: 0.3, edge: '#5a2a16' },
  { id: 'rustic', label: 'Madeira rústica', file: 'rustic', tile: 5, roughness: 0.8, clearcoat: 0, edge: '#4a2a17' },
  { id: 'marble', label: 'Mármore branco', file: 'marble', tile: 7, roughness: 0.2, clearcoat: 0.5, edge: '#d9d9db' },
  { id: 'white', label: 'Laca branca', file: 'white', tile: 8, roughness: 0.35, clearcoat: 0.35, edge: '#e8e6e2' },
  { id: 'concrete', label: 'Concreto', file: 'concrete', tile: 10, roughness: 0.9, clearcoat: 0, edge: '#8a8781' },
  { id: 'linen', label: 'Toalha de linho', file: 'linen', tile: 2.5, roughness: 0.96, clearcoat: 0, edge: '#d6c6ad' },
]

// ids antigos (versão anterior, texturas desenhadas) → novos
const SURFACE_ALIASES = { 'wood-light': 'oak', 'wood-dark': 'walnut' }

export function getSurface(id) {
  const key = SURFACE_ALIASES[id] || id
  return SURFACES.find((s) => s.id === key) || SURFACES[0]
}

export function surfaceTextureUrl(surface) {
  return surface.file ? assetUrl(`textures/${surface.file}.jpg`) : null
}

export function surfaceThumbUrl(surface) {
  return surface.file ? assetUrl(`textures/${surface.file}-thumb.jpg`) : null
}

// tamanho / giro da mesa (multiplicadores do tamanho padrão)
export const DEFAULT_TABLE = { tableWidth: 1, tableDepth: 1, tableRotation: 0 }

export function normalizeTable(saved = {}) {
  const n = (v, d, min, max) => {
    const x = Number(v)
    return Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : d
  }
  return {
    tableWidth: n(saved.tableWidth, 1, 0.3, 3),
    tableDepth: n(saved.tableDepth, 1, 0.3, 3),
    tableRotation: n(saved.tableRotation, 0, -45, 45),
  }
}


/*
  ==========================================================
  CENÁRIOS FOTOGRÁFICOS (fundo)

  Fotos reais de ambientes — "backplates" do Poly Haven, licença
  CC0. public/scenes/<id>.jpg (1600 px) + <id>-thumb.jpg.
  ==========================================================
*/
export const SCENE_PHOTOS = [
  /*
    zoom + focusY: a mesa cobre a metade de baixo do quadro, então a
    foto entra ampliada e alinhada para que a parte interessante
    (janela, bancada, jardim...) apareça logo acima da mesa.
    focusY: 0 = topo da foto, 1 = base.
  */
  { id: 'janela', label: 'Janela iluminada', zoom: 1.35, focusY: 0.75 },
  { id: 'cortina', label: 'Cortinas', zoom: 1.3, focusY: 0.7 },
  { id: 'cozinha', label: 'Cozinha', zoom: 1.35, focusY: 0.75 },
  { id: 'jardim', label: 'Jardim', zoom: 1.8, focusY: 0.97 },
  { id: 'sala', label: 'Sala de estar', zoom: 1.35, focusY: 0.7 },
  { id: 'sofa-rose', label: 'Sofá rosé', zoom: 1.3, focusY: 0.7 },
  { id: 'classico', label: 'Clássico escuro', zoom: 1.3, focusY: 0.75 },
]

export function getScenePhoto(id) {
  return SCENE_PHOTOS.find((p) => p.id === id) || null
}

export const scenePhotoUrl = (id) => assetUrl(`scenes/${id}.jpg`)
export const scenePhotoThumbUrl = (id) => assetUrl(`scenes/${id}-thumb.jpg`)

/*
  Cenários prontos: um clique aplica fundo + mesa (+ desfoque).
  "photo" = foto de ambiente; sem "photo" = estúdio em degradê.
*/
export const SCENE_PRESETS = [
  // estúdio (degradê)
  { id: 'studio-light', label: 'Estúdio claro', surface: 'none', gradient: { style: 'radial', from: '#FFFFFF', to: '#E7DED2', angle: 180 } },
  { id: 'studio-rose', label: 'Rosé', surface: 'none', gradient: { style: 'linear', from: '#FDEBF2', to: '#E6D5F1', angle: 160 } },
  { id: 'studio-dark', label: 'Estúdio escuro', surface: 'none', gradient: { style: 'radial', from: '#4B4559', to: '#15121C', angle: 180 } },
  { id: 'studio-wood', label: 'Estúdio + madeira', surface: 'oak', gradient: { style: 'linear', from: '#F6EFE6', to: '#DCCDBA', angle: 180 } },
  { id: 'studio-marble', label: 'Estúdio + mármore', surface: 'marble', gradient: { style: 'linear', from: '#FBFBFC', to: '#DCDCE2', angle: 180 } },

  // ambientes reais (foto + mesa combinando)
  { id: 'scene-janela', label: 'Janela', photo: 'janela', surface: 'white', blur: 0.35 },
  { id: 'scene-cortina', label: 'Cortinas', photo: 'cortina', surface: 'marble', blur: 0.3 },
  { id: 'scene-cozinha', label: 'Cozinha', photo: 'cozinha', surface: 'oak', blur: 0.4 },
  { id: 'scene-jardim', label: 'Jardim', photo: 'jardim', surface: 'rustic', blur: 0.45 },
  { id: 'scene-sala', label: 'Sala', photo: 'sala', surface: 'linen', blur: 0.4 },
  { id: 'scene-sofa', label: 'Sofá rosé', photo: 'sofa-rose', surface: 'laminate', blur: 0.35 },
  { id: 'scene-classico', label: 'Clássico', photo: 'classico', surface: 'walnut', blur: 0.4 },
]

// fundo resultante de um cenário pronto (mantém o que não muda)
export function applyPreset(background, preset) {
  const next = { ...background, surface: preset.surface }

  if (preset.photo) {
    return {
      ...next,
      type: 'image',
      image: scenePhotoUrl(preset.photo),
      scenePhoto: preset.photo,
      bgName: getScenePhoto(preset.photo)?.label || preset.label,
      fit: 'cover',
      zoom: getScenePhoto(preset.photo)?.zoom ?? 1,
      offsetXFrac: 0.5,
      offsetYFrac: getScenePhoto(preset.photo)?.focusY ?? 0.5,
      blur: preset.blur ?? 0,
    }
  }

  return { ...next, type: 'gradient', gradient: { ...preset.gradient } }
}

export function presetMatches(preset, background) {
  if (preset.photo) {
    return (
      background.type === 'image' &&
      background.scenePhoto === preset.photo &&
      getSurface(background.surface).id === preset.surface
    )
  }

  if (background.type !== 'gradient') return false
  const g = background.gradient || {}
  const p = preset.gradient

  return (
    getSurface(background.surface).id === preset.surface &&
    g.style === p.style &&
    (g.from || '').toUpperCase() === p.from.toUpperCase() &&
    (g.to || '').toUpperCase() === p.to.toUpperCase() &&
    Number(g.angle) === p.angle
  )
}


/* ---------- degradê: CSS (tela) e canvas (exportação) ---------- */

// mesma posição do centro do degradê radial nos dois casos
const RADIAL_CENTER_Y = 0.42

export function gradientCss(gradient = DEFAULT_GRADIENT) {
  const g = { ...DEFAULT_GRADIENT, ...gradient }

  if (g.style === 'radial') {
    return `radial-gradient(circle farthest-corner at 50% ${RADIAL_CENTER_Y * 100}%, ${g.from}, ${g.to})`
  }

  return `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`
}

/*
  Desenha o degradê num canvas 2D exatamente como o CSS acima:
  - linear: mesma regra do CSS para o comprimento da linha do
    degradê (|w·sen θ| + |h·cos θ|), centrada no quadro;
  - radial: círculo até o canto mais distante do centro.
*/
export function paintGradient(ctx, width, height, gradient = DEFAULT_GRADIENT) {
  const g = { ...DEFAULT_GRADIENT, ...gradient }
  let fill

  if (g.style === 'radial') {
    const cx = width / 2
    const cy = height * RADIAL_CENTER_Y
    const r = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy))

    fill = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
  } else {
    const a = (Number(g.angle) * Math.PI) / 180
    const dx = Math.sin(a)
    const dy = -Math.cos(a)
    const half = (Math.abs(width * dx) + Math.abs(height * dy)) / 2
    const cx = width / 2
    const cy = height / 2

    fill = ctx.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half)
  }

  fill.addColorStop(0, g.from)
  fill.addColorStop(1, g.to)

  ctx.fillStyle = fill
  ctx.fillRect(0, 0, width, height)
}

// CSS do fundo atrás do canvas 3D (cor sólida ou degradê)
// desfoque da foto de fundo (0–1) → pixels, proporcional à largura
export const BLUR_MAX_FRACTION = 0.012

export function blurPixels(background, width) {
  if (background.type !== 'image') return 0
  const b = Math.max(0, Math.min(1, Number(background.blur) || 0))
  return b * BLUR_MAX_FRACTION * width
}

export function backgroundCss(background) {
  if (background.type === 'gradient') return gradientCss(background.gradient)
  return background.color
}


/* ---------- sombra e posição ---------- */

export const DEFAULT_STAGE = {
  shadowOpacity: 0.55, // sombra de contato (embaixo do modelo)
  shadowBlur: 2.4, // suavidade da sombra de contato
  castShadow: 0, // sombra projetada pela luz (0 = desligada)
  lightAngle: 34, // direção da luz principal, em graus (volta completa)
  offsetX: 0, // posição do modelo no quadro: −0,4 a 0,4 da largura
  offsetY: 0, // −0,4 a 0,4 da altura (positivo = para cima)
}

export const OFFSET_LIMIT = 0.4

export function clampOffset(value) {
  const v = Number(value) || 0
  return Math.max(-OFFSET_LIMIT, Math.min(OFFSET_LIMIT, Math.round(v * 1000) / 1000))
}

// número válido ou o valor padrão (salvamentos antigos/corrompidos)
function num(value, fallback) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function normalizeStage(saved) {
  const s = { ...DEFAULT_STAGE, ...(saved || {}) }
  const d = DEFAULT_STAGE

  return {
    shadowOpacity: Math.max(0, Math.min(1, num(s.shadowOpacity, d.shadowOpacity))),
    shadowBlur: Math.max(0.5, Math.min(6, num(s.shadowBlur, d.shadowBlur))),
    castShadow: Math.max(0, Math.min(1, num(s.castShadow, d.castShadow))),
    lightAngle: ((num(s.lightAngle, d.lightAngle) % 360) + 360) % 360,
    offsetX: clampOffset(s.offsetX),
    offsetY: clampOffset(s.offsetY),
  }
}

// posição da luz principal a partir do ângulo (altura fixa)
export function lightPosition(angleDeg, radius = 3.6, height = 5) {
  const a = (angleDeg * Math.PI) / 180
  return [Math.cos(a) * radius, height, Math.sin(a) * radius]
}
