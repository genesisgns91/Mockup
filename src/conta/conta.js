import { useEffect, useState } from 'react'

/*
  ==========================================================
  CONTA E ASSINATURA (compartilhada com o Mockup 2D)

  O login, os planos, os limites, a marca d'água e a proteção das imagens
  vêm de UM arquivo só, publicado pelo Mockup 2D:
    https://genesisgns91.github.io/Mockup-2D/js/conta.js
  (carregado no index.html junto com data/planos.js e js/conta-config.js).
  Assim, uma conta e uma assinatura valem para o 2D e o 3D, e os downloads
  somam nos dois.

  Se esse arquivo não carregar (sem internet, testes, StackBlitz), tudo
  continua liberado como hoje: as funções abaixo simplesmente deixam passar.
  ==========================================================
*/

export const conta = () => (typeof window !== 'undefined' && window.AlmatieConta) || null

/* estado da conta para a interface (null = contas desligadas / ainda carregando) */
export function useConta() {
  const [estado, setEstado] = useState(() => conta()?.estado() || null)

  useEffect(() => {
    let off = null

    const liga = () => {
      const C = conta()
      if (!C || off) return
      setEstado(C.estado())
      off = C.on(setEstado)
    }

    if (conta()) liga()
    else window.addEventListener('almatie-conta', liga)

    return () => {
      window.removeEventListener('almatie-conta', liga)
      if (off) off()
    }
  }, [])

  return estado
}

/* confere o plano e conta o download. Devolve { ok, marca } */
export async function autorizar(opcoes) {
  const C = conta()
  if (!C) return { ok: true, marca: false }
  return C.autorizar(opcoes)
}

/* nível do modelo marcado no admin: 0 livre · 1 PRO · 2 ★ Premium
   (0 quando as cobranças estão desligadas ou para a conta de administrador) */
export function modeloNivel(id) {
  const C = conta()
  if (!C) return 0
  if (C.nivel3d) return C.nivel3d(id)
  return C.premium3d?.(id) ? 2 : 0
}

/* o modelo é PRO ou Premium? */
export const modeloPremium = (id) => modeloNivel(id) > 0

/* quem está usando recebe marca d'água nos arquivos? (pré-visualização) */
export const exigeMarca = () => Boolean(conta()?.estado().marca)

/* aplica a marca d'água numa imagem (data URL ou blob URL) e devolve um blob URL */
export async function marcarImagem(url) {
  const C = conta()
  if (!C) return url

  const img = await new Promise((resolve, reject) => {
    const i = new Image()
    i.onload = () => resolve(i)
    i.onerror = reject
    i.src = url
  })

  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight

  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)
  C.desenharMarca(ctx, canvas.width, canvas.height)

  const type = /^data:image\/jpe?g/.test(url) ? 'image/jpeg' : /^data:image\/webp/.test(url) ? 'image/webp' : 'image/png'
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.95))

  return URL.createObjectURL(blob)
}

/* item de marca d'água para os gabaritos (PDF/PNG), nas medidas da folha em mm */
export const marcaNaFolha = (larguraMm, alturaMm) => conta()?.marcaParaFolha(larguraMm, alturaMm) || null

/* marca d'água por cima da pré-visualização 3D (só para quem tem marca no plano) */
export const marcarPreview = (el) => conta()?.marcarPreview(el) || (() => {})

/* gabarito / DTF: confere o plano, conta 1 download e acrescenta a marca quando o plano exige */
export async function liberarGabarito(page, items) {
  const r = await autorizar({ tipo: 'arquivo' })
  if (!r.ok) return null

  if (!r.marca) return items

  const marca = marcaNaFolha(page.w, page.h)
  return marca ? [...items, marca] : items
}
