import { useEffect, useMemo, useRef, useState } from 'react'
import { useLoader, useFrame } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as THREE from 'three'
import { useDecalTexture } from '../../hooks/useDecalTexture.js'
import { PRINT_MODE, getModel } from '../../config/models.js'
import { TARGET_HEIGHT, NEEDS_NORMAL_FIX, modelUrl, baseName, isLooseSheetName } from './constants.js'
import { isGltfFile, configureGltfLoader, getBakedGltfScene } from './gltfModel.js'
import { getMaterialParams, getPrintMaterialParams, getPaperMaterialParams, createPaperTexture, createColorMaterial, createGlitterTexture, resolvePartColor, getMetalFinishParams } from './materials.js'
import { planRim, splitRim, addOutsideRim, RIM_OUTSIDE_MM } from './rim.js'


/*
  Componente "invisível" (não desenha nada) cujo único trabalho é
  chamar o hook useDecalTexture para UMA zona de arte e devolver o
  resultado pro componente Mug via callback. Existe porque um modelo
  pode ter várias zonas de arte (frente/verso, caneca 1/caneca 2...)
  e hooks não podem ser chamados um número variável de vezes — cada
  zona ganha sua própria instância deste componente.
*/
export function ZoneTexture({
  zone,
  artZone,
  measurement,
  baseColor,
  onTexture,
}) {
  const { texture, warning } = useDecalTexture({
    artImage: artZone?.image,
    artWidthMM: artZone?.widthMM,
    artHeightMM: artZone?.heightMM,
    offsetXMM: artZone?.offsetXMM,
    offsetYMM: artZone?.offsetYMM,
    mode: zone.mode,
    radiusUnits: measurement?.radiusUnits,
    widthUnits: measurement?.widthUnits,
    heightUnits: measurement?.heightUnits,
    realHeightMM: artZone?.mugRealHeightMM,
    baseColor,
  })

  useEffect(() => {
    onTexture(zone.key, texture, warning)
  }, [zone.key, texture, warning, onTexture])

  return null
}

/*
  ==========================================================
  CANECA DEITADA: posição de repouso real

  Deitada, a caneca só fica parada apoiada em DOIS pontos: a
  lateral do corpo e a ponta da alça. Procura o giro em torno do
  próprio eixo (de 0 a 360°) em que a parte mais baixa da alça e a
  parte mais baixa do corpo ficam na mesma altura — assim nada
  flutua e a alça fica voltada para baixo, encostando na mesa.
  side: 1 ou -1 escolhe para qual lado a alça fica.
  ==========================================================
*/
const restCache = new WeakMap()

function findRestingSpin(group, tilt, { handleMeshes = ['handle', 'other'], side = 1 } = {}) {
  const cached = restCache.get(group)
  if (cached !== undefined) return cached

  group.updateMatrixWorld(true)
  const handle = []
  const bodyPts = []
  const v = new THREE.Vector3()
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert()

  group.traverse((child) => {
    if (!child.isMesh || !child.geometry?.attributes?.position) return
    const pos = child.geometry.attributes.position
    const isHandle = handleMeshes.includes(baseName(child.name))
    const step = Math.max(1, Math.floor(pos.count / 400))
    const m = new THREE.Matrix4().multiplyMatrices(inv, child.matrixWorld)

    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m)
      ;(isHandle ? handle : bodyPts).push(v.clone())
    }
  })

  if (!handle.length || !bodyPts.length) return 0

  const q = new THREE.Quaternion()
  const spinQ = new THREE.Quaternion()
  const axis = new THREE.Vector3(0, 1, 0)
  const minY = (pts) => {
    let m = Infinity
    for (const p of pts) m = Math.min(m, v.copy(p).applyQuaternion(q).y)
    return m
  }
  const meanX = (pts) => {
    let t = 0
    for (const p of pts) t += v.copy(p).applyQuaternion(q).x
    return t / pts.length
  }

  let best = 0
  let bestScore = Infinity

  for (let deg = 0; deg < 360; deg += 0.5) {
    spinQ.setFromAxisAngle(axis, (deg * Math.PI) / 180)
    q.copy(tilt).multiply(spinQ)

    const hy = minY(handle)
    const by = minY(bodyPts)
    const sameSide = Math.sign(meanX(handle) - meanX(bodyPts)) === Math.sign(side)
    const score = Math.abs(hy - by) + (sameSide ? 0 : 1e6) + (hy > by + 1e-3 ? 0 : 0)

    if (score < bestScore) {
      bestScore = score
      best = (deg * Math.PI) / 180
    }
  }

  restCache.set(group, best)
  return best
}


