import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'

/*
  ==========================================================
  POSIÇÃO DO MODELO NO QUADRO

  Desloca a "janela" da câmera (view offset), em fração do
  quadro: o modelo vai para os lados / para cima / para baixo
  na imagem sem mudar a perspectiva, e continua girando em
  torno de si mesmo. Como a exportação (PNG e vídeo) usa esta
  mesma câmera, sai igual ao que aparece na tela.

  x > 0 → modelo para a direita · y > 0 → modelo para cima.
  ==========================================================
*/
export function ViewOffset({ x = 0, y = 0 }) {
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    if (!x && !y) {
      if (camera.view) {
        camera.view.enabled = false
        camera.updateProjectionMatrix()
      }
      return
    }

    /*
      Não usa camera.setViewOffset(): ele também troca a proporção
      (aspect) da câmera. Aqui só o deslocamento muda; a proporção
      continua sendo a do quadro.
    */
    camera.view = {
      enabled: true,
      fullWidth: 1,
      fullHeight: 1,
      offsetX: -x,
      offsetY: y,
      width: 1,
      height: 1,
    }

    camera.updateProjectionMatrix()
  }, [camera, x, y])

  useEffect(() => () => {
    if (camera.view) {
      camera.view.enabled = false
      camera.updateProjectionMatrix()
    }
  }, [camera])

  return null
}
