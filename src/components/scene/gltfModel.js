import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/*
  ==========================================================
  MODELOS .GLB (otimizados)

  Os modelos novos ficam em public/models/*.glb, gerados pelo
  scripts/optimize-models.mjs: malhas comprimidas (meshopt) e
  quantizadas — bem mais leves que os .obj.

  Diferenças em relação ao .obj, resolvidas aqui ao carregar:

  • A quantização guarda as coordenadas como inteiros e põe a escala
  de volta na transformação de cada peça. O resto do código (medida
  das áreas de arte, centralização, caneca mágica...) foi escrito
  para .obj, onde todas as peças estão no mesmo sistema de
  coordenadas e sem transformação. Por isso, ao carregar um .glb,
  cada peça é convertida de volta para números comuns (float) com a
  transformação aplicada na própria malha.

  • A UV do .glb tem o eixo V invertido em relação ao .obj (ver
    bakeScene). Depois disso a peça se comporta exatamente como uma
    peça de .obj.
  ==========================================================
*/

export function isGltfFile(file) {
  return /\.(glb|gltf)$/i.test(file || '')
}

// usado no useLoader: liga o descompactador meshopt (já vem no three.js, sem CDN)
export function configureGltfLoader(loader) {
  loader.setMeshoptDecoder(MeshoptDecoder)
}

function toFloatAttribute(attribute) {
  const { count, itemSize } = attribute
  const array = new Float32Array(count * itemSize)
  const getters = ['getX', 'getY', 'getZ', 'getW']

  for (let i = 0; i < count; i++) {
    for (let c = 0; c < itemSize; c++) {
      // getX/getY... já desfazem a normalização dos atributos quantizados
      array[i * itemSize + c] = attribute[getters[c]](i)
    }
  }

  return new THREE.BufferAttribute(array, itemSize)
}

function bakeScene(scene) {
  scene.updateMatrixWorld(true)

  const baked = new THREE.Group()

  scene.traverse((child) => {
    if (!child.isMesh) return

    const geometry = new THREE.BufferGeometry()

    for (const [key, attribute] of Object.entries(child.geometry.attributes)) {
      const floatAttribute = toFloatAttribute(attribute)

      /*
        No .glb a coordenada V da UV começa no topo da imagem; no .obj,
        embaixo. As texturas de arte do site seguem o padrão do .obj,
        então a UV é invertida (v → 1 − v) — senão a arte sai de
        cabeça para baixo.
      */
      if (/^uv\d*$/.test(key)) {
        for (let i = 0; i < floatAttribute.count; i++) {
          floatAttribute.setY(i, 1 - floatAttribute.getY(i))
        }
      }

      geometry.setAttribute(key, floatAttribute)
    }

    if (child.geometry.index) {
      geometry.setIndex(child.geometry.index.clone())
    }

    geometry.applyMatrix4(child.matrixWorld)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()

    const mesh = new THREE.Mesh(geometry, child.material)
    /*
      O leitor de .glb do three.js tira o ponto dos nomes ("print.001" vira
      "print001"), mas guarda o nome original em userData.name. Os modelos
      convertidos de .obj com várias cópias da mesma peça (kits de canecas,
      chinelos...) precisam do nome original — ver models.js.
    */
    const original = child.userData.name
    mesh.name = original && /^[^.\s]+\.\d+$/.test(original) ? original : child.name
    baked.add(mesh)
  })

  return baked
}

// uma conversão por arquivo carregado (o useLoader já guarda o arquivo em cache)
const bakedCache = new WeakMap()

export function getBakedGltfScene(gltf) {
  if (!bakedCache.has(gltf)) {
    bakedCache.set(gltf, bakeScene(gltf.scene))
  }

  return bakedCache.get(gltf)
}
