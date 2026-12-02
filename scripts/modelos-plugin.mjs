/*
  Publica /modelos.json junto com o site (npm run build).
  O admin do Mockup 2D lê essa lista para você marcar quais modelos 3D são ★ premium.
*/
import { pathToFileURL } from 'node:url'
import path from 'node:path'

export default function modelosJson() {
  return {
    name: 'almatie-modelos-json',
    apply: 'build',
    async generateBundle() {
      const url = pathToFileURL(path.resolve('src/config/models.js')).href + '?t=' + Date.now()
      const { MODELS } = await import(url)
      const base = 'https://genesisgns91.github.io/Mockup/thumbnails/'
      const lista = Object.values(MODELS)
        .filter((m) => !m.hidden)
        .map((m) => ({ id: m.id, nome: m.name, grupo: m.group || 'Outros', thumb: base + m.id + '.png' }))

      this.emitFile({ type: 'asset', fileName: 'modelos.json', source: JSON.stringify(lista, null, 1) })
    },
  }
}
