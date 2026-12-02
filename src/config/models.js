/*
  ==========================================================
  CATÁLOGO DE MODELOS

  Fonte única de verdade: para cada modelo (.obj ou .glb), descreve:

  - printZones: as áreas onde o usuário pode anexar uma imagem.
    Cada zona é independente — um modelo pode ter várias (ex: frente
    e verso de uma almofada, ou uma arte por caneca num kit de 2).
    "meshNames" usa os nomes CRUS das peças no .obj (com sufixo
    ".001" etc quando existir), porque cada cópia pode receber uma
    arte diferente. Nos .glb os nomes não têm ponto.

  - colorParts: as peças com cor própria e ajustável (corpo, alça,
    tampa, base, tiras...). A primeira sempre é "body" e funciona
    como parte "coringa": qualquer peça do modelo que não esteja
    listada em nenhum outro lugar (print zone, outra colorPart,
    fixedPart) cai automaticamente nela. "meshNames" aqui usa nomes
    JÁ NORMALIZADOS (sem o sufixo ".001"), porque a cor é
    compartilhada entre todas as cópias da peça.

  - fixedParts: peças de "ferragem" com cor fixa, não editável pelo
    usuário (aro metálico, espiral da agenda, botões cromados...).

  - glassOpacity: se presente, mostra um controle de transparência
    (só faz sentido em materiais de vidro).

  - displayRotation: [x, y, z] em radianos (ordem YXZ) — gira o
    modelo só na exibição (ex.: Caneca Deitada), sem mudar a arte.
    displaySpin: giro em torno do próprio eixo vertical, aplicado
    antes (posição da alça). restOnSide: calcula esse giro sozinho
    para a peça deitada ficar apoiada no corpo e na ponta da alça.

  - liningParts: forro interno das roupas ("back_inside"...): usa a
    cor da parte a que pertence, mas é desenhado só pelo lado de
    dentro, para não aparecer em pontinhos através da arte.

  - glitterBand: caso especial da Caneca com Glitter — uma faixa que
    NÃO recebe a arte anexada, e sim uma cor com efeito brilhante
    (glitter), cobrindo 360° sem entrar na alça.
  ==========================================================
*/

export const MATERIAL = {
  CERAMIC: 'ceramic',
  GLASS: 'glass',
  FABRIC: 'fabric',
  LEATHER: 'leather',
  PLASTIC: 'plastic',
  METAL: 'metal',
  FOAM: 'foam',
  CARDBOARD: 'cardboard',
  GLITTER: 'glitter',
  HIDDEN: 'hidden',
}

export const PRINT_MODE = {
  CYLINDRICAL: 'cylindrical',
  FLAT: 'flat',
}

function body(meshNames = [], extra = {}) {
  return { key: 'body', label: 'Corpo', meshNames, material: MATERIAL.CERAMIC, default: '#ffffff', ...extra }
}

// cabide das roupas expostas penduradas (cor fixa)
const HANGER = { meshNames: ['hanger'], color: '#d9d9d9', material: MATERIAL.PLASTIC }

