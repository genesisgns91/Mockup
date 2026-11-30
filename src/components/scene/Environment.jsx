import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import * as THREE from 'three'


/*
  ==========================================================
  AMBIENTE DE ESTÚDIO (reflexos e luz)

  Usa uma FOTO 360° real de estúdio (HDRI "Monochrome Studio 02",
  Poly Haven, licença CC0 — public/env/estudio.hdr, 400 KB): os
  softboxes aparecem refletidos no esmalte da caneca, como numa
  foto de produto. Enquanto o arquivo carrega (ou se falhar), usa
  o ambiente gerado localmente (RoomEnvironment), sem tela vazia.
  ==========================================================
*/
const HDR_URL = `${import.meta.env.BASE_URL}env/estudio.hdr`

export function StudioEnvironment() {
  const { gl, scene } = useThree()

  useEffect(() => {
    let cancelled = false
    const pmrem = new THREE.PMREMGenerator(gl)

    const fallback = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = fallback

    let hdrTarget = null

    new RGBELoader().load(
      HDR_URL,
      (hdr) => {
        if (cancelled) {
          hdr.dispose()
          return
        }

        hdr.mapping = THREE.EquirectangularReflectionMapping
        hdrTarget = pmrem.fromEquirectangular(hdr)
        hdr.dispose()

        scene.environment = hdrTarget.texture
      },
      undefined,
      () => {
        // sem o arquivo: continua com o ambiente gerado localmente
      }
    )

    return () => {
      cancelled = true
      scene.environment = null
      fallback.dispose()
      hdrTarget?.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  return null
}

/*
  ==========================================================
  FUNDO

  Fundo sólido continua sendo desenhado pelo Three.js
  (scene.background = Color), como antes.

  Fundo de IMAGEM agora é responsabilidade do App.jsx,
  renderizado em HTML por trás do canvas (que fica
  transparente). Isso permite controle total de encaixe,
  zoom e posição por arraste, com a mesma composição
  aplicada também na exportação (PNG/vídeo).
  ==========================================================
*/
export function SceneBackground({ background }) {
  const { scene } = useThree()

  useEffect(() => {
    if (background.type === 'color') {
      scene.background = new THREE.Color(
        background.color
      )

      return () => {
        scene.background = null
      }
    }

    scene.background = null

    return undefined
  }, [
    background.type,
    background.color,
    scene,
  ])

  return null
}
