import { describe, it, expect } from 'vitest'
import { buildZip, crc32, slug } from '../src/utils/zip.js'
import { montarPares } from '../src/components/MassaModal.jsx'

describe('geração em massa', () => {
  it('modo completo: cada arte em todos os modelos', () => {
    const pares = montarPares([{ nome: 'a' }, { nome: 'b' }], ['m1', 'm2', 'm3'], 'completo')
    expect(pares).toHaveLength(6)
    expect(pares.filter((p) => p.indiceArte === 1).map((p) => p.modelId)).toEqual(['m1', 'm2', 'm3'])
  })

  it('modo aleatório: um mockup por arte, usando os modelos selecionados', () => {
    const pares = montarPares([{}, {}, {}, {}, {}], ['m1', 'm2'], 'aleatorio')
    expect(pares).toHaveLength(5)
    expect(pares.every((p) => ['m1', 'm2'].includes(p.modelId))).toBe(true)
    expect(new Set(pares.map((p) => p.modelId)).size).toBe(2)
  })

  it('ZIP válido com nomes em pasta', async () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
    const zip = await buildZip([{ name: '01-arte/caneca.png', blob: new Blob(['oi']) }])
    const b = new Uint8Array(await zip.arrayBuffer())
    expect([...b.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04])
    expect(slug('Caneca Mágica 325ml!')).toBe('caneca-magica-325ml')
  })
})
