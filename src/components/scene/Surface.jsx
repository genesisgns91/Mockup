import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { getSurface, surfaceTextureUrl, DEFAULT_TABLE } from '../../utils/stage.js'

/*
  ==========================================================
  MESA / SUPERFÍCIE 3D

  Tampo de mesa em 3D embaixo do modelo (o modelo fica sempre
  apoiado em y = 0), com TEXTURA FOTOGRÁFICA real (CC0, ver
  src/utils/stage.js). A rugosidade e o verniz (clearcoat) de
  cada material fazem a luz do estúdio refletir como no real:
  mármore e laca brilham, linho e concreto ficam foscos.

  Tamanho e giro ajustáveis no painel (tableWidth, tableDepth,
  tableRotation), para encaixar a mesa na foto de fundo.
  ==========================================================
*/

const textureCache = new Map()

function loadSurfaceTexture(url, maxAnisotropy) {
  if (!textureCache.has(url)) {
    textureCache.set(
      url,
      new Promise((resolve, reject) => {
        new THREE.TextureLoader().load(
          url,
          (texture) => {
            texture.wrapS = THREE.RepeatWrapping
            texture.wrapT = THREE.RepeatWrapping
            texture.colorSpace = THREE.SRGBColorSpace
            texture.anisotropy = Math.min(8, maxAnisotropy || 1)
            resolve(texture)
          },
          undefined,
          reject
        )
      })
    )
  }

  return textureCache.get(url)
}

// direção (azimute) da câmera inicial — ver CameraRig
const FACING = Math.atan2(0.85, 1)

// tamanho padrão do tampo, em unidades da cena (caneca ≈ 1)
const BASE_WIDTH = 9
const BASE_BACK = 3.2 // quanto a mesa vai para trás do modelo (slider "Profundidade")
const FRONT = 9 // a borda da frente fica fora do quadro (atrás da câmera)
const THICKNESS = 0.18

export function TableSurface({ surface: surfaceId, frame, table = DEFAULT_TABLE }) {
  const surface = getSurface(surfaceId)
  const url = surfaceTextureUrl(surface)
  const gl = useThree((state) => state.gl)
  const [texture, setTexture] = useState(null)

  useEffect(() => {
    let alive = true
    setTexture(null)
    if (!url) return undefined

    loadSurfaceTexture(url, gl.capabilities.getMaxAnisotropy())
      .then((t) => alive && setTexture(t))
      .catch(() => {})

    return () => {
      alive = false
    }
  }, [url, gl])

  // o modelo pode ser maior que a mesa padrão (ex.: roupas): a mesa cresce junto
  const fit = Math.max(1, ((frame?.width || 1) + 1) / 4, ((frame?.depth || 1) + 1) / 3)
  const width = BASE_WIDTH * fit * table.tableWidth
  const back = BASE_BACK * fit * table.tableDepth + (frame?.depth || 1) / 2
  const depth = FRONT + back

  const materials = useMemo(() => {
    if (!texture) return null

    const map = texture.clone()
    map.needsUpdate = true
    map.repeat.set(width / surface.tile, depth / surface.tile)

    const top = new THREE.MeshPhysicalMaterial({
      map,
      roughness: surface.roughness,
      metalness: 0,
      clearcoat: surface.clearcoat,
      clearcoatRoughness: 0.25,
      specularIntensity: 0.5,
      envMapIntensity: 0.6,
    })

    // laterais: faixa da própria textura, um pouco mais escura (borda real)
    const sideMap = texture.clone()
    sideMap.needsUpdate = true
    sideMap.repeat.set(width / surface.tile, THICKNESS / surface.tile)

    const side = new THREE.MeshStandardMaterial({
      map: sideMap,
      color: new THREE.Color(surface.edge).lerp(new THREE.Color('#ffffff'), 0.35),
      roughness: Math.min(1, surface.roughness + 0.15),
      metalness: 0,
      envMapIntensity: 0.5,
    })

    return { top, side }
  }, [texture, surface, width, depth])

  useEffect(() => () => {
    if (!materials) return
    materials.top.map?.dispose()
    materials.side.map?.dispose()
    materials.top.dispose()
    materials.side.dispose()
  }, [materials])

  if (!materials) return null

  const { top, side } = materials

  return (
    <group rotation={[0, FACING + (table.tableRotation * Math.PI) / 180, 0]}>
      <mesh
        position={[0, -THICKNESS / 2 - 0.004, FRONT - depth / 2]}
        material={[side, side, top, side, side, side]}
        receiveShadow
      >
        <boxGeometry args={[width, THICKNESS, depth]} />
      </mesh>
    </group>
  )
}

/*
  Recebe a SOMBRA PROJETADA pela luz principal (com ou sem mesa).
  ShadowMaterial é transparente: só a sombra aparece — inclusive
  na exportação em PNG com fundo transparente.
*/
export function CastShadowCatcher({ opacity }) {
  if (!opacity) return null

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <shadowMaterial transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}
