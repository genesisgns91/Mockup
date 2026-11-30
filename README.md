# Almatiê · Mockup 3D

Editor de mockups 3D de canecas e outros produtos, feito com React + Three.js (react-three-fiber).
Funciona no computador e no celular (a interface vira um "app" em telas pequenas).

Publicado em: https://genesisgns91.github.io/Mockup/ · Site da loja: https://genesisgns91.github.io/Almatie/

## O que ele faz

O site tem **duas ferramentas** (troca no cabeçalho, ou pelo botão de folha na barra do app no celular; o endereço `#gabarito` abre direto o gabarito):

### 1. Mockup 3D

- Escolha do **modelo** 3D (canecas, copos, garrafas, roupas etc.) numa galeria com **busca e categorias**
  (no painel ou em tela cheia), envio da **arte** em uma ou mais áreas, **cores** por parte.
- **Fundo e cena:** cor, **degradê** (linear ou radial), imagem ou **cenários prontos** com e sem **mesa 3D**
  (madeira clara/escura, mármore, concreto, mesa branca, linho — texturas geradas no navegador, sem downloads).
- **Sombra** ajustável (sombra de contato, suavidade, sombra projetada e direção da luz) e **posição do modelo**
  no quadro (setas, ajuste fino e "Centralizar", no botão de mover sobre a cena). Tudo sai igual na exportação.
- **Exportação** em PNG/JPG/WebP (1×, 2× ou 3×) e vídeo 360°, nos quadros Livre, Quadrado, Retrato, Story e Paisagem.
- Desktop com três tamanhos de visualização (teclas 1, 2 e 3): retangular, quadrado e expandido.
- Salvamento automático no navegador, desfazer/refazer (Ctrl+Z / Ctrl+Shift+Z), arrastar ou colar (Ctrl+V) imagens sobre a cena.
- Funciona offline depois da primeira visita (service worker) e pode ser adicionado à tela inicial do celular.

### 2. Gabarito de impressão (sublimação)
- Folhas **A4 e A3**, orientação automática (a que cabe mais), retrato ou paisagem.
- **1 a 6 artes** por folha, encostadas no **topo** (para reaproveitar a sobra da folha) e centralizadas na horizontal; a tela mostra quantas cabem na medida escolhida
  (ex.: caneca 210×95 mm → 3 no retrato e 2 na paisagem em A4).
- Medidas padrão (caneca 325/450 ml, chopp, garrafinha, squeeze) + medida **personalizada**.
  As marcadas "aprox." variam entre fabricantes: ajuste em `src/sheet/presets.js` (`verified`).
- **Máximo aproveitamento:** 1 mm entre as artes; para caber mais, cada arte pode perder até 1 mm (ex.: 6 artes de 210×95 em A3 paisagem) e, por padrão, as artes giram 90° quando isso aumenta a quantidade. Com margem 0 as artes encostam nas bordas (encaixe padrão "Preencher"; também há "Inteira" e "Esticar").
- **Margens de 0 a 10 mm** (padrão 3 mm), reguladas separadamente (laterais · topo e base). Aumentar a margem **reduz o tamanho da arte** sem mudar o arranjo; em 0 mm a arte encosta nas bordas, no tamanho original, espaço entre artes, encaixe (arte inteira ou preenchendo) e giro de 90°.
- **Espelhar** a arte (sublimação), repetir a mesma arte em todos os espaços.
- Exporta **PDF** (página no tamanho exato da folha) e **PNG** (com o DPI gravado), ambos com
  **fundo transparente** e **300 DPI** (ou 600 DPI). Tudo é gerado no navegador, sem enviar nada a servidores.

**Gabarito DTF (folha livre)** — botão "DTF" no topo do gabarito:
- Insira quantas imagens quiser (várias de uma vez, arrastando ou colando); elas se distribuem sozinhas pela folha A4/A3 e, se forem grandes demais, são reduzidas juntas, na mesma proporção, até caberem sem se sobrepor.
- Editor no estilo CorelDRAW: clicar seleciona (respeita as partes transparentes), arrastar move, alças redimensionam
  (cantos mantêm a proporção; Shift = livre), alça de cima gira (Shift = 15° em 15°), guias inteligentes, seleção múltipla,
  trazer para frente/trás, alinhar à folha, duplicar, excluir, zoom e deslocamento (no celular: pinça com dois dedos).
- Atalhos: setas (Shift = 10 mm, Alt = 0,1 mm), Delete, Ctrl+D, Ctrl+A, Ctrl+Z / Ctrl+Shift+Z, `[` e `]`, Ctrl + roda = zoom.
- **Avisos:** sobreposição de imagens (conta só o que é visível, ignorando o fundo transparente), imagem fora da folha e
  **qualidade muito baixa** (< 150 DPI no tamanho atual).
- Exporta PDF/PNG com fundo transparente, 300 ou 600 DPI, com opção de espelhar a folha inteira.

## Como rodar

```bash
npm install
npm run dev      # desenvolvimento
npm test         # testes automáticos
npm run build    # gera a pasta dist/
```

