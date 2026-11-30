/*
  ==========================================================
  OTIMIZADOR DE MODELOS 3D (.glb)

  Uso (as ferramentas são instaladas só na hora, sem entrar no
  package.json — assim o deploy e o StackBlitz continuam leves):

    npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
    npm run models:optimize -- "<pasta com os .glb originais>"

  Lê os arquivos de origem listados em SOURCES (abaixo), limpa e
  comprime cada um e grava o resultado em public/models/<saída>.glb.

  O que é feito em cada modelo:
    1. Remove animações e "shape keys" (morph targets) — sobras da
       simulação de tecido do Blender. A forma final (último quadro
       da simulação) é gravada direto na malha.
    2. Remove peças duplicadas/sobrepostas e peças auxiliares que o
       site não usa (ex.: "decal", cópia da área de arte).
    3. Remove materiais e atributos que o site não usa (cores por
       vértice, etc.) — o site aplica os próprios materiais — e traz
       de volta para 0–1 as UVs deslocadas (ex.: contracapa do
       caderno), para a arte aparecer.
    4. Aplica posição/rotação/escala de cada peça na própria malha
       (todas as peças ficam no mesmo sistema de coordenadas, como
       nos .obj) e junta peças repetidas com o mesmo nome.
    5. Junta vértices idênticos, reordena para a GPU e comprime
       (quantização + EXT_meshopt_compression).

  O site lê esses arquivos com GLTFLoader + MeshoptDecoder (já
  incluído no three.js, sem CDN) — ver src/components/scene/Mug.jsx.
  ==========================================================
*/

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

let NodeIO, ALL_EXTENSIONS, clearNodeTransform, dedup, flatten, joinPrimitives, meshopt, prune, weld, MeshoptEncoder

