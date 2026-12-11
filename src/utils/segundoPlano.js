/*
  ==========================================================
  ESPERAS QUE FUNCIONAM COM A ABA EM SEGUNDO PLANO
  ----------------------------------------------------------
  Com a aba oculta (minimizada ou outra aba aberta), o navegador:
    - para o requestAnimationFrame (a cena 3D deixa de desenhar);
    - atrasa o setTimeout da página para 1 vez por segundo, e no
      Chrome, depois de alguns minutos, para 1 vez por minuto.
  Aqui:
    - espera(ms) usa um timer dentro de um Web Worker, que não sofre
      esse atraso;
    - quadro() usa o requestAnimationFrame quando a aba está visível
      e, se ele não vier (aba oculta), desenha o quadro na mão com
      advance() do react-three-fiber.
  ==========================================================
*/
import { advance } from '@react-three/fiber'

let worker = null
let seq = 0
const pendentes = new Map()

function criarWorker() {
  if (worker !== null) return worker
  try {
    const codigo = 'onmessage=(e)=>{setTimeout(()=>postMessage(e.data[0]),e.data[1])}'
    const url = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' }))
    worker = new Worker(url)
    worker.onmessage = (e) => {
      const r = pendentes.get(e.data)
      if (r) { pendentes.delete(e.data); r() }
    }
  } catch {
    worker = false // sem Worker: cai no setTimeout normal
  }
  return worker
}

export function espera(ms) {
  const w = criarWorker()
  if (!w) return new Promise((r) => setTimeout(r, ms))
  return new Promise((r) => {
    const id = ++seq
    pendentes.set(id, r)
    w.postMessage([id, ms])
  })
}

export function quadro() {
  return new Promise((resolve) => {
    let feito = false
    const fim = () => { if (!feito) { feito = true; resolve() } }
    if (!document.hidden) requestAnimationFrame(fim)
    // aba oculta (ou rAF parado): desenha o quadro manualmente
    espera(document.hidden ? 16 : 120).then(() => {
      if (feito) return
      try { advance(performance.now()) } catch { /* sem cena */ }
      fim()
    })
  })
}
