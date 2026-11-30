import {
  SCENE_PRESETS,
  SCENE_PHOTOS,
  SURFACES,
  DEFAULT_STAGE,
  DEFAULT_TABLE,
  applyPreset,
  gradientCss,
  getSurface,
  presetMatches,
  scenePhotoThumbUrl,
  surfaceThumbUrl,
} from '../../utils/stage.js'


function SubTitle({ children, hint }) {
  return (
    <div className="scene-subtitle">
      <span>{children}</span>
      {hint && <small>{hint}</small>}
    </div>
  )
}


/* ---------- cenários prontos ---------- */

function swatchStyle(surface) {
  const url = surfaceThumbUrl(surface)
  return url
    ? { backgroundImage: `url(${url})`, backgroundSize: 'cover' }
    : { background: 'repeating-linear-gradient(45deg, #fff 0 6px, #f1ece4 6px 12px)' }
}

function PresetCard({ preset, active, onApply }) {
  const surface = getSurface(preset.surface)
  const art = preset.photo
    ? { backgroundImage: `url(${scenePhotoThumbUrl(preset.photo)})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: gradientCss(preset.gradient) }

  return (
    <button
      type="button"
      className={`scene-preset${active ? ' active' : ''}`}
      onClick={() => onApply(preset)}
      aria-pressed={active}
      title={preset.label}
    >
      <span className="scene-preset-art" style={art}>
        {surface.id !== 'none' && (
          <span className="scene-preset-table" style={swatchStyle(surface)} />
        )}
        <span className="scene-preset-mug" aria-hidden="true" />
      </span>
      <span className="scene-preset-name">{preset.label}</span>
    </button>
  )
}

export function ScenePresets({ background, setBackground }) {
  const apply = (preset) => setBackground((b) => applyPreset(b, preset))

  const groups = [
    { title: 'Ambientes reais', items: SCENE_PRESETS.filter((p) => p.photo) },
    { title: 'Estúdio', items: SCENE_PRESETS.filter((p) => !p.photo) },
  ]

  return (
    <div className="scene-block">
      <SubTitle hint="um clique aplica fundo + mesa">Cenários prontos</SubTitle>

      {groups.map((g) => (
        <div key={g.title} className="scene-preset-group">
          <span className="scene-preset-group-title">{g.title}</span>
          <div className="scene-preset-grid">
            {g.items.map((preset) => (
              <PresetCard
                key={preset.id}
                preset={preset}
                active={presetMatches(preset, background)}
                onApply={apply}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}


/* ---------- fotos de ambiente (fundo tipo "Foto") ---------- */

export function ScenePhotoPicker({ background, setBackground }) {
  return (
    <div className="scene-photo-grid" role="list" aria-label="Fotos de ambiente">
      {SCENE_PHOTOS.map((photo) => {
        const active = background.scenePhoto === photo.id
        return (
          <button
            key={photo.id}
            type="button"
            role="listitem"
            className={`scene-photo${active ? ' active' : ''}`}
            aria-pressed={active}
            title={photo.label}
            onClick={() =>
              setBackground((b) =>
                applyPreset(b, { photo: photo.id, surface: getSurface(b.surface).id, blur: b.blur || 0.3 })
              )
            }
          >
            <img src={scenePhotoThumbUrl(photo.id)} alt="" loading="lazy" />
            <span>{photo.label}</span>
          </button>
        )
      })}
    </div>
  )
}


/* ---------- degradê ---------- */

const ANGLES = [
  { value: 180, label: '↓' },
  { value: 135, label: '↘' },
  { value: 90, label: '→' },
  { value: 45, label: '↗' },
]

export function GradientControls({ background, setBackground }) {
  const g = background.gradient

  const set = (patch) =>
    setBackground((b) => ({ ...b, gradient: { ...b.gradient, ...patch } }))

  return (
    <div className="gradient-controls">

      <div className="gradient-preview" style={{ background: gradientCss(g) }} />

      <div className="segmented-control">
        <button type="button" className={g.style === 'linear' ? 'active' : ''} onClick={() => set({ style: 'linear' })}>
          Linear
        </button>
        <button type="button" className={g.style === 'radial' ? 'active' : ''} onClick={() => set({ style: 'radial' })}>
          Radial (luz no centro)
        </button>
      </div>

      <div className="gradient-colors">
        <label className="color-picker compact">
          <span>{g.style === 'radial' ? 'Centro' : 'Início'}</span>
          <div className="color-picker-control">
            <input type="color" value={g.from} onChange={(e) => set({ from: e.target.value })} />
            <span>{g.from.toUpperCase()}</span>
          </div>
        </label>

        <button
          type="button"
          className="gradient-swap"
          onClick={() => set({ from: g.to, to: g.from })}
          aria-label="Inverter as cores"
          title="Inverter as cores"
        >
          ⇄
        </button>

        <label className="color-picker compact">
          <span>{g.style === 'radial' ? 'Bordas' : 'Fim'}</span>
          <div className="color-picker-control">
            <input type="color" value={g.to} onChange={(e) => set({ to: e.target.value })} />
            <span>{g.to.toUpperCase()}</span>
          </div>
        </label>
      </div>

      {g.style === 'linear' && (
        <div className="range-field">
          <div className="range-header">
            <span>Direção</span>
            <strong>{Math.round(g.angle)}°</strong>
          </div>

          <div className="gradient-angles">
            {ANGLES.map((a) => (
              <button
                key={a.value}
                type="button"
                className={Number(g.angle) === a.value ? 'active' : ''}
                onClick={() => set({ angle: a.value })}
                aria-label={`${a.value} graus`}
              >
                {a.label}
              </button>
            ))}
          </div>

          <input
            type="range"
            min="0"
            max="360"
            step="1"
            value={g.angle}
            onChange={(e) => set({ angle: Number(e.target.value) })}
          />
        </div>
      )}
    </div>
  )
}


/* ---------- mesa ---------- */

export function SurfacePicker({ background, setBackground }) {
  const current = getSurface(background.surface).id

  return (
    <div className="scene-block">
      <SubTitle hint="texturas fotográficas reais">Material da mesa</SubTitle>

      <div className="surface-grid">
        {SURFACES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`surface-option${current === s.id ? ' active' : ''}`}
            onClick={() => setBackground((b) => ({ ...b, surface: s.id }))}
            aria-pressed={current === s.id}
          >
            <span className="surface-swatch" style={swatchStyle(s)} />
            <span>{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function TableSizeControls({ background, setBackground }) {
  const set = (patch) => setBackground((b) => ({ ...b, ...patch }))
  const pct = (v) => `${Math.round((v ?? 1) * 100)}%`
  const isDefault =
    (background.tableWidth ?? 1) === 1 &&
    (background.tableDepth ?? 1) === 1 &&
    (background.tableRotation ?? 0) === 0

  return (
    <div className="scene-block">
      <SubTitle hint="encaixe a mesa na foto de fundo">Tamanho e posição</SubTitle>

      <Range
        label="Largura"
        value={background.tableWidth ?? 1}
        display={pct(background.tableWidth)}
        min={0.3}
        max={3}
        step={0.05}
        onChange={(v) => set({ tableWidth: v })}
      />

      <Range
        label="Profundidade"
        value={background.tableDepth ?? 1}
        display={pct(background.tableDepth)}
        min={0.3}
        max={3}
        step={0.05}
        onChange={(v) => set({ tableDepth: v })}
        hint="Até onde a mesa vai atrás do produto: menor = a borda de trás aparece."
      />

      <Range
        label="Giro da mesa"
        value={background.tableRotation ?? 0}
        display={`${Math.round(background.tableRotation ?? 0)}°`}
        min={-45}
        max={45}
        step={1}
        onChange={(v) => set({ tableRotation: v })}
      />

      <button
        type="button"
        className="btn btn-secondary scene-reset"
        disabled={isDefault}
        onClick={() => set({ ...DEFAULT_TABLE })}
      >
        ⟲ Tamanho padrão
      </button>
    </div>
  )
}


/* ---------- sombra ---------- */

function Range({ label, value, display, min, max, step, onChange, hint }) {
  return (
    <div className="range-field">
      <div className="range-header">
        <span>{label}</span>
        <strong>{display}</strong>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <p className="range-hint">{hint}</p>}
    </div>
  )
}

export function ShadowControls({ stage, setStage }) {
  const set = (patch) => setStage((st) => ({ ...st, ...patch }))
  const pct = (v) => `${Math.round(v * 100)}%`

  const isDefault =
    stage.shadowOpacity === DEFAULT_STAGE.shadowOpacity &&
    stage.shadowBlur === DEFAULT_STAGE.shadowBlur &&
    stage.castShadow === DEFAULT_STAGE.castShadow &&
    stage.lightAngle === DEFAULT_STAGE.lightAngle

  return (
    <div className="scene-block">
      <SubTitle hint="vale também para a exportação">Sombra</SubTitle>

      <Range
        label="Sombra de contato"
        value={stage.shadowOpacity}
        display={pct(stage.shadowOpacity)}
        min={0}
        max={1}
        step={0.01}
        onChange={(v) => set({ shadowOpacity: v })}
        hint="A sombra logo embaixo do modelo (0% = sem sombra)."
      />

      <Range
        label="Suavidade"
        value={stage.shadowBlur}
        display={stage.shadowBlur <= 1.2 ? 'Nítida' : stage.shadowBlur >= 4 ? 'Bem suave' : 'Suave'}
        min={0.5}
        max={6}
        step={0.1}
        onChange={(v) => set({ shadowBlur: v })}
      />

      <Range
        label="Sombra projetada"
        value={stage.castShadow}
        display={stage.castShadow ? pct(stage.castShadow) : 'Desligada'}
        min={0}
        max={0.8}
        step={0.01}
        onChange={(v) => set({ castShadow: v })}
        hint="Sombra comprida, na direção oposta à luz."
      />

      <Range
        label="Direção da luz"
        value={stage.lightAngle}
        display={`${Math.round(stage.lightAngle)}°`}
        min={0}
        max={359}
        step={1}
        onChange={(v) => set({ lightAngle: v })}
      />

      <button
        type="button"
        className="btn btn-secondary scene-reset"
        disabled={isDefault}
        onClick={() =>
          set({
            shadowOpacity: DEFAULT_STAGE.shadowOpacity,
            shadowBlur: DEFAULT_STAGE.shadowBlur,
            castShadow: DEFAULT_STAGE.castShadow,
            lightAngle: DEFAULT_STAGE.lightAngle,
          })
        }
      >
        ⟲ Sombra padrão
      </button>
    </div>
  )
}
