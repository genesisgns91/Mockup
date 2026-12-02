import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { MODELS, DEFAULT_MODEL_ID, MODEL_GROUPS, getModel } from '../src/config/models.js'
import { getModelsByGroup } from '../src/components/ModelPicker.jsx'

const publicDir = path.resolve(__dirname, '../public')

describe('catálogo de modelos', () => {
  it('o modelo padrão existe e está visível', () => {
    expect(MODELS[DEFAULT_MODEL_ID]).toBeDefined()
    expect(MODELS[DEFAULT_MODEL_ID].hidden).toBeFalsy()
  })

  it('a chave de cada modelo é igual ao seu id', () => {
    for (const [key, model] of Object.entries(MODELS)) {
      expect(model.id).toBe(key)
    }
  })

  it('todo modelo visível aponta para um arquivo 3D (.obj ou .glb) que existe em public/', () => {
    for (const model of Object.values(MODELS)) {
      if (model.hidden) continue

      const file = model.file || 'model.obj'
      expect(fs.existsSync(path.join(publicDir, file)), `${model.id}: ${file}`).toBe(true)
    }
  })

  it('todo modelo tem ao menos uma área de arte e uma parte colorível', () => {
    for (const model of Object.values(MODELS)) {
      expect(model.printZones.length, model.id).toBeGreaterThan(0)
      expect(model.colorParts.length, model.id).toBeGreaterThan(0)
    }
  })

  it('todo modelo visível tem miniatura', () => {
    for (const model of Object.values(MODELS)) {
      if (model.hidden) continue
      expect(fs.existsSync(path.join(publicDir, 'thumbnails', `${model.id}.png`)), model.id).toBe(true)
    }
  })

  it('os modelos que estavam com defeito voltaram para a lista', () => {
    const listed = getModelsByGroup().flatMap((g) => g.items.map((m) => m.id))

    for (const id of ['azulejoRetangular', 'mousepad', 'mochilaSaco', 'longDrinkTransparente', 'duasCanecasDif']) {
      expect(MODELS[id].hidden, id).toBeFalsy()
      expect(listed, id).toContain(id)
    }

    expect(listed).toContain(DEFAULT_MODEL_ID)
  })

  it('os modelos .glb ficam em public/models/, são leves e têm todas as peças citadas no catálogo', () => {
    const glbModels = Object.values(MODELS).filter((m) => m.file.endsWith('.glb'))
    expect(glbModels.length).toBeGreaterThan(0)

    for (const model of glbModels) {
      expect(model.file.startsWith('models/'), model.id).toBe(true)

      const buffer = fs.readFileSync(path.join(publicDir, model.file))
      expect(buffer.length, `${model.id}: arquivo grande demais`).toBeLessThan(1024 * 1024)

      // cabeçalho .glb: 12 bytes; depois o bloco JSON (tamanho + tipo + conteúdo)
      const jsonLength = buffer.readUInt32LE(12)
      const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'))

      expect(json.extensionsUsed || [], model.id).toContain('EXT_meshopt_compression')
      expect(json.animations, `${model.id}: animações não removidas`).toBeUndefined()

      const names = new Set(json.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name))
      // as partes de cor usam o nome sem o sufixo de cópia ("flipflop" vale para "flipflop.001")
      const baseNames = new Set([...names].map((n) => n.replace(/\.\d+$/, '')))

      for (const name of names) {
        // o leitor de .glb do three.js remove pontos/espaços dos nomes; só o sufixo de cópia
        // ("print.001") é aceito, porque o site recupera esse nome (gltfModel.js)
        expect(/\s/.test(name) || /\.(?!\d+$)/.test(name), `${model.id}: "${name}"`).toBe(false)
      }

      const referenced = [
        ...model.printZones.flatMap((z) => z.meshNames),
        ...model.colorParts.flatMap((p) => p.meshNames),
        ...(model.fixedParts || []).flatMap((p) => p.meshNames),
        ...(model.liningParts || []),
      ]

      for (const name of referenced) {
        expect(names.has(name) || baseNames.has(name), `${model.id}: peça "${name}" não existe em ${model.file}`).toBe(true)
      }
    }
  })

  it('modelo desconhecido cai no padrão', () => {
    expect(getModel('nao-existe').id).toBe(DEFAULT_MODEL_ID)
  })

  it('todo grupo usado existe na lista de categorias', () => {
    for (const model of Object.values(MODELS)) {
      expect(MODEL_GROUPS).toContain(model.group)
    }
  })
})
