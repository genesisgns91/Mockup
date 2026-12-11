import { describe, it, expect, vi, afterEach } from 'vitest'

const advance = vi.fn()
vi.mock('@react-three/fiber', () => ({ advance: (...a) => advance(...a) }))

import { espera, quadro } from '../src/utils/segundoPlano.js'

describe('geração com a aba em segundo plano', () => {
  afterEach(() => { vi.restoreAllMocks(); advance.mockClear() })

  it('quadro() termina e desenha a cena mesmo sem requestAnimationFrame (aba oculta)', async () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0)
    await quadro()
    expect(raf).not.toHaveBeenCalled()
    expect(advance).toHaveBeenCalledTimes(1)
  })

  it('quadro() usa o requestAnimationFrame com a aba visível', async () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 0 })
    await quadro()
    await espera(150)
    expect(advance).not.toHaveBeenCalled()
  })

  it('espera() resolve', async () => {
    const t0 = performance.now()
    await espera(20)
    expect(performance.now() - t0).toBeGreaterThanOrEqual(15)
  })
})
