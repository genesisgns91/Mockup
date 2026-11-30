import { useState } from 'react'
import { ZOOM_MIN, ZOOM_MAX } from '../../utils/exportLayout.js'
import { TabSection } from './Section.jsx'
import { BackgroundPositionPreview } from './BackgroundPositionPreview.jsx'
import {
  ScenePresets,
  GradientControls,
  SurfacePicker,
  TableSizeControls,
  ShadowControls,
  ScenePhotoPicker,
} from './SceneControls.jsx'
import { DEFAULT_STAGE, getSurface } from '../../utils/stage.js'


const TYPE_LABEL = { color: 'Cor', gradient: 'Degradê', image: 'Foto' }

/*
  ==========================================================
  CENÁRIO (passo 4)

  Organizado em três partes, na ordem em que se monta uma foto
  de produto:
    1. Ambiente — cenários prontos e o fundo (cor, degradê, foto)
    2. Mesa     — material e tamanho do tampo
    3. Luz      — sombra e direção da luz
  ==========================================================
*/
const PARTS = [
  { id: 'ambient', label: 'Ambiente' },
  { id: 'table', label: 'Mesa' },
  { id: 'light', label: 'Luz e sombra' },
]

export function BackgroundPane({
  background,
  bgDragActive,
  bgDropHandlers,
  currentTab,
  frameAspect,
  handleBgImageUpload,
  onEditBackground,
  setBackground,
  stage = DEFAULT_STAGE,
  setStage = () => {},
  tabbed,
}) {
  const [part, setPart] = useState('ambient')
  const surface = getSurface(background.surface)

  const setType = (type) => setBackground((b) => ({ ...b, type }))

  const removeImage = () =>
    setBackground((b) => ({
      ...b,
      type: 'gradient',
      image: null,
      bgName: null,
      scenePhoto: null,
      blur: 0,
    }))

  return (
    <TabSection
      mobileTab={currentTab}
      tabbed={tabbed}
      id="background"
      step={4}
      totalSteps={4}
      iconName="layers"
      icon="◉"
      title="Cenário"
      badge={{
        text: surface.id !== 'none'
          ? `${TYPE_LABEL[background.type] || 'Cor'} + mesa`
          : TYPE_LABEL[background.type] || 'Cor',
        done: background.type !== 'color' || surface.id !== 'none',
      }}
      description="Ambiente, mesa, luz e sombra."
    >

      <div className="scene-parts" role="tablist" aria-label="Partes do cenário">
        {PARTS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={part === p.id}
            className={part === p.id ? 'active' : ''}
            onClick={() => setPart(p.id)}
          >
            {p.label}
            {p.id === 'table' && surface.id !== 'none' && <i aria-hidden="true" />}
          </button>
        ))}
      </div>


      {part === 'ambient' && (
        <>
          <ScenePresets background={background} setBackground={setBackground} />

          <div className="scene-subtitle">
            <span>Fundo</span>
            <small>o que fica atrás do modelo</small>
          </div>

          <div className="segmented-control three-col">
            {['color', 'gradient', 'image'].map((t) => (
              <button
                key={t}
                type="button"
                className={background.type === t ? 'active' : ''}
                onClick={() => setType(t)}
              >
                {t === 'color' ? 'Cor sólida' : TYPE_LABEL[t]}
              </button>
            ))}
          </div>

          {background.type === 'gradient' && (
            <GradientControls background={background} setBackground={setBackground} />
          )}

          {background.type === 'color' && (
            <label className="color-picker">
              <span>Cor do ambiente</span>
              <div className="color-picker-control">
                <input
                  type="color"
                  value={background.color}
                  onChange={(e) => setBackground((b) => ({ ...b, color: e.target.value }))}
                />
                <span>{background.color.toUpperCase()}</span>
              </div>
            </label>
          )}

          {background.type === 'image' && (
            <>
              <ScenePhotoPicker background={background} setBackground={setBackground} />

              <label
                className={`upload-area small${bgDragActive ? ' drag-active' : ''}`}
                {...bgDropHandlers}
              >
                <input type="file" accept="image/*" onChange={handleBgImageUpload} hidden />

                {background.image && !background.scenePhoto ? (
                  <div className="uploaded-art">
                    <div className="upload-check">✓</div>
                    <div className="upload-info">
                      <strong>{background.bgName || 'Sua imagem'}</strong>
                      <span>Clique para trocar a imagem</span>
                    </div>
                    <span className="upload-change">Trocar</span>
                  </div>
                ) : (
                  <div className="upload-empty">
                    <span className="upload-icon">↑</span>
                    <strong>Usar uma foto sua</strong>
                    <span>Arraste aqui ou clique</span>
                  </div>
                )}
              </label>

              {background.image && (
                <>
                  <div className="bg-current">
                    <span>
                      Em uso: <strong>{background.bgName || 'imagem'}</strong>
                    </span>
                    <button
                      type="button"
                      className="btn-remove"
                      onClick={removeImage}
                      aria-label="Remover imagem de fundo"
                    >
                      🗑 Remover
                    </button>
                  </div>

                  <div className="range-field">
                    <div className="range-header">
                      <span>Desfoque do fundo</span>
                      <strong>
                        {background.blur ? `${Math.round(background.blur * 100)}%` : 'Nítido'}
                      </strong>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={background.blur || 0}
                      onChange={(e) => setBackground((b) => ({ ...b, blur: Number(e.target.value) }))}
                    />
                    <p className="range-hint">
                      Simula a profundidade de campo de uma câmera: o produto fica em destaque.
                    </p>
                  </div>

                  <details className="scene-more">
                    <summary>Encaixe, zoom e posição da foto</summary>

                    <BackgroundPositionPreview
                      background={background}
                      setBackground={setBackground}
                      aspect={frameAspect || 16 / 10}
                    />

                    <div className="bg-actions">
                      <button type="button" className="btn btn-primary bg-action-main" onClick={onEditBackground}>
                        ✥ Ajustar direto na cena
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() =>
                          setBackground((b) => ({ ...b, fit: 'cover', zoom: 1, offsetXFrac: 0.5, offsetYFrac: 0.5 }))
                        }
                      >
                        ⟲ Centralizar
                      </button>
                    </div>

                    <div className="field-group">
                      <div className="field-label">
                        <span>Encaixe</span>
                        <small>como a foto preenche o quadro</small>
                      </div>
                      <div className="segmented-control four-col">
                        {[
                          ['cover', 'Cobrir'],
                          ['contain', 'Conter'],
                          ['width', 'Largura'],
                          ['height', 'Altura'],
                        ].map(([fit, label]) => (
                          <button
                            key={fit}
                            type="button"
                            className={background.fit === fit ? 'active' : ''}
                            onClick={() => setBackground((b) => ({ ...b, fit }))}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="range-field">
                      <div className="range-header">
                        <span>Zoom da foto</span>
                        <strong>{Math.round((background.zoom || 1) * 100)}%</strong>
                      </div>
                      <input
                        type="range"
                        min={ZOOM_MIN}
                        max={ZOOM_MAX}
                        step="0.01"
                        value={background.zoom || 1}
                        onChange={(e) => setBackground((b) => ({ ...b, zoom: Number(e.target.value) }))}
                      />
                    </div>

                    <label className="color-picker">
                      <span>Cor ao redor da foto</span>
                      <div className="color-picker-control">
                        <input
                          type="color"
                          value={background.color}
                          onChange={(e) => setBackground((b) => ({ ...b, color: e.target.value }))}
                        />
                        <span>{background.color.toUpperCase()}</span>
                      </div>
                    </label>
                  </details>
                </>
              )}
            </>
          )}
        </>
      )}


      {part === 'table' && (
        <>
          <SurfacePicker background={background} setBackground={setBackground} />
          {surface.id !== 'none' && (
            <TableSizeControls background={background} setBackground={setBackground} />
          )}
        </>
      )}


      {part === 'light' && <ShadowControls stage={stage} setStage={setStage} />}

    </TabSection>
  )
}