export const MODELS = {
  single: {
    id: 'single', name: '1 Caneca', shortName: '1 Caneca', group: 'Canecas',
    count: 1, file: 'models/caneca.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  duo: {
    id: 'duo', name: '2 Canecas', shortName: '2 Canecas', group: 'Canecas',
    count: 2, file: 'models/duo.glb', hasPaper: false,
    printZones: [
      { key: 'mug1', label: 'Caneca 1', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug2', label: 'Caneca 2', meshNames: ['print.001'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  trio: {
    id: 'trio', name: '3 Canecas', shortName: '3 Canecas', group: 'Canecas',
    count: 3, file: 'models/trio.glb', hasPaper: false,
    printZones: [
      { key: 'mug1', label: 'Caneca 1', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug2', label: 'Caneca 2', meshNames: ['print.001'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug3', label: 'Caneca 3', meshNames: ['print.002'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  trioFrente: {
    id: 'trioFrente', name: '3 Canecas (meio à frente)', shortName: '3 Frente', group: 'Canecas',
    // igual a "3 Canecas", mas a caneca do meio vem para a frente das outras
    count: 3, file: 'models/trio-frente.glb', hasPaper: false,
    printZones: [
      { key: 'mug1', label: 'Caneca 1', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug2', label: 'Caneca 2 (meio, à frente)', meshNames: ['print.001'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug3', label: 'Caneca 3', meshNames: ['print.002'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  duoFrente: {
    id: 'duoFrente', name: '2 Canecas (uma à frente)', shortName: '2 Frente', group: 'Canecas',
    // igual a "2 Canecas", mas a da direita vem para a frente e a da esquerda fica mais atrás
    count: 2, file: 'models/duo-frente.glb', hasPaper: false,
    printZones: [
      { key: 'mug1', label: 'Caneca 1 (atrás)', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug2', label: 'Caneca 2 (à frente)', meshNames: ['print.001'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  duoDiagonal: {
    id: 'duoDiagonal', name: '2 Canecas (alças na diagonal)', shortName: '2 Diagonal', group: 'Canecas',
    // lado a lado, cada alça girada 45° para a frente: a da esquerda na diagonal esquerda, a da direita na diagonal direita
    count: 2, file: 'models/duo-diagonal.glb', hasPaper: false,
    printZones: [
      { key: 'mug1', label: 'Caneca 1', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug2', label: 'Caneca 2', meshNames: ['print.001'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  trioPaper: {
    id: 'trioPaper', name: '3 Canecas + Arte', shortName: '3 + Arte', group: 'Canecas',
    count: 3, file: 'models/trio-paper.glb', hasPaper: true,
    printZones: [
      { key: 'mug1', label: 'Caneca 1', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug2', label: 'Caneca 2', meshNames: ['print.001'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug3', label: 'Caneca 3', meshNames: ['print.002'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    paperFromZone: 'mug1',
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },

  canecaDeitada: {
    id: 'canecaDeitada', name: 'Caneca Deitada (arte + fundo)', shortName: 'Deitada', group: 'Canecas',
    count: 1, file: 'models/caneca-larga.glb', hasPaper: false,
    // mesmo arquivo da Caneca Larga, deitada com o fundo virado para a câmera
    // deitada de verdade: apoiada na lateral do corpo e na ponta da alça (ver findRestingSpin)
    restOnSide: { handleMeshes: ['handle', 'other'], side: 1 },
    cameraFit: 1.45,
    displayRotation: [-Math.PI / 2, 0.2, 0],
    printZones: [
      { key: 'main', label: 'Arte da caneca', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      // uvRotate: deixa a arte do fundo "em pé" na vista inicial da caneca deitada
      { key: 'bottom', label: 'Arte do fundo', meshNames: ['bottom'], mode: PRINT_MODE.FLAT, uvRotate: 0 },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle', 'other'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  canecaGlitter: {
    id: 'canecaGlitter', name: 'Caneca com Glitter', shortName: 'Com Glitter', group: 'Canecas',
    count: 1, file: 'models/caneca-com-gliter.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte (parte de cima)', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'glitter', label: 'Faixa com Glitter (parte de baixo)', meshNames: ['strip', 'strip_print'], material: MATERIAL.GLITTER, default: '#d4af37' },
    ],
    glitterBand: { meshNames: ['strip', 'strip_print'], colorKey: 'glitter' },
  },
  canecaCoracao: {
    id: 'canecaCoracao', name: 'Caneca Alça Coração', shortName: 'Alça Coração', group: 'Canecas',
    count: 1, file: 'models/caneca-coracao.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  canecaPequena: {
    id: 'canecaPequena', name: 'Caneca 180ml', shortName: '180ml', group: 'Canecas',
    count: 1, file: 'models/caneca-pequena.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  chopp: {
    id: 'chopp', name: 'Caneca de Chopp', shortName: 'Chopp', group: 'Canecas',
    count: 1, file: 'models/chop.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(), material: MATERIAL.GLASS },
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.GLASS, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.GLASS, default: '#ffffff' },
    ],
    glassOpacity: { key: 'body', label: 'Transparência do vidro', default: 0.8 },
  },
  canecaCasal: {
    id: 'canecaCasal', name: 'Caneca Casal Coração', shortName: 'Casal Coração', group: 'Canecas',
    count: 2, file: 'models/caneca-casal.glb', hasPaper: false,
    printZones: [
      { key: 'heart', label: 'Caneca Coração', meshNames: ['heart_mug_print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'normal', label: 'Caneca Tradicional', meshNames: ['mug_print'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(['mug_body', 'heart_mug_body']),
      { key: 'handle', label: 'Alça', meshNames: ['heart_mug_handle', 'mug_handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['heart_mug_inside', 'mug_inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  canecaColher: {
    id: 'canecaColher', name: 'Caneca com Colher', shortName: 'Com Colher', group: 'Canecas',
    count: 1, file: 'models/caneca-colher.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(['mug']),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'spoon', label: 'Colher', meshNames: ['spoon'], material: MATERIAL.METAL, default: '#c8c8c8' },
    ],
  },
  canecaConica: {
    id: 'canecaConica', name: 'Caneca Cônica', shortName: 'Cônica', group: 'Canecas',
    count: 1, file: 'models/caneca-conica.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  canecaMagica: {
    id: 'canecaMagica', name: 'Caneca Mágica', shortName: 'Mágica', group: 'Canecas',
    count: 2, file: 'models/magic.glb', hasPaper: false,
    printZones: [
      { key: 'mug1', label: 'Caneca 1', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug2', label: 'Caneca 2', meshNames: ['print.001'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      { ...body(), default: '#0a0a0a' },
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#0a0a0a' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#0a0a0a' },
    ],
    /*
      Efeito "caneca mágica": a arte não fica estática — pulsa,
      alternando entre a caneca preta e a caneca com a arte revelada,
      simulando o efeito térmico real do produto.
    */
    magicAnimation: true,
  },
  duasCanecasDif: {
    id: 'duasCanecasDif', name: '2 Canecas Diferentes', shortName: '2 Diferentes', group: 'Canecas',
    // uma caneca clássica (reta) e uma cônica, lado a lado
    count: 2, file: 'models/duas-diferentes.glb', hasPaper: false,
    printZones: [
      { key: 'mug1', label: 'Caneca 1 (clássica)', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'mug2', label: 'Caneca 2 (cônica)', meshNames: ['print.001'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  copoTermico: {
    id: 'copoTermico', name: 'Copo Térmico', shortName: 'Copo Térmico', group: 'Canecas',
    count: 3, file: 'models/copo-termico.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print', 'print.001', 'print.002'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(['cup', 'handle', 'bottom']), material: MATERIAL.METAL, default: '#d9d9d9' },
      { key: 'cover', label: 'Tampa', meshNames: ['cover'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
  },
  torreParXicara: {
    id: 'torreParXicara', name: 'Torre Par', shortName: 'Torre Par', group: 'Canecas',
    count: 2, file: 'models/torre-par-xicara.glb', hasPaper: false,
    printZones: [
      { key: 'cup1', label: 'Xícara 1', meshNames: ['body'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'cup2', label: 'Xícara 2', meshNames: ['body.001'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'interior', label: 'Interior', meshNames: ['interior'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'base', label: 'Base / Suporte', meshNames: ['base'], material: MATERIAL.PLASTIC, default: '#6B6B6B' },
    ],
  },
  torreXicaras: {
    id: 'torreXicaras', name: 'Torre 2 Pares', shortName: 'Torre 2 Pares', group: 'Canecas',
    count: 4, file: 'models/torre-xicaras.glb', hasPaper: false,
    printZones: [
      { key: 'art1', label: 'Arte 1 (xícaras 1 e 3)', meshNames: ['body', 'body.002'], mode: PRINT_MODE.CYLINDRICAL },
      { key: 'art2', label: 'Arte 2 (xícaras 2 e 4)', meshNames: ['body.001', 'body.003'], mode: PRINT_MODE.CYLINDRICAL },
    ],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'interior', label: 'Interior', meshNames: ['interior'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'base', label: 'Base / Suporte', meshNames: ['base'], material: MATERIAL.PLASTIC, default: '#6B6B6B' },
    ],
  },

  camiseta: {
    id: 'camiseta', name: 'Camiseta', shortName: 'Camiseta', group: 'Vestuário',
    count: 1, file: 'models/camiseta.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [body()],
  },
  babylook: {
    id: 'babylook', name: 'Baby Look', shortName: 'Baby Look', group: 'Vestuário',
    count: 1, file: 'models/babylook.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [body()],
  },
  bone: {
    id: 'bone', name: 'Boné', shortName: 'Boné', group: 'Vestuário',
    count: 1, file: 'models/bone.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.FLAT }],
    colorParts: [{ ...body(['cap']), material: MATERIAL.FABRIC }],
  },
  chinelos: {
    id: 'chinelos', name: 'Chinelos (2 artes)', shortName: 'Chinelos', group: 'Vestuário',
    count: 2, file: 'models/chinelos.glb', hasPaper: false,
    printZones: [
      { key: 'left', label: 'Chinelo Esquerdo', meshNames: ['print.001'], mode: PRINT_MODE.FLAT },
      { key: 'right', label: 'Chinelo Direito', meshNames: ['print.002'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(['flipflop']), material: MATERIAL.FOAM },
      { key: 'straps', label: 'Tiras', meshNames: ['slipper_straps'], material: MATERIAL.PLASTIC, default: '#e5e5e5' },
    ],
  },
  chinelosEspelhado: {
    id: 'chinelosEspelhado', name: 'Chinelos (Arte Espelhada)', shortName: 'Chinelos Esp.', group: 'Vestuário',
    count: 2, file: 'models/chinelo-arteespelhada.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte (espelhada nos dois pés)', meshNames: ['print.001', 'print.002'], mode: PRINT_MODE.FLAT }],
    colorParts: [
      { ...body(['flipflop']), material: MATERIAL.FOAM },
      { key: 'straps', label: 'Tiras', meshNames: ['slipper_straps'], material: MATERIAL.PLASTIC, default: '#e5e5e5' },
    ],
  },

  almofada: {
    id: 'almofada', name: 'Almofada', shortName: 'Almofada', group: 'Casa',
    count: 1, file: 'models/almofada.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [body()],
  },
  almofadaRetangular: {
    id: 'almofadaRetangular', name: 'Almofada Retangular', shortName: 'Almofada Ret.', group: 'Casa',
    count: 1, file: 'models/almofada-ret.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [body()],
  },
  azulejo: {
    id: 'azulejo', name: 'Azulejo', shortName: 'Azulejo', group: 'Casa',
    count: 1, file: 'models/azulejo.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.FLAT }],
    colorParts: [
      body(['back']),
      { key: 'support', label: 'Suporte', meshNames: ['support', 'second_support'], material: MATERIAL.PLASTIC, default: '#e5e5e5' },
    ],
  },
  azulejoRetangular: {
    id: 'azulejoRetangular', name: 'Azulejo Retangular', shortName: 'Azulejo Ret.', group: 'Casa',
    count: 1, file: 'models/azulejo-retangulo.glb', hasPaper: false,
    cameraFit: 1.4, // peça larga: a câmera se afasta para caber inteira
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.FLAT }],
    colorParts: [
      body(['back']),
      { key: 'support', label: 'Suporte', meshNames: ['support', 'second_support'], material: MATERIAL.PLASTIC, default: '#e5e5e5' },
    ],
  },
  mousepad: {
    id: 'mousepad', name: 'Mousepad', shortName: 'Mousepad', group: 'Casa',
    count: 1, file: 'models/mousepad.glb', hasPaper: false,
    cameraFit: 1.4, // peça larga: a câmera se afasta para caber inteira
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['mousepad'], mode: PRINT_MODE.FLAT }],
    colorParts: [
      body([], { material: MATERIAL.FABRIC }),
      { key: 'base', label: 'Base de Borracha', meshNames: ['mousepad_base'], material: MATERIAL.FOAM, default: '#2b2b2b' },
    ],
    fixedParts: [
      { meshNames: ['mouse'], color: '#141414', material: MATERIAL.PLASTIC },
      { meshNames: ['mouse_wheel'], color: '#3a3a3a', material: MATERIAL.PLASTIC },
    ],
  },
  agenda: {
    id: 'agenda', name: 'Agenda', shortName: 'Agenda', group: 'Casa',
    count: 1, file: 'models/agenda.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Capa - Frente', meshNames: ['back'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Capa - Verso', meshNames: ['front'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [{ ...body(), material: MATERIAL.LEATHER }],
    fixedParts: [
      { meshNames: ['wire'], color: '#c9c9c9', material: MATERIAL.METAL },
      { meshNames: ['sheets'], color: '#f5f2ea', material: MATERIAL.CARDBOARD },
    ],
  },
  caixaCaneca: {
    id: 'caixaCaneca', name: 'Caixa para Caneca', shortName: 'Caixa', group: 'Casa',
    count: 1, file: 'models/cx-caneca.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(['right_side', 'left_side', 'top_side']), material: MATERIAL.CARDBOARD },
      { key: 'inside', label: 'Interior da Caixa', meshNames: ['inside'], material: MATERIAL.CARDBOARD, default: '#ffffff' },
    ],
  },
  chaveiroAlmofada: {
    id: 'chaveiroAlmofada', name: 'Chaveiro Almofada', shortName: 'Chaveiro', group: 'Acessórios',
    count: 1, file: 'models/chaveiro-almofada.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [body(['pillow'])],
    fixedParts: [{ meshNames: ['ring'], color: '#c9c9c9', material: MATERIAL.METAL }],
  },
  ecobag: {
    id: 'ecobag', name: 'Ecobag', shortName: 'Ecobag', group: 'Acessórios',
    count: 1, file: 'models/ecobag.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      body(),
      { key: 'strap', label: 'Alça', meshNames: ['strap'], material: MATERIAL.FABRIC, default: '#ffffff' },
    ],
  },
  mochilaSaco: {
    id: 'mochilaSaco', name: 'Mochila Saco', shortName: 'Mochila', group: 'Acessórios',
    count: 1, file: 'models/mochila-saco.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      body([], { material: MATERIAL.FABRIC }),
      { key: 'support', label: 'Reforço', meshNames: ['support'], material: MATERIAL.PLASTIC, default: '#e5e5e5' },
      { key: 'cords', label: 'Cordão', meshNames: ['cords'], material: MATERIAL.FABRIC, default: '#e5e5e5' },
    ],
  },

  garrafa1: {
    id: 'garrafa1', name: 'Garrafa 1', shortName: 'Garrafa 1', group: 'Bebidas',
    count: 1, file: 'models/garrafa1.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(), material: MATERIAL.PLASTIC },
      { key: 'cap', label: 'Tampa', meshNames: ['cap'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
  },
  garrafa2: {
    id: 'garrafa2', name: 'Garrafa 2', shortName: 'Garrafa 2', group: 'Bebidas',
    count: 1, file: 'models/garrafa2.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(), material: MATERIAL.PLASTIC },
      { key: 'cap', label: 'Tampa', meshNames: ['cap'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
    fixedParts: [{ meshNames: ['thermometer'], color: '#dfe6e9', material: MATERIAL.GLASS }],
  },
  garrafinha: {
    id: 'garrafinha', name: 'Garrafa 3', shortName: 'Garrafa 3', group: 'Bebidas',
    count: 1, file: 'models/garrafinha.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(), material: MATERIAL.PLASTIC },
      { key: 'cap', label: 'Tampa', meshNames: ['cap'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
  },
  longDrinkTransparente: {
    id: 'longDrinkTransparente', name: 'Long Drink Transparente', shortName: 'Long Drink Transp.', group: 'Bebidas',
    count: 1, file: 'models/long-drink-transparente.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [{ ...body(), material: MATERIAL.GLASS }],
    glassOpacity: { key: 'body', label: 'Transparência do copo', default: 0.8 },
  },
  longDrinkBranco: {
    id: 'longDrinkBranco', name: 'Long Drink', shortName: 'Long Drink', group: 'Bebidas',
    count: 1, file: 'models/longdrink-branco.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [{ ...body(), material: MATERIAL.PLASTIC }],
  },
  squeezeMosquetao: {
    id: 'squeezeMosquetao', name: 'Squeeze com Mosquetão', shortName: 'Squeeze', group: 'Bebidas',
    count: 1, file: 'models/squeeze-mosquetao.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(['bottom']), material: MATERIAL.PLASTIC },
      { key: 'cover', label: 'Tampa', meshNames: ['cover'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
      { key: 'handle', label: 'Alça', meshNames: ['handle', 'handle_support'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
    fixedParts: [
      { meshNames: ['handle_chrome', 'handle_chrome_button_01', 'handle_chrome_button_02'], color: '#d8d8d8', material: MATERIAL.METAL },
      { meshNames: ['internal'], color: '#000000', material: MATERIAL.HIDDEN },
    ],
  },

  /*
    ----------------------------------------------------------
    MODELOS .GLB OTIMIZADOS (public/models/)
    Gerados por scripts/optimize-models.mjs a partir dos arquivos
    originais. Nomes das peças: sem ponto ("print", "lid"...),
    porque o leitor de .glb remove pontos dos nomes.
    ----------------------------------------------------------
  */

  // --- Canecas ------------------------------------------------
  canecaLarga: {
    id: 'canecaLarga', name: 'Caneca Larga', shortName: 'Larga', group: 'Canecas',
    count: 1, file: 'models/caneca-larga.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(['bottom']),
      { key: 'handle', label: 'Alça', meshNames: ['handle', 'other'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  canecaReta: {
    id: 'canecaReta', name: 'Caneca Reta', shortName: 'Reta', group: 'Canecas',
    count: 1, file: 'models/caneca-reta.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(['bottom']),
      { key: 'handle', label: 'Alça', meshNames: ['handle', 'other'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  canecaBojuda: {
    id: 'canecaBojuda', name: 'Caneca Bojuda', shortName: 'Bojuda', group: 'Canecas',
    count: 1, file: 'models/caneca-bojuda.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle', 'others'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'edge', label: 'Borda', meshNames: ['edge'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  canecaBojuda2: {
    id: 'canecaBojuda2', name: 'Caneca Bojuda 2', shortName: 'Bojuda 2', group: 'Canecas',
    count: 1, file: 'models/caneca-bojuda-2.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle', 'others'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'edge', label: 'Borda', meshNames: ['edge'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },
  canecaTampa: {
    id: 'canecaTampa', name: 'Caneca com Tampa', shortName: 'Com Tampa', group: 'Canecas',
    count: 1, file: 'models/caneca-tampa.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(['other']),
      { key: 'handle', label: 'Alça', meshNames: ['handle'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'lid', label: 'Tampa', meshNames: ['lid'], material: MATERIAL.PLASTIC, default: '#AD7B25' },
      { key: 'sealing', label: 'Vedação da tampa', meshNames: ['sealing'], material: MATERIAL.FOAM, default: '#d9d9d9' },
    ],
  },
  xicaraCha: {
    id: 'xicaraCha', name: 'Xícara de Chá', shortName: 'Xícara', group: 'Canecas',
    count: 1, file: 'models/xicara-cha.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      body(),
      { key: 'handle', label: 'Alça', meshNames: ['handle', 'other'], material: MATERIAL.CERAMIC, default: '#ffffff' },
      { key: 'inside', label: 'Parte interna', meshNames: ['inside'], material: MATERIAL.CERAMIC, default: '#ffffff' },
    ],
  },

  // --- Vestuário (forro interno: ver liningParts em Mug.jsx) ---
  camisetaCabide: {
    id: 'camisetaCabide', name: 'Camiseta no Cabide', shortName: 'Camiseta Cabide', group: 'Vestuário',
    count: 1, file: 'models/camiseta-cabide.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [{ ...body(), material: MATERIAL.FABRIC }],
    fixedParts: [HANGER],
    liningParts: ['back_inside'],
  },
  camisetaRaglan: {
    id: 'camisetaRaglan', name: 'Camiseta Raglan', shortName: 'Raglan', group: 'Vestuário',
    count: 1, file: 'models/camiseta-raglan.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(), material: MATERIAL.FABRIC },
      { key: 'sleeves', label: 'Mangas', meshNames: ['left_sleeve', 'right_sleeve'], material: MATERIAL.FABRIC, default: '#ffffff' },
    ],
    liningParts: ['back_inside'],
  },
  camisetaRaglanCabide: {
    id: 'camisetaRaglanCabide', name: 'Camiseta Raglan no Cabide', shortName: 'Raglan Cabide', group: 'Vestuário',
    count: 1, file: 'models/camiseta-raglan-cabide.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(), material: MATERIAL.FABRIC },
      { key: 'sleeves', label: 'Mangas', meshNames: ['left_sleeve', 'right_sleeve', 'left_sleeve_end', 'right_sleeve_end'], material: MATERIAL.FABRIC, default: '#ffffff' },
    ],
    fixedParts: [HANGER],
    liningParts: ['back_inside'],
  },
  camisetaGolaV: {
    id: 'camisetaGolaV', name: 'Camiseta Gola V', shortName: 'Gola V', group: 'Vestuário',
    count: 1, file: 'models/camiseta-gola-v.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [{ ...body(), material: MATERIAL.FABRIC }],
    fixedParts: [HANGER],
    liningParts: ['back_inside'],
  },
  camisetaMangaLonga: {
    id: 'camisetaMangaLonga', name: 'Camiseta Manga Longa', shortName: 'Manga Longa', group: 'Vestuário',
    count: 1, file: 'models/camiseta-manga-longa.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(), material: MATERIAL.FABRIC },
      { key: 'sleeves', label: 'Mangas', meshNames: ['left_sleeve', 'right_sleeve'], material: MATERIAL.FABRIC, default: '#ffffff' },
    ],
    fixedParts: [HANGER],
    liningParts: ['back_inside'],
  },
  cropped: {
    id: 'cropped', name: 'Cropped', shortName: 'Cropped', group: 'Vestuário',
    count: 1, file: 'models/cropped.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [{ ...body(), material: MATERIAL.FABRIC }],
    fixedParts: [HANGER],
    liningParts: ['back_inside'],
  },
  regata: {
    id: 'regata', name: 'Regata', shortName: 'Regata', group: 'Vestuário',
    count: 1, file: 'models/regata.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [{ ...body(), material: MATERIAL.FABRIC }],
    fixedParts: [HANGER],
    liningParts: ['back_inside'],
  },
  moletom: {
    id: 'moletom', name: 'Moletom', shortName: 'Moletom', group: 'Vestuário',
    count: 1, file: 'models/moletom.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(), material: MATERIAL.FABRIC },
      { key: 'ribs', label: 'Punhos e barra', meshNames: ['left_cuff', 'right_cuff', 'bottom'], material: MATERIAL.FABRIC, default: '#ffffff' },
    ],
    fixedParts: [HANGER],
    liningParts: ['back_inside'],
  },
  camisaPolo: {
    id: 'camisaPolo', name: 'Camisa Polo', shortName: 'Polo', group: 'Vestuário',
    count: 1, file: 'models/polo.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(), material: MATERIAL.FABRIC },
      { key: 'collar', label: 'Gola', meshNames: ['neck'], material: MATERIAL.FABRIC, default: '#ffffff' },
      { key: 'buttons', label: 'Botões', meshNames: ['button1', 'button2'], material: MATERIAL.PLASTIC, default: '#ffffff' },
    ],
    liningParts: ['back_inside', 'front_inside'],
  },
  poloBabyLook: {
    id: 'poloBabyLook', name: 'Polo Baby Look', shortName: 'Polo Baby Look', group: 'Vestuário',
    count: 1, file: 'models/polo-feminina.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(), material: MATERIAL.FABRIC },
      { key: 'collar', label: 'Gola', meshNames: ['neck'], material: MATERIAL.FABRIC, default: '#ffffff' },
      { key: 'buttons', label: 'Botões', meshNames: ['button1', 'button2'], material: MATERIAL.PLASTIC, default: '#ffffff' },
    ],
    liningParts: ['back_inside', 'front_inside'],
  },

  // --- Casa ----------------------------------------------------
  agendaElastico: {
    id: 'agendaElastico', name: 'Agenda com Elástico', shortName: 'Agenda Elástico', group: 'Casa',
    count: 1, file: 'models/agenda-elastico.glb', hasPaper: false,
    // como na Agenda original, a peça "back" é a capa da frente (espiral à esquerda)
    printZones: [
      { key: 'front', label: 'Capa - Frente', meshNames: ['back'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Capa - Verso', meshNames: ['front'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(['agenda']), material: MATERIAL.LEATHER },
      { key: 'elastic', label: 'Elástico', meshNames: ['elastic'], material: MATERIAL.FABRIC, default: '#1a1a1a' },
    ],
    fixedParts: [
      { meshNames: ['wire'], color: '#c9c9c9', material: MATERIAL.METAL },
      { meshNames: ['sheets'], color: '#f5f2ea', material: MATERIAL.CARDBOARD },
    ],
  },
  cadernoEspiral: {
    id: 'cadernoEspiral', name: 'Caderno Espiral', shortName: 'Caderno', group: 'Casa',
    count: 1, file: 'models/caderno-espiral.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Capa - Frente', meshNames: ['cover'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Capa - Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [{ ...body(), material: MATERIAL.CARDBOARD }],
    fixedParts: [
      { meshNames: ['wire'], color: '#c9c9c9', material: MATERIAL.METAL },
      { meshNames: ['sheets'], color: '#f5f2ea', material: MATERIAL.CARDBOARD },
    ],
  },
  pratoSuporte: {
    id: 'pratoSuporte', name: 'Prato com Suporte', shortName: 'Prato', group: 'Casa',
    count: 1, file: 'models/prato-suporte.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.FLAT }],
    colorParts: [
      body(['plate']),
      { key: 'support', label: 'Suporte', meshNames: ['support'], material: MATERIAL.PLASTIC, default: '#2b2b2b' },
    ],
  },

  // --- Acessórios ----------------------------------------------
  ecobagLarga: {
    id: 'ecobagLarga', name: 'Ecobag Larga', shortName: 'Ecobag Larga', group: 'Acessórios',
    count: 1, file: 'models/ecobag-larga.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(['inside']), material: MATERIAL.FABRIC },
      { key: 'strap', label: 'Alça', meshNames: ['handle'], material: MATERIAL.FABRIC, default: '#ffffff' },
    ],
    fixedParts: [{ meshNames: ['holder'], color: '#9a9a9a', material: MATERIAL.METAL }],
  },
  ecobagAlta: {
    id: 'ecobagAlta', name: 'Ecobag Alta', shortName: 'Ecobag Alta', group: 'Acessórios',
    count: 1, file: 'models/ecobag-alta.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(['inside']), material: MATERIAL.FABRIC },
      { key: 'strap', label: 'Alça', meshNames: ['handle'], material: MATERIAL.FABRIC, default: '#ffffff' },
    ],
    fixedParts: [{ meshNames: ['holder'], color: '#9a9a9a', material: MATERIAL.METAL }],
  },
  chaveiroAlmofada2: {
    id: 'chaveiroAlmofada2', name: 'Chaveiro Almofada 2', shortName: 'Chaveiro 2', group: 'Acessórios',
    count: 1, file: 'models/chaveiro-almofada-2.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [
      { ...body(), material: MATERIAL.FABRIC },
      { key: 'tab', label: 'Alcinha', meshNames: ['other'], material: MATERIAL.FABRIC, default: '#ffffff' },
    ],
    fixedParts: [{ meshNames: ['keychain_ring'], color: '#c9c9c9', material: MATERIAL.METAL }],
  },
  chaveiroOsso: {
    id: 'chaveiroOsso', name: 'Chaveiro Osso (Pet)', shortName: 'Chaveiro Osso', group: 'Acessórios',
    count: 1, file: 'models/chaveiro-osso.glb', hasPaper: false,
    printZones: [
      { key: 'front', label: 'Frente', meshNames: ['front'], mode: PRINT_MODE.FLAT },
      { key: 'back', label: 'Verso', meshNames: ['back'], mode: PRINT_MODE.FLAT },
    ],
    colorParts: [body(['other'])],
    fixedParts: [{ meshNames: ['ring'], color: '#c9c9c9', material: MATERIAL.METAL }],
  },

  // --- Bebidas -------------------------------------------------
  garrafaTampaEsportiva: {
    id: 'garrafaTampaEsportiva', name: 'Garrafa Tampa Esportiva', shortName: 'Tampa Esportiva', group: 'Bebidas',
    count: 1, file: 'models/garrafa-tampa-esportiva.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(), material: MATERIAL.PLASTIC },
      { key: 'cap', label: 'Tampa', meshNames: ['cap'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
  },
  garrafaCanudo: {
    id: 'garrafaCanudo', name: 'Garrafa com Canudo', shortName: 'Com Canudo', group: 'Bebidas',
    count: 1, file: 'models/garrafa-canudo.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(['bottom', 'rim']), material: MATERIAL.PLASTIC },
      { key: 'cap', label: 'Tampa', meshNames: ['cap', 'border'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
      { key: 'hook', label: 'Alça', meshNames: ['hook'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
      { key: 'straw', label: 'Canudo', meshNames: ['straw'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
  },
  squeezeBico: {
    id: 'squeezeBico', name: 'Squeeze com Bico', shortName: 'Squeeze Bico', group: 'Bebidas',
    count: 1, file: 'models/squeeze-bico.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(), material: MATERIAL.PLASTIC },
      { key: 'cap', label: 'Tampa', meshNames: ['cap'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
      { key: 'spout', label: 'Bico', meshNames: ['spout'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
  },
  garrafaTermica: {
    id: 'garrafaTermica', name: 'Garrafa Térmica', shortName: 'Térmica', group: 'Bebidas',
    count: 1, file: 'models/garrafa-termica.glb', hasPaper: false,
    printZones: [{ key: 'main', label: 'Arte', meshNames: ['print'], mode: PRINT_MODE.CYLINDRICAL }],
    colorParts: [
      { ...body(['body', 'bottom']), material: MATERIAL.PLASTIC },
      { key: 'cap', label: 'Tampa', meshNames: ['cap'], material: MATERIAL.PLASTIC, default: '#1a1a1a' },
    ],
  },
}

/*
  BORDA DA CANECA (rimBand)
  Nas canecas sem uma peça própria de borda no arquivo 3D, a borda
  é separada na hora pelo site (Mug.jsx → splitRim): a faixa do topo
  (lábio da caneca e o comecinho da parede interna) ganha cor própria.
  As Canecas Bojudas já têm a peça "edge" (Borda) no arquivo.
*/
const RIM_MODELS = [
  'single', 'duo', 'trio', 'trioFrente', 'duoFrente', 'duoDiagonal', 'trioPaper', 'canecaDeitada',
  'canecaGlitter', 'canecaCoracao', 'canecaPequena', 'canecaCasal', 'canecaColher', 'canecaConica',
  'canecaMagica', 'duasCanecasDif', 'canecaLarga', 'canecaReta', 'xicaraCha',
]

for (const id of RIM_MODELS) {
  const model = MODELS[id]
  const inside = model.colorParts.find((p) => p.key === 'inside') || model.colorParts[0]

  model.rimBand = true
  // follows: enquanto a borda não for escolhida, ela acompanha a cor da parte interna (como era antes)
  model.colorParts.push({ key: 'rim', label: 'Borda', meshNames: [], material: MATERIAL.CERAMIC, default: inside.default, follows: inside.key })
}

export const DEFAULT_MODEL_ID = 'single'

export const MODEL_GROUPS = [
  'Canecas',
  'Vestuário',
  'Casa',
  'Acessórios',
  'Bebidas',
]

export function getModel(modelId) {
  return MODELS[modelId] || MODELS[DEFAULT_MODEL_ID]
}