O deploy no GitHub Pages é automático a cada push na branch `main` (`.github/workflows/deploy.yml`):
instala, **roda os testes**, faz o build e publica.

## Estrutura

```
index.html                 página base (meta tags de app, manifesto)
icon_A.*                   (opcional) logotipo do topo — na raiz ou em src/assets/
public/                    arquivos servidos como estão
  model*.obj               modelos 3D antigos    thumbnails/   miniaturas do seletor
  models/*.glb             modelos 3D otimizados (comprimidos com meshopt)
  manifest.webmanifest     app instalável        sw.js         service worker (offline)
src/
  App.jsx                  estado do projeto, envio de imagens, salvamento, histórico
  config/                  models.js (catálogo), exportFormats.js, links.js
  sheet/                   gabarito de impressão: presets, layout (cálculo), pdf, png,
                           bake/exporter (exportação), SheetStudio/Panes/Preview (telas)
  dtf/                     gabarito DTF: geometry/packing/overlap (lógica pura e testada),
                           DtfEditor (folha interativa), DtfPanels, DtfStudio, useDtfState
  hooks/                   useIsMobile, useHistory (desfazer/refazer)
  utils/                   exportLayout (encaixe de imagem), imageFiles, persistence,
                           stage (degradê, cenários, sombra e posição — lógica pura)
  components/
    ControlsPanel.jsx      painel "Seu mockup" (abas por etapa)
      controls/            ModelPane, ArtPane, ColorsPane, BackgroundPane, Section, ArtSlots…
    Viewport.jsx           quadro da cena, carregamento, erros, arrastar-e-soltar
    MugScene.jsx           canvas 3D
      scene/               Mug, materiais, câmera, captura (PNG/vídeo), teclado,
                           Surface (mesas 3D), ViewOffset (posição no quadro), gltfModel (.glb)
    MobileShell.jsx        layout de app (celular e modo expandido do desktop)
    StageControls.jsx      seletores de tamanho/quadro e botões de salvar
    ExportPanel.jsx        opções de exportação
tests/                     testes (vitest + jsdom; o de exportação usa um canvas real)
scripts/
  optimize-models.mjs      limpa e comprime os .glb originais → public/models/
```

## Como adicionar um modelo 3D

**Formato recomendado: `.glb`** (fica de 3 a 100 vezes menor que o original).

1. Acrescente o arquivo original na lista `SOURCES` de `scripts/optimize-models.mjs`
   (nome de saída, peças a remover, renomear peças com ponto no nome etc.).
2. Instale as ferramentas (só na sua máquina, não entram no `package.json`):
   `npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer`
   e rode `npm run models:optimize -- "<pasta com os .glb originais>"`.
   O script remove animações/shape keys, peças duplicadas, materiais e dados não usados,
   aplica as transformações nas malhas e comprime tudo em `public/models/`.
3. Coloque a miniatura em `public/thumbnails/<id>.png` (360 × 360).
4. Cadastre em `src/config/models.js` com `file: 'models/<arquivo>.glb'` (id, nome, grupo,
   áreas de arte, partes coloridas, `fixedParts`, `liningParts` para o forro das roupas).
   Para esconder um modelo sem apagá-lo, use `hidden: true`.
5. Rode `npm test`: ele confere se o arquivo e a miniatura existem e se **todas as peças
   citadas no catálogo existem no .glb**.

Modelos `.obj` continuam funcionando: basta colocar o arquivo em `public/` e cadastrar
(`file: 'model-xxx.obj'`).

## Observações

- As imagens enviadas ficam **somente no navegador** do usuário (IndexedDB); nada é enviado a servidores.
- Imagens maiores que 4096 px são reduzidas automaticamente para evitar travamentos em celulares.
- Para forçar a atualização do cache offline, aumente `VERSION` em `public/sw.js`.
- Nos `.glb`, a UV tem o eixo V invertido e as coordenadas vêm quantizadas: isso é
  convertido ao carregar (`src/components/scene/gltfModel.js`), então o resto do código
  trata `.glb` e `.obj` da mesma forma.

## Cenários, mesas e iluminação (recursos gratuitos, licença CC0)

- `public/scenes/*.jpg` — fotos de ambientes (janela, cortinas, cozinha, jardim, sala, sofá rosé,
  clássico): *backplates* e prévias do [Poly Haven](https://polyhaven.com) (CC0).
- `public/textures/*.jpg` — texturas das mesas: Poly Haven (carvalho, nogueira, madeira rústica,
  tábuas, concreto, linho, laca) e [ambientCG](https://ambientcg.com) (mármore), todas CC0.
- `public/env/estudio.hdr` — HDRI "Monochrome Studio 02" do Poly Haven (CC0), reduzido para
  512 px: dá os reflexos de softbox no esmalte das canecas.

Para trocar ou acrescentar uma foto/mesa, edite `src/utils/stage.js` (`SCENE_PHOTOS`, `SURFACES`,
`SCENE_PRESETS`) e coloque o arquivo e a miniatura (`-thumb.jpg`) na pasta correspondente.
