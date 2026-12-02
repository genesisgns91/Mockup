import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { planRim, splitRim, addOutsideRim, RIM_OUTSIDE_MM } from '../src/components/scene/rim.js'
import { resolvePartColor, METAL_FINISHES } from '../src/components/scene/materials.js'
import { MODELS } from '../src/config/models.js'

// "caneca" de teste: um cilindro aberto de 10 de altura (y de 0 a 10)
const cylinder = (x = 0) => {
  const g = new THREE.CylinderGeometry(2, 2, 10, 24, 10, true).toNonIndexed()
  g.translate(x, 5, 0)
  return g
}

describe('borda da caneca', () => {
  it('separa só os triângulos do topo em um 2º grupo', () => {
    const g = cylinder()
    const split = splitRim(g, 9)

    expect(split.groups).toHaveLength(2)
    expect(split.groups[0].count + split.groups[1].count).toBe(g.attributes.position.count)

    const pos = split.attributes.position
    for (let i = split.groups[1].start; i < split.groups[1].start + split.groups[1].count; i++) {
      expect(pos.getY(i)).toBeGreaterThanOrEqual(9 - 1e-6)
    }
  })

  it('funciona com geometria indexada (.glb)', () => {
    const g = new THREE.CylinderGeometry(2, 2, 10, 24, 10, true)
    g.translate(0, 5, 0)
    const split = splitRim(g, 9)

    expect(split.index.count).toBe(g.index.count)
    expect(split.groups[1].count).toBeGreaterThan(0)
  })

  it('mede o topo de cada caneca separadamente (kits)', () => {
    const a = { geometry: cylinder(0) }
    const b = { geometry: cylinder(20) }
    const low = { geometry: cylinder(20).translate(0, -4, 0) } // peça que não chega ao topo da caneca B

    const plan = planRim([{ mesh: a, rim: true }, { mesh: b, rim: true }, { mesh: low, rim: true }])

    expect(plan.get(a)).toBeCloseTo(10 - 10 * 0.035)
    expect(plan.get(b)).toBeCloseTo(10 - 14 * 0.035)
    expect(plan.has(low)).toBe(false)
  })

  it('as canecas com borda têm a parte "Borda", que acompanha a parte interna', () => {
    for (const id of ['single', 'duo', 'canecaCasal', 'canecaReta']) {
      const rim = MODELS[id].colorParts.find((p) => p.key === 'rim')
      expect(MODELS[id].rimBand, id).toBe(true)
      expect(rim.label).toBe('Borda')
      expect(rim.follows).toBe('inside')
    }
  })
})

describe('cores metálicas', () => {
  it('prata e dourado viram metal; cores comuns continuam como estão', () => {
    expect(resolvePartColor('dourado')).toEqual({ hex: METAL_FINISHES.dourado.hex, metal: 'dourado' })
    expect(resolvePartColor('prata').metal).toBe('prata')
    expect(resolvePartColor('#ff0000')).toEqual({ hex: '#ff0000', metal: null })
    expect(resolvePartColor(undefined, '#123456').hex).toBe('#123456')
  })
})

describe('borda por fora', () => {
  it('troca a cor (e o metal) só acima da altura da faixa, no shader da área impressa', () => {
    const mat = new THREE.MeshPhysicalMaterial()
    addOutsideRim(mat, { hex: '#d8ac3a', metal: 'dourado' }, 0.5, 18.5)

    const shader = {
      uniforms: {},
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    }
    mat.onBeforeCompile(shader)

    expect(shader.uniforms.uRimY.value).toBe(18.5)
    expect(shader.uniforms.uRimMetal.value).toBe(1)
    expect(shader.vertexShader).toContain('vRimY = position.y;')
    expect(shader.fragmentShader).toContain('step(uRimY, vRimY)')
    expect(shader.fragmentShader).toContain('metalnessFactor = mix(')
    expect(RIM_OUTSIDE_MM).toBe(3)
  })
})