try {
  ({ NodeIO } = await import('@gltf-transform/core'))
  ;({ ALL_EXTENSIONS } = await import('@gltf-transform/extensions'))
  ;({ clearNodeTransform, dedup, flatten, joinPrimitives, meshopt, prune, weld } = await import('@gltf-transform/functions'))
  ;({ MeshoptEncoder } = await import('meshoptimizer'))
} catch {
  console.error(
    'Ferramentas não instaladas. Rode antes:\n' +
    '  npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer'
  )
  process.exit(1)
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.resolve(__dirname, '../public/models')

const KEEP_ATTRIBUTES = new Set(['POSITION', 'NORMAL', 'TEXCOORD_0'])

/*
  src: nome do arquivo original · out: nome final (public/models/)
  drop: peças removidas · rename: nome antigo → novo (nomes iguais
  são unidos numa peça só) · morph: 'last' grava o último quadro da
  simulação de tecido.
*/
export const SOURCES = [
  { src: 'model.glb', out: 'caneca-larga.glb', drop: ['decal'] },
  { src: 'model (1).glb', out: 'garrafa-tampa-esportiva.glb' },
  {
    src: 'model (2).glb', out: 'garrafa-canudo.glb',
    // a tampa, o aro, a alça e o canudo estavam duplicados (2 cópias sobrepostas, giradas 90°)
    drop: ['cap.001', 'border.001', 'hook.001', 'straw.001'],
    rename: { 'bottle.001': 'rim' },
  },
  { src: 'model (3).glb', out: 'squeeze-bico.glb' },
  { src: 'model (4).glb', out: 'camiseta-cabide.glb' },
  { src: 'model (5).glb', out: 'agenda-elastico.glb' },
  { src: 'model (6).glb', out: 'garrafa-termica.glb' },
  { src: 'model (7).glb', out: 'caderno-espiral.glb' },
  { src: 'model (8).glb', out: 'caneca-tampa.glb', rename: { 'lid.001': 'lid', 'sealing.001': 'sealing' } },
  { src: 'model (9).glb', out: 'caneca-bojuda.glb' },
  { src: 'model (10).glb', out: 'xicara-cha.glb' },
  { src: 'model (11).glb', out: 'ecobag-larga.glb' },
  { src: 'model (12).glb', out: 'ecobag-alta.glb' },
  { src: 'model (13).glb', out: 'chaveiro-almofada-2.glb' },
  { src: 'model (14).glb', out: 'camiseta-raglan.glb', morph: 'last' },
  { src: 'model (15).glb', out: 'polo.glb' },
  { src: 'model (16).glb', out: 'camiseta-gola-v.glb' },
  { src: 'model (17).glb', out: 'camiseta-manga-longa.glb' },
  { src: 'model (18).glb', out: 'camiseta-raglan-cabide.glb' },
  { src: 'model (19).glb', out: 'caneca-bojuda-2.glb' },
  { src: 'model (20).glb', out: 'cropped.glb' },
  { src: 'model (21).glb', out: 'polo-feminina.glb', morph: 'last' },
  { src: 'model (22).glb', out: 'moletom.glb' },
  { src: 'model (23).glb', out: 'caneca-reta.glb', drop: ['decal'] },
  { src: 'model (24).glb', out: 'chaveiro-osso.glb' },
  { src: 'model (25).glb', out: 'regata.glb' },
  { src: 'model (26).glb', out: 'prato-suporte.glb' },
]

function bakeMorphTargets(doc, mode) {
  for (const mesh of doc.getRoot().listMeshes()) {
    const prims = mesh.listPrimitives()
    const targetCount = prims[0]?.listTargets().length || 0
    if (!targetCount) continue

    let weights = mesh.getWeights()

    if (mode === 'last') {
      weights = new Array(targetCount).fill(0)
      weights[targetCount - 1] = 1
    }

    for (const prim of prims) {
      prim.listTargets().forEach((target, t) => {
        const w = weights[t] || 0

        if (w) {
          for (const semantic of ['POSITION', 'NORMAL']) {
            const base = prim.getAttribute(semantic)
            const delta = target.getAttribute(semantic)
            if (!base || !delta) continue

            const a = base.getArray().slice()
            const d = delta.getArray()
            for (let i = 0; i < a.length; i++) a[i] += d[i] * w
            base.setArray(a)
          }
        }

        prim.removeTarget(target)
        target.dispose()
      })

      const normal = prim.getAttribute('NORMAL')
      if (normal) {
        const n = normal.getArray().slice()
        for (let i = 0; i < n.length; i += 3) {
          const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
          n[i] /= len; n[i + 1] /= len; n[i + 2] /= len
        }
        normal.setArray(n)
      }
    }

    mesh.setWeights([])
  }
}

function stats(doc) {
  let vertices = 0
  let meshes = 0
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh()
    if (!mesh) continue
    meshes++
    for (const p of mesh.listPrimitives()) vertices += p.getAttribute('POSITION').getCount()
  }
  return { vertices, meshes }
}

