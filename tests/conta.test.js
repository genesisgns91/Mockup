import { afterEach, describe, expect, it, vi } from 'vitest'
import { autorizar, exigeMarca, liberarGabarito, modeloNivel, modeloPremium } from '../src/conta/conta.js'

/*
  A conta vem de um arquivo do Mockup 2D (window.AlmatieConta).
  Sem ele (testes, StackBlitz, sem internet) tudo continua liberado.
*/

const page = { w: 210, h: 297 }
const items = [{ x: 10, y: 10, w: 50, h: 50 }]

afterEach(() => {
  delete window.AlmatieConta
})

describe('conta compartilhada com o Mockup 2D', () => {
  it('sem o arquivo da conta, tudo continua liberado e sem marca', async () => {
    expect(await autorizar({ tipo: 'imagem' })).toEqual({ ok: true, marca: false })
    expect(await liberarGabarito(page, items)).toBe(items)
    expect(modeloPremium('single')).toBe(false)
    expect(exigeMarca()).toBe(false)
  })

  it('plano grátis: o gabarito ganha o item da marca d\'água', async () => {
    const marca = { id: '__marca', x: 180, y: 285, w: 20, h: 7 }
    window.AlmatieConta = {
      autorizar: vi.fn(async () => ({ ok: true, marca: true })),
      marcaParaFolha: vi.fn(() => marca),
      estado: () => ({ marca: true }),
      premium3d: (id) => id === 'trio',
      nivel3d: (id) => ({ trio: 2, duo: 1 }[id] || 0),
    }

    const r = await liberarGabarito(page, items)

    expect(window.AlmatieConta.autorizar).toHaveBeenCalledWith({ tipo: 'arquivo' })
    expect(window.AlmatieConta.marcaParaFolha).toHaveBeenCalledWith(210, 297)
    expect(r).toEqual([...items, marca])
    expect(modeloPremium('trio')).toBe(true)
    expect(modeloPremium('single')).toBe(false)
    expect(modeloNivel('duo')).toBe(1)
    expect(modeloNivel('trio')).toBe(2)
    expect(modeloNivel('single')).toBe(0)
    expect(exigeMarca()).toBe(true)
  })

  it('limite do plano atingido: não gera o arquivo', async () => {
    window.AlmatieConta = { autorizar: async () => ({ ok: false }) }

    expect(await liberarGabarito(page, items)).toBeNull()
  })
})