export function Mug({
  artZones,
  partColors,
  glassOpacity,
  mugShine,
  modelId,
  magicPlaying,
  onFrame,
  onWarning,
}) {
  const config = getModel(modelId)

  /*
    .obj (modelos antigos, em public/) ou .glb (modelos otimizados,
    em public/models/ — ver gltfModel.js). O .glb é convertido uma
    única vez para o mesmo formato do .obj; daí em diante o resto
    do componente trata os dois tipos da mesma forma.
  */
  const isGltf = isGltfFile(config.file)

  const loaded = useLoader(
    isGltf ? GLTFLoader : OBJLoader,
    modelUrl(config),
    isGltf ? configureGltfLoader : undefined
  )

  const group = useMemo(
    () => (isGltf ? getBakedGltfScene(loaded) : loaded).clone(true),
    [loaded, isGltf]
  )

  /*
    Alguns .obj de origem têm faces com mais de 3 lados (quads,
    pentágonos...) em regiões curvas. O carregador as triangula de
    forma simples (leque a partir do 1º vértice), o que pode deixar
    a normal gravada no arquivo desalinhada com o triângulo real —
    isso aparece como um brilho "ruído/estático" nas peças com
    reflexo de ambiente. Corrigido juntando vértices coincidentes e
    recalculando normais limpas a partir da geometria de verdade.
  */
  useMemo(() => {
    if (!NEEDS_NORMAL_FIX.has(config.file)) return

    group.traverse((child) => {
      if (!child.isMesh) return

      try {
        const merged = mergeVertices(child.geometry, 1e-4)
        merged.computeVertexNormals()
        child.geometry.dispose()
        child.geometry = merged
      } catch {
        // geometria mantida como veio, caso a mesclagem falhe
      }
    })
  }, [group, config.file])

  // { [zoneKey]: { mode, radiusUnits, widthUnits, heightUnits } }
  const [measurements, setMeasurements] =
    useState({})

  // { [zoneKey]: { texture, warning } }
  const [zoneTextures, setZoneTextures] =
    useState({})

  const groupRef = useRef(null)

  const bodyColorPart =
    config.colorParts[0]

  const bodyColorHex = resolvePartColor(
    partColors[bodyColorPart.key],
    bodyColorPart.default
  ).hex


  const handleZoneTexture = useMemo(() => {
    return (key, texture, warning) => {
      setZoneTextures((prev) => {
        const current = prev[key]

        if (
          current?.texture === texture &&
          current?.warning === warning
        ) {
          return prev
        }

        return {
          ...prev,
          [key]: { texture, warning },
        }
      })
    }
  }, [])


  useEffect(() => {
    /*
      Rotação de exibição (ex.: Caneca Deitada): o modelo é girado
      ANTES de medir a caixa, então ele continua apoiado no chão
      (y = 0) e centralizado. As áreas de arte são medidas na
      malha original, por isso a arte não muda com a rotação.
    */
    const [rx = 0, ry = 0, rz = 0] = config.displayRotation || []
    const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'))

    const spinAngle = config.restOnSide
      ? findRestingSpin(group, tilt, config.restOnSide)
      : config.displaySpin || 0

    const spin = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      spinAngle
    )
    group.quaternion.copy(tilt).multiply(spin)
    group.scale.setScalar(1)
    group.position.set(0, 0, 0)
    group.updateMatrixWorld(true)

    /*
      Caixa PRECISA (vértice a vértice): com o modelo girado, a caixa
      aproximada fica maior que a peça e ela parecia flutuar acima
      da mesa (ex.: Caneca Deitada).
    */
    const box =
      new THREE.Box3().setFromObject(group, true)

    const size = new THREE.Vector3()
    const center = new THREE.Vector3()

    box.getSize(size)
    box.getCenter(center)

    // displayScale: peças deitadas ficam largas; reduz para caber no quadro
    const scale =
      (TARGET_HEIGHT / size.y) * (config.displayScale || 1)

    group.scale.setScalar(scale)

    group.position.set(
      -center.x * scale,
      -box.min.y * scale,
      -center.z * scale
    )

    onFrame?.({
      width: size.x * scale,
      height: size.y * scale,
      depth: size.z * scale,
      // cameraFit: afasta a câmera em peças que avançam para a frente (deitadas)
      fit: config.cameraFit || 1,
    })
  }, [group, onFrame, config.displayRotation, config.displaySpin, config.restOnSide, config.cameraFit])


  /*
    PASSO 1 — ESTRUTURAL

    Percorre todas as peças do modelo e, para cada uma, decide o
    que ela é: oculta (pivot/decal), folha solta (papel), faixa de
    glitter, peça de cor fixa (ferragem), peça colorível (com sua
    própria cor), ou zona de arte (medida aqui, o material entra
    no passo 2 assim que a textura ficar pronta).
  */
  useEffect(() => {
    const paperMaterial =
      new THREE.MeshStandardMaterial(
        getPaperMaterialParams()
      )

    const colorMaterials = new Map()

    for (const part of config.colorParts) {
      colorMaterials.set(
        part.key,
        createColorMaterial(
          part.material,
          partColors[part.key] || (part.follows && partColors[part.follows]) || part.default,
          mugShine
        )
      )
    }

    const fixedMaterials = new Map()

    for (const part of config.fixedParts || []) {
      const mat = createColorMaterial(
        part.material,
        part.color,
        mugShine
      )

      for (const name of part.meshNames) {
        fixedMaterials.set(name, mat)
      }
    }

    /*
      FORRO (liningParts): camada interna das roupas ("back_inside",
      "front_inside"). Fica colada na frente/costas; desenhada dos
      dois lados, ela "vaza" em pontinhos através da arte. Desenhada
      só pelo lado de dentro (FrontSide — as normais apontam para
      dentro), continua visível pela gola e some por fora.
    */
    const lining = new Set(config.liningParts || [])
    const liningMaterials = new Map()

    const getLiningMaterial = (key) => {
      if (!liningMaterials.has(key)) {
        const mat = colorMaterials.get(key).clone()
        mat.side = THREE.FrontSide
        liningMaterials.set(key, mat)
      }

      return liningMaterials.get(key)
    }

    let glitterMaterial = null
    let glitterTexture = null

    if (config.glitterBand) {
      const glitterColorHex = resolvePartColor(
        partColors[config.glitterBand.colorKey],
        config.colorParts.find(
          (p) => p.key === config.glitterBand.colorKey
        )?.default ||
        '#d4af37'
      ).hex

      glitterTexture =
        createGlitterTexture(glitterColorHex)

      glitterMaterial =
        new THREE.MeshPhysicalMaterial({
          map: glitterTexture,
          color: new THREE.Color(0xffffff),
          metalness: 0.15,
          roughness: 0.26,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.3,
          side: THREE.DoubleSide,
        })
    }

    const nextMeasurements = {}
    const measuredZones = new Set()

    /*
      BORDA (rimBand): mede o topo de cada caneca e marca as peças
      que recebem a faixa da borda — ver rim.js.
    */
    let rimPlan = null

    if (config.rimBand && colorMaterials.has('rim')) {
      const handleNames = new Set(
        (config.colorParts.find((p) => p.key === 'handle')?.meshNames) || []
      )
      const fixedNames = new Set((config.fixedParts || []).flatMap((p) => p.meshNames))
      const glitterNames = new Set(config.glitterBand?.meshNames || [])
      const list = []

      group.traverse((child) => {
        if (!child.isMesh) return

        const geometry = child.userData.baseGeometry || child.geometry
        const name = baseName(child.name)

        if (name === 'pivot' || child.name === 'decal' || isLooseSheetName(name)) return

        const isPrint = config.printZones.some((z) => z.meshNames.includes(child.name))
        const rim = !isPrint && !handleNames.has(name) && !fixedNames.has(name) && !glitterNames.has(name)

        list.push({ mesh: { geometry, ref: child }, rim })
      })

      rimPlan = new Map()
      planRim(list).forEach((yMin, m) => rimPlan.set(m.ref, yMin))
    }

    group.traverse((child) => {
      if (!child.isMesh) return

      const rawName = child.name
      const name = baseName(rawName)

      child.castShadow = true
      child.receiveShadow = true

      // --- peças ocultas -------------------------------------
      if (name === 'pivot' || rawName === 'decal') {
        child.visible = false
        return
      }

      // --- folha solta (só existe visível em hasPaper) --------
      if (isLooseSheetName(name)) {
        if (config.hasPaper) {
          child.visible = true
          child.material = paperMaterial
        } else {
          child.visible = false
        }
        return
      }

      // --- faixa de glitter ------------------------------------
      if (
        config.glitterBand &&
        config.glitterBand.meshNames.includes(name)
      ) {
        child.visible = true
        child.material = glitterMaterial
        return
      }

      // --- zona de arte (medida agora, material no passo 2) ---
      const zone = config.printZones.find((z) =>
        z.meshNames.includes(rawName)
      )

      if (zone) {
        child.visible = true

        /*
          uvRotate (graus): gira a arte dentro da área — ex.: o fundo
          da Caneca Deitada, para a arte ficar "em pé" na vista
          inicial. A malha é copiada antes (o arquivo é compartilhado
          com outros modelos, como a Caneca Larga).
        */
        if (zone.uvRotate && !child.userData.uvRotated) {
          const geometry = child.geometry.clone()
          const uv = geometry.attributes.uv

          if (uv) {
            const a = (zone.uvRotate * Math.PI) / 180
            const cos = Math.cos(a)
            const sin = Math.sin(a)

            for (let i = 0; i < uv.count; i++) {
              const u = uv.getX(i) - 0.5
              const v = uv.getY(i) - 0.5
              uv.setXY(i, u * cos - v * sin + 0.5, u * sin + v * cos + 0.5)
            }

            uv.needsUpdate = true
          }

          child.geometry = geometry
          child.userData.uvRotated = true
        }

        if (!measuredZones.has(zone.key)) {
          measuredZones.add(zone.key)

          const pos =
            child.geometry.attributes.position

          let minX = Infinity
          let maxX = -Infinity
          let minY = Infinity
          let maxY = -Infinity
          let minZ = Infinity
          let maxZ = -Infinity

          let sumX = 0
          let sumZ = 0

          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i)
            const y = pos.getY(i)
            const z = pos.getZ(i)

            if (x < minX) minX = x
            if (x > maxX) maxX = x
            if (y < minY) minY = y
            if (y > maxY) maxY = y
            if (z < minZ) minZ = z
            if (z > maxZ) maxZ = z

            sumX += x
            sumZ += z
          }

          const mode =
            zone.mode || PRINT_MODE.CYLINDRICAL

          if (mode === PRINT_MODE.FLAT) {
            /*
              Painel "de pé" (camiseta/almofada/azulejo: a face olha
              para Z, largura=X, altura=Y) ou "deitado" (mousepad: a
              face olha para cima, largura=X, altura=Z). O eixo mais
              fino é a espessura da peça — os outros dois viram
              largura/altura.
            */
            const rangeX = maxX - minX
            const rangeY = maxY - minY
            const rangeZ = maxZ - minZ

            if (rangeY <= rangeX && rangeY <= rangeZ) {
              nextMeasurements[zone.key] = {
                mode,
                widthUnits: rangeX,
                heightUnits: rangeZ,
              }
            } else if (rangeZ <= rangeX && rangeZ <= rangeY) {
              nextMeasurements[zone.key] = {
                mode,
                widthUnits: rangeX,
                heightUnits: rangeY,
              }
            } else {
              nextMeasurements[zone.key] = {
                mode,
                widthUnits: rangeZ,
                heightUnits: rangeY,
              }
            }
          } else {
            const centerX = sumX / pos.count
            const centerZ = sumZ / pos.count

            let rSum = 0

            for (let i = 0; i < pos.count; i++) {
              const x = pos.getX(i) - centerX
              const z = pos.getZ(i) - centerZ
              rSum += Math.hypot(x, z)
            }

            nextMeasurements[zone.key] = {
              mode,
              radiusUnits: rSum / pos.count,
              heightUnits: maxY - minY,
            }
          }
        }

        return
      }

      // --- peça de cor fixa (ferragem) ------------------------
      if (fixedMaterials.has(name)) {
        child.visible = true
        child.material = fixedMaterials.get(name)
        return
      }

      // --- peça colorível --------------------------------------
      const colorPart = config.colorParts.find(
        (p) => p.key !== 'body' && p.meshNames.includes(name)
      )

      const colorKey = colorPart ? colorPart.key : 'body'

      child.visible = true

      const material = lining.has(name)
        ? getLiningMaterial(colorKey)
        : colorMaterials.get(colorKey)

      // borda: a mesma peça com 2 materiais (resto da peça + faixa do topo)
      if (rimPlan && rimPlan.has(child)) {
        const yMin = rimPlan.get(child)

        if (!child.userData.baseGeometry) child.userData.baseGeometry = child.geometry

        if (child.userData.rimYMin !== yMin) {
          const split = splitRim(child.userData.baseGeometry, yMin)

          if (child.geometry !== child.userData.baseGeometry) child.geometry.dispose()
          child.geometry = split || child.userData.baseGeometry
          child.userData.rimYMin = split ? yMin : null
        }

        child.material = child.userData.rimYMin != null
          ? [material, colorMaterials.get('rim')]
          : material
        return
      }

      if (child.userData.baseGeometry && child.geometry !== child.userData.baseGeometry) {
        child.geometry.dispose()
        child.geometry = child.userData.baseGeometry
        child.userData.rimYMin = null
      }

      child.material = material
    })

    setMeasurements((prev) => {
      const prevKeys = Object.keys(prev)
      const nextKeys = Object.keys(nextMeasurements)

      const same =
        prevKeys.length === nextKeys.length &&
        nextKeys.every((k) => {
          const a = prev[k]
          const b = nextMeasurements[k]
          return (
            a &&
            a.mode === b.mode &&
            a.radiusUnits === b.radiusUnits &&
            a.widthUnits === b.widthUnits &&
            a.heightUnits === b.heightUnits
          )
        })

      return same ? prev : nextMeasurements
    })

    /*
      TRANSPARÊNCIA (vidro)

      Aplicada por cima do material já criado para a colorPart
      indicada em config.glassOpacity — não muda a peça impressa
      (a arte continua opaca e legível, ver getPrintMaterialParams).

      Usa opacidade direta (transparent+opacity) em vez de
      "transmission" físico: o transmission depende de um passe de
      render extra (capturar o que está atrás do objeto) que nem
      sempre aparece de forma visível dependendo do fundo da cena —
      opacidade dá um efeito "vidro" sempre visível e mais leve.
    */
    if (config.glassOpacity) {
      const mat = colorMaterials.get(
        config.glassOpacity.key
      )

      if (mat) {
        const amount = Math.max(
          0,
          Math.min(1, Number(glassOpacity ?? config.glassOpacity.default))
        )

        mat.transmission = 0
        mat.transparent = true
        mat.opacity = Math.max(0.08, 1 - amount)
        mat.depthWrite = amount > 0.4 ? false : true
        mat.needsUpdate = true
      }
    }

    return () => {
      paperMaterial.dispose()
      colorMaterials.forEach((m) => m.dispose())
      liningMaterials.forEach((m) => m.dispose())
      fixedMaterials.forEach((m) => m.dispose())

      if (glitterMaterial) glitterMaterial.dispose()
      if (glitterTexture) glitterTexture.dispose()
    }

  }, [
    group,
    config,
    mugShine,
    partColors,
    glassOpacity,
  ])


  /*
    PASSO 2 — TEXTURA DE CADA ZONA

    Um <ZoneTexture> "invisível" por zona de arte, que devolve a
    textura pronta (ou o aviso de largura excedida) pro estado
    zoneTextures assim que estiver disponível.
  */
  // a altura real da caneca (mm) de cada zona muda a espessura da borda por fora
  const rimHeightsKey = config.printZones
    .map((z) => artZones[z.key]?.mugRealHeightMM || 95)
    .join(',')

  const zoneNodes = config.printZones.map((zone) => (
    <ZoneTexture
      key={zone.key}
      zone={zone}
      artZone={artZones[zone.key]}
      measurement={measurements[zone.key]}
      baseColor={bodyColorHex}
      onTexture={handleZoneTexture}
    />
  ))


  useEffect(() => {
    const messages = config.printZones
      .map((zone) => {
        const w = zoneTextures[zone.key]?.warning
        return w ? `${zone.label}: ${w}` : null
      })
      .filter(Boolean)

    onWarning?.(messages.length ? messages.join(' | ') : null)
  }, [zoneTextures, config, onWarning])


  const magicOverlaysRef = useRef([])

  useEffect(() => {
    const printMaterialKind =
      bodyColorPart.material

    /*
      Quando a peça tem controle de transparência (vidro), a arte
      também deve ficar transparente — não faz sentido a arte ficar
      opaca "flutuando" sobre um copo transparente. Nesse caso usamos
      os parâmetros de vidro de verdade (não o substituto opaco) e
      aplicamos a mesma quantidade de transmissão escolhida no slider.
    */
    /*
      IMPORTANTE: "transmission" (vidro de verdade, com refração) é
      pesado — exige um passe de render extra por objeto. O corpo já
      usa 1 objeto transmissivo (abaixo). Se a arte também usasse
      transmission, seriam 2 objetos transmissivos na mesma peça, o
      que derruba a taxa de quadros (e pode travar em aparelhos mais
      fracos). Por isso a arte simula a transparência com opacidade
      simples — visualmente também fica "ver através", só que leve.
    */
    /*
      Corpo prata/dourado: a área da arte também fica metalizada (como as
      canecas metalizadas reais) — senão o corpo apareceria só "amarelo"
      ou "cinza" onde a arte cobre a caneca. Metal um pouco menor que o do
      corpo, para a arte continuar legível.
    */
    const bodyMetal = resolvePartColor(
      partColors[bodyColorPart.key],
      bodyColorPart.default
    ).metal

    const printParams = config.glassOpacity
      ? { ...getMaterialParams(printMaterialKind, mugShine), transmission: 0 }
      : bodyMetal
        ? { ...getMetalFinishParams(bodyMetal, mugShine), metalness: 0.75 }
        : getPrintMaterialParams(printMaterialKind, mugShine)

    const opacityAmount = config.glassOpacity
      ? Math.max(
          0,
          Math.min(1, Number(glassOpacity ?? config.glassOpacity.default))
        )
      : null

    const zoneMaterials = new Map()
    const rimOutside =
      config.rimBand && partColors.rim
        ? resolvePartColor(partColors.rim)
        : null

    // altura (unidades do modelo) a partir da qual a área impressa vira borda
    const rimYFor = (zone) => {
      let top = -Infinity
      let bottom = Infinity

      group.traverse((child) => {
        if (!child.isMesh || !zone.meshNames.includes(child.name)) return
        const geometry = child.userData.baseGeometry || child.geometry
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        top = Math.max(top, geometry.boundingBox.max.y)
        bottom = Math.min(bottom, geometry.boundingBox.min.y)
      })

      const realHeight = artZones[zone.key]?.mugRealHeightMM || 95
      return top - (RIM_OUTSIDE_MM * (top - bottom)) / realHeight
    }

    for (const zone of config.printZones) {
      const entry = zoneTextures[zone.key]
      if (!entry?.texture) continue

      const mat = new THREE.MeshPhysicalMaterial({
        map: entry.texture,
        color: new THREE.Color(0xffffff),
        ...printParams,
        side: THREE.DoubleSide,
      })

      if (opacityAmount !== null) {
        mat.transparent = true
        mat.opacity = Math.max(0.35, 1 - opacityAmount * 0.85)
      }

      /*
        BORDA POR FORA: com uma cor escolhida para a Borda, a faixa desce
        RIM_OUTSIDE_MM pelo lado de fora (por cima da arte). Feito pela
        altura da peça, não pela UV — assim vale também para a caneca
        cônica, cuja arte é "desenrolada" em leque.
      */
      if (rimOutside && zone.mode === PRINT_MODE.CYLINDRICAL) {
        addOutsideRim(mat, rimOutside, mugShine, rimYFor(zone))
      }

      zoneMaterials.set(zone.key, mat)
    }

    /*
      TEXTURA/ARTE DA FOLHA SOLTA (trioPaper)

      Espelha a mesma arte de uma das zonas (config.paperFromZone),
      totalmente fosca, sem alterar a cor.
    */
    let paperTexture = null
    let paperPrintMaterial = null

    if (config.hasPaper && config.paperFromZone) {
      const sourceTexture =
        zoneTextures[config.paperFromZone]?.texture

      if (sourceTexture) {
        paperTexture = createPaperTexture(sourceTexture)

        paperPrintMaterial = new THREE.MeshBasicMaterial({
          map: paperTexture,
          color: new THREE.Color(0xffffff),
          side: THREE.DoubleSide,
        })
      }
    }

    /*
      EFEITO "CANECA MÁGICA"

      Em vez de aplicar a arte diretamente na peça, cria uma CÓPIA
      transparente por cima dela (mesma geometria, mesma posição) e
      anima a opacidade dessa cópia entre 0 e 1 — a peça original
      (opaca, na cor "Corpo" escolhida, normalmente preta) some e
      aparece por baixo, simulando a mudança térmica real do produto.
    */
    const magicOverlays = []

    const bodyBlackMaterial = config.magicAnimation
      ? createColorMaterial(
          bodyColorPart.material,
          partColors[bodyColorPart.key] || bodyColorPart.default,
          mugShine
        )
      : null

    group.traverse((child) => {
      if (!child.isMesh) return

      const rawName = child.name
      const name = baseName(rawName)

      const zone = config.printZones.find((z) =>
        z.meshNames.includes(rawName)
      )

      if (zone) {
        const mat = zoneMaterials.get(zone.key)
        if (!mat) return

        if (config.magicAnimation) {
          // peça original: opaca, cor "Corpo" (preta por padrão)
          child.material = bodyBlackMaterial
          child.material.needsUpdate = true

          // cópia transparente por cima, com a arte
          const overlay = new THREE.Mesh(child.geometry, mat.clone())
          overlay.material.transparent = true
          overlay.material.depthWrite = false
          overlay.material.opacity = 0
          overlay.renderOrder = 1
          overlay.position.copy(child.position)
          overlay.rotation.copy(child.rotation)
          overlay.scale.copy(child.scale)
          overlay.castShadow = false
          overlay.receiveShadow = false

          child.parent.add(overlay)
          magicOverlays.push(overlay)
        } else {
          child.material = mat
          child.material.needsUpdate = true
        }

        return
      }

      if (
        config.hasPaper &&
        paperPrintMaterial &&
        isLooseSheetName(name)
      ) {
        child.material = paperPrintMaterial
        child.material.needsUpdate = true
      }
    })

    magicOverlaysRef.current = magicOverlays

    return () => {
      magicOverlaysRef.current = []

      magicOverlays.forEach((overlay) => {
        overlay.parent?.remove(overlay)
        overlay.material.dispose()
      })

      if (bodyBlackMaterial) bodyBlackMaterial.dispose()

      zoneMaterials.forEach((m) => m.dispose())

      if (paperPrintMaterial) paperPrintMaterial.dispose()
      if (paperTexture) paperTexture.dispose()
    }

  }, [
    group,
    zoneTextures,
    config,
    mugShine,
    bodyColorPart,
    partColors,
    glassOpacity,
    rimHeightsKey,
  ])


  /*
    Avança o crossfade preto ⇄ arte da caneca mágica a cada quadro,
    só quando o usuário clicou em "reproduzir" (magicPlaying). As
    duas canecas do kit animam exatamente juntas (mesma fase).
    Enquanto pausado, fica parado na caneca preta.
  */
  useFrame(({ clock }) => {
    if (!config.magicAnimation) return

    const overlays = magicOverlaysRef.current
    if (!overlays.length) return

    if (!magicPlaying) {
      overlays.forEach((overlay) => {
        overlay.material.opacity = 0
      })
      return
    }

    const t =
      (Math.sin(clock.elapsedTime * 0.7) + 1) / 2

    overlays.forEach((overlay) => {
      overlay.material.opacity = t
    })
  })


  return (
    <>
      <primitive
        ref={groupRef}
        object={group}
      />

      {zoneNodes}
    </>
  )
}