async function optimize(io, srcDir, spec) {
  const doc = await io.read(path.join(srcDir, spec.src))
  const root = doc.getRoot()
  const before = stats(doc)

  // 1. animações e shape keys
  root.listAnimations().forEach((a) => {
    a.listChannels().forEach((c) => c.dispose())
    a.listSamplers().forEach((s) => s.dispose())
    a.dispose()
  })
  bakeMorphTargets(doc, spec.morph || 'default')

  // 2. peças removidas (e nós vazios, sem malha — "Empty" do Blender)
  const drop = new Set(spec.drop || [])
  root.listNodes().forEach((node) => {
    if (drop.has(node.getName())) node.dispose()
  })
  root.listNodes().forEach((node) => {
    if (!node.getMesh() && !node.listChildren().length) node.dispose()
  })

  // 3. materiais e atributos não usados
  root.listMaterials().forEach((m) => m.dispose())
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      for (const semantic of prim.listSemantics()) {
        if (!KEEP_ATTRIBUTES.has(semantic)) prim.setAttribute(semantic, null)
      }
    }
  }
  await doc.transform(prune())

  // 3b. UV inteira fora do quadro 0–1 (ex.: 1–2) volta para 0–1,
  //     senão a arte anexada não aparece naquela peça
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const uv = prim.getAttribute('TEXCOORD_0')
      if (!uv) continue

      const [minU, minV] = uv.getMin([])
      const [maxU, maxV] = uv.getMax([])
      const shiftU = Math.floor(minU + 1e-4)
      const shiftV = Math.floor(minV + 1e-4)

      if ((shiftU || shiftV) && maxU - shiftU <= 1 + 1e-4 && maxV - shiftV <= 1 + 1e-4) {
        const a = uv.getArray().slice()
        for (let i = 0; i < a.length; i += 2) { a[i] -= shiftU; a[i + 1] -= shiftV }
        uv.setArray(a)
      }
    }
  }

  // 4. transformações aplicadas na malha + nomes
  await doc.transform(flatten())

  const usage = new Map()
  for (const node of root.listNodes()) {
    const mesh = node.getMesh()
    if (mesh) usage.set(mesh, (usage.get(mesh) || 0) + 1)
  }

  const byName = new Map()

  for (const node of root.listNodes()) {
    let mesh = node.getMesh()
    if (!mesh) continue

    if (usage.get(mesh) > 1) {
      mesh = mesh.clone()
      node.setMesh(mesh)
    }

    clearNodeTransform(node)

    const name = (spec.rename || {})[node.getName()] || node.getName()

    if (/[.\s]/.test(name)) {
      throw new Error(`${spec.src}: o nome "${name}" tem ponto/espaço — use "rename" na lista SOURCES`)
    }

    node.setName(name)
    mesh.setName(name)

    if (!byName.has(name)) byName.set(name, [])
    byName.get(name).push(node)
  }

  for (const [name, nodes] of byName) {
    if (nodes.length < 2) continue

    const prims = nodes.flatMap((n) => n.getMesh().listPrimitives())
    const common = prims
      .map((p) => new Set(p.listSemantics()))
      .reduce((a, b) => new Set([...a].filter((s) => b.has(s))))

    for (const p of prims) {
      for (const s of p.listSemantics()) if (!common.has(s)) p.setAttribute(s, null)
    }

    const joined = joinPrimitives(prims)
    const mesh = doc.createMesh(name).addPrimitive(joined)
    nodes[0].setMesh(mesh)
    nodes.slice(1).forEach((n) => n.dispose())
  }


  // 5. limpeza e compressão
  await MeshoptEncoder.ready
  await doc.transform(
    dedup(),
    weld(),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' })
  )

  // a quantização pode criar nós-filhos sem nome: herdam o nome da malha
  for (const node of root.listNodes()) {
    const mesh = node.getMesh()
    if (mesh && !node.getName()) node.setName(mesh.getName())
  }

  const outPath = path.join(OUT_DIR, spec.out)
  await io.write(outPath, doc)

  return {
    src: spec.src,
    out: spec.out,
    kbBefore: Math.round(fs.statSync(path.join(srcDir, spec.src)).size / 1024),
    kbAfter: Math.round(fs.statSync(outPath).size / 1024),
    verticesBefore: before.vertices,
    verticesAfter: stats(doc).vertices,
    parts: root.listNodes().filter((n) => n.getMesh()).map((n) => n.getName()),
    nodes: root.listNodes().length,
  }
}

async function main() {
  const srcDir = process.argv[2]

  if (!srcDir || !fs.existsSync(srcDir)) {
    console.error('Uso: npm run models:optimize -- "<pasta com os .glb originais>"')
    process.exit(1)
  }

  fs.mkdirSync(OUT_DIR, { recursive: true })

  await MeshoptEncoder.ready
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

  const only = process.argv[3]
  const report = []

  for (const spec of SOURCES) {
    if (only && spec.out !== only) continue
    report.push(await optimize(io, srcDir, spec))
  }

  console.table(report.map(({ parts, ...r }) => r))
  for (const r of report) console.log(`${r.out}: ${r.parts.join(', ')}`)
}

main()
