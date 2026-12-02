import * as THREE from 'three'

/*
  ==========================================================
  BORDA DA CANECA (modelos com rimBand)

  Os arquivos 3D da maioria das canecas não têm uma peça só para a
  borda: o lábio da caneca faz parte da "Parte interna" (ou do corpo).
  Para pintar a borda separadamente, os triângulos do topo de cada
  caneca são separados na hora em um 2º grupo da malha, que recebe o
  material da cor "Borda" (material em lista: [peça, borda]).

  - O topo é medido por caneca: só contam as peças que ocupam o mesmo
    lugar no chão (x/z) — assim kits de 2 ou 3 canecas, e canecas de
    alturas diferentes (Casal Coração), têm cada uma a sua borda.
  - Faixa: 3,5% da altura da caneca (≈ 3 mm numa caneca de 9,5 cm).
  - A área da arte não é cortada: a borda pinta o lábio e o começo
    da parede interna, como nas canecas de borda colorida reais.
  ==========================================================
*/

export const RIM_FRACTION = 0.035

// por fora, a borda desce 3 mm a partir do topo da área impressa (ver Mug.jsx → ZoneTexture)
export const RIM_OUTSIDE_MM = 3

const box3 = (geometry) => {
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  return geometry.boundingBox
}

const overlapXZ = (a, b) =>
  a.min.x <= b.max.x && b.min.x <= a.max.x && a.min.z <= b.max.z && b.min.z <= a.max.z

/*
  meshes: [{ mesh, rim: boolean }] — rim=true nas peças que podem
  receber a borda; todas entram na medida da altura de cada caneca.
  Devolve Map(mesh → y a partir do qual o triângulo é borda).
*/
export function planRim(meshes) {
  const boxes = meshes.map(({ mesh }) => box3(mesh.geometry))
  const plan = new Map()

  meshes.forEach(({ mesh, rim }, i) => {
    if (!rim) return

    const own = boxes[i]
    let top = -Infinity
    let bottom = Infinity

    boxes.forEach((b) => {
      if (!overlapXZ(own, b)) return
      if (b.max.y > top) top = b.max.y
      if (b.min.y < bottom) bottom = b.min.y
    })

    const band = (top - bottom) * RIM_FRACTION

    // a peça precisa chegar ao topo da caneca (ex.: a faixa sob a alça não chega)
    if (!(band > 0) || own.max.y < top - band * 0.5) return

    plan.set(mesh, top - band)
  })

  return plan
}

/*
  Copia a geometria com os triângulos reordenados: primeiro o resto
  da peça (grupo 0), depois a borda (grupo 1). Devolve null se a peça
  não tiver triângulos na faixa.
*/
export function splitRim(geometry, yMin) {
  const pos = geometry.attributes.position
  const index = geometry.index
  const triCount = (index ? index.count : pos.count) / 3
  const vert = (t, k) => (index ? index.getX(t * 3 + k) : t * 3 + k)

  const rest = []
  const rim = []

  for (let t = 0; t < triCount; t++) {
    const y = Math.min(pos.getY(vert(t, 0)), pos.getY(vert(t, 1)), pos.getY(vert(t, 2)))
    ;(y >= yMin ? rim : rest).push(t)
  }

  if (!rim.length) return null

  const order = rest.concat(rim)
  const out = geometry.clone()

  if (index) {
    const src = index.array
    const arr = new src.constructor(order.length * 3)

    order.forEach((t, i) => {
      arr[i * 3] = src[t * 3]
      arr[i * 3 + 1] = src[t * 3 + 1]
      arr[i * 3 + 2] = src[t * 3 + 2]
    })

    out.setIndex(new THREE.BufferAttribute(arr, 1))
  } else {
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      const size = attr.itemSize
      const src = attr.array
      const arr = new src.constructor(src.length)

      order.forEach((t, i) => {
        arr.set(src.subarray(t * 3 * size, (t * 3 + 3) * size), i * 3 * size)
      })

      out.setAttribute(name, new THREE.BufferAttribute(arr, size, attr.normalized))
    }
  }

  out.clearGroups()
  out.addGroup(0, rest.length * 3, 0)
  out.addGroup(rest.length * 3, rim.length * 3, 1)

  return out
}

/*
  Faixa da borda por fora, na área impressa: a partir da altura "yMin"
  (coordenada da própria malha), o material troca a cor da arte pela cor
  da borda — e, se for prata/dourado, vira metal nessa faixa.
  rim: { hex, metal } (ver resolvePartColor em materials.js).
*/
export function addOutsideRim(material, rim, shine, yMin) {
  const s = Math.max(0, Math.min(1, Number(shine) || 0))
  const uniforms = {
    uRimY: { value: yMin },
    uRimColor: { value: new THREE.Color(rim.hex) },
    uRimMetal: { value: rim.metal ? 1 : 0 },
    uRimRough: { value: rim.metal ? Math.max(0.06, 0.18 + (1 - s) * 0.28) : -1 },
  }

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vRimY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRimY = position.y;')

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vRimY;\nuniform float uRimY;\nuniform vec3 uRimColor;\nuniform float uRimMetal;\nuniform float uRimRough;'
      )
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\nfloat rimMask = step(uRimY, vRimY);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uRimColor, rimMask);'
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uRimMetal > 0.5 ? 1.0 : metalnessFactor, rimMask);'
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nif (uRimRough >= 0.0) roughnessFactor = mix(roughnessFactor, uRimRough, rimMask);'
      )
  }

  // programa próprio (com a faixa), separado dos materiais comuns
  material.customProgramCacheKey = () => 'rim-outside'
  material.needsUpdate = true
}
