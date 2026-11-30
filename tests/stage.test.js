import { describe, it, expect } from 'vitest'
import {
  SCENE_PRESETS,
  SURFACES,
  DEFAULT_STAGE,
  OFFSET_LIMIT,
  normalizeStage,
  gradientCss,
  paintGradient,
  presetMatches,
  backgroundCss,
  lightPosition,
} from '../src/utils/stage.js'
import { filterModels, getModelsByGroup } from '../src/components/ModelPicker.jsx'

function fakeCtx() {
  const calls = []
  const gradient = { stops: [], addColorStop(o, c) { this.stops.push([o, c]) } }
  return {
    calls,
    gradient,
    createLinearGradient: (...a) => { calls.push(['linear', ...a]); return gradient },
    createRadialGradient: (...a) => { calls.push(['radial', ...a]); return gradient },
    fillRect: (...a) => calls.push(['fillRect', ...a]),
    set fillStyle(v) { calls.push(['fillStyle', v]) },
  }
}

describe('cena: degradê, cenários, sombra e posição', () => {
  it('todo cenário pronto usa uma mesa que existe', () => {
    const ids = new Set(SURFACES.map((s) => s.id))
    for (const p of SCENE_PRESETS) expect(ids.has(p.surface), p.id).toBe(true)
    expect(SCENE_PRESETS.some((p) => p.surface === 'none')).toBe(true)
    expect(SCENE_PRESETS.some((p) => p.surface !== 'none')).toBe(true)
  })

  it('o CSS do degradê segue o tipo escolhido', () => {
    expect(gradientCss({ style: 'linear', from: '#fff', to: '#000', angle: 90 })).toBe('linear-gradient(90deg, #fff, #000)')
    expect(gradientCss({ style: 'radial', from: '#fff', to: '#000' })).toMatch(/^radial-gradient\(circle farthest-corner/)
    expect(backgroundCss({ type: 'color', color: '#123456' })).toBe('#123456')
  })

  it('o degradê linear da exportação tem a mesma linha do CSS', () => {
    // 180° (para baixo) num quadro 200×100: do meio do topo ao meio da base
    const ctx = fakeCtx()
    paintGradient(ctx, 200, 100, { style: 'linear', from: '#fff', to: '#000', angle: 180 })
    const [, x0, y0, x1, y1] = ctx.calls.find((c) => c[0] === 'linear')
    expect([x0, y0, x1, y1].map((v) => Math.round(v) + 0)).toEqual([100, 0, 100, 100])
    expect(ctx.gradient.stops).toEqual([[0, '#fff'], [1, '#000']])

    // 90° (para a direita): da borda esquerda à direita
    const ctx2 = fakeCtx()
    paintGradient(ctx2, 200, 100, { style: 'linear', from: '#fff', to: '#000', angle: 90 })
    const [, a0, b0, a1, b1] = ctx2.calls.find((c) => c[0] === 'linear')
    expect([a0, b0, a1, b1].map((v) => Math.round(v) + 0)).toEqual([0, 50, 200, 50])
  })

  it('o degradê radial vai até o canto mais distante', () => {
    const ctx = fakeCtx()
    paintGradient(ctx, 200, 100, { style: 'radial', from: '#fff', to: '#000' })
    const [, cx, cy, r0, , , r1] = ctx.calls.find((c) => c[0] === 'radial')
    expect(cx).toBe(100)
    expect(cy).toBeCloseTo(42)
    expect(r0).toBe(0)
    expect(r1).toBeCloseTo(Math.hypot(100, 58))
  })

  it('valores salvos inválidos voltam para faixas seguras', () => {
    const s = normalizeStage({ shadowOpacity: 5, shadowBlur: -1, castShadow: 'x', lightAngle: -30, offsetX: 3, offsetY: -9 })
    expect(s.shadowOpacity).toBe(1)
    expect(s.shadowBlur).toBe(0.5)
    expect(s.castShadow).toBe(0)
    expect(s.lightAngle).toBe(330)
    expect(s.offsetX).toBe(OFFSET_LIMIT)
    expect(s.offsetY).toBe(-OFFSET_LIMIT)
    expect(normalizeStage(undefined)).toEqual(DEFAULT_STAGE)
  })

  it('a luz padrão continua na posição de antes ([3, 5, 2])', () => {
    const [x, y, z] = lightPosition(DEFAULT_STAGE.lightAngle)
    expect(x).toBeCloseTo(3, 0)
    expect(y).toBe(5)
    expect(z).toBeCloseTo(2, 0)
  })

  it('reconhece o cenário aplicado', () => {
    const p = SCENE_PRESETS.find((x) => x.surface !== 'none')
    expect(presetMatches(p, { type: 'gradient', gradient: { ...p.gradient }, surface: p.surface })).toBe(true)
    expect(presetMatches(p, { type: 'color', gradient: { ...p.gradient }, surface: p.surface })).toBe(false)
  })
})

describe('busca de modelos', () => {
  const groups = getModelsByGroup()

  it('ignora acentos e maiúsculas', () => {
    const r = filterModels(groups, 'Todos', 'XICARA')
    expect(r.flatMap((g) => g.items.map((m) => m.id))).toContain('xicaraCha')
  })

  it('filtra por categoria', () => {
    const r = filterModels(groups, 'Bebidas', '')
    expect(r).toHaveLength(1)
    expect(r[0].group).toBe('Bebidas')
  })

  it('a caneca deitada está no catálogo', () => {
    const r = filterModels(groups, 'Todos', 'deitada')
    expect(r.flatMap((g) => g.items.map((m) => m.id))).toEqual(['canecaDeitada'])
  })
})

describe('cenários fotográficos e mesas', async () => {
  const { SCENE_PHOTOS, SURFACES, applyPreset, normalizeTable, getSurface, blurPixels } = await import('../src/utils/stage.js')
  const fs = await import('node:fs')
  const path = await import('node:path')
  const pub = path.resolve(__dirname, '../public')

  it('toda foto de ambiente e toda textura de mesa existem em public/', () => {
    for (const p of SCENE_PHOTOS) {
      expect(fs.existsSync(path.join(pub, 'scenes', `${p.id}.jpg`)), p.id).toBe(true)
      expect(fs.existsSync(path.join(pub, 'scenes', `${p.id}-thumb.jpg`)), p.id).toBe(true)
    }
    for (const s of SURFACES.filter((x) => x.file)) {
      expect(fs.existsSync(path.join(pub, 'textures', `${s.file}.jpg`)), s.id).toBe(true)
      expect(fs.existsSync(path.join(pub, 'textures', `${s.file}-thumb.jpg`)), s.id).toBe(true)
    }
    expect(fs.existsSync(path.join(pub, 'env', 'estudio.hdr'))).toBe(true)
  })

  it('cenário com foto vira fundo "Foto" com mesa, desfoque e enquadramento', () => {
    const bg = applyPreset({ type: 'color', color: '#fff' }, { photo: 'jardim', surface: 'rustic', blur: 0.4 })
    expect(bg.type).toBe('image')
    expect(bg.scenePhoto).toBe('jardim')
    expect(bg.image).toMatch(/scenes\/jardim\.jpg$/)
    expect(bg.surface).toBe('rustic')
    expect(bg.zoom).toBeGreaterThan(1)
    expect(blurPixels(bg, 1000)).toBeGreaterThan(0)
    expect(blurPixels({ ...bg, type: 'gradient' }, 1000)).toBe(0)
  })

  it('mesas antigas continuam funcionando e o tamanho fica em faixa segura', () => {
    expect(getSurface('wood-light').id).toBe('oak')
    expect(getSurface('inexistente').id).toBe('none')
    expect(normalizeTable({ tableWidth: 9, tableDepth: 'x', tableRotation: -90 })).toEqual({ tableWidth: 3, tableDepth: 1, tableRotation: -45 })
  })
})
