import type { Lang } from "../../shared/i18n.ts";

type Text = Record<Lang, string>;

// Short on purpose: one idea per screen, at most two sentences.
export const S = {
  title: { en: "How does AI see a picture?", pt: "Como a IA enxerga uma imagem?" },
  lede: {
    en: "Draw a circle, a square or a triangle. A tiny vision model, trained right here in your browser, will tell which one it is.",
    pt: "Desenhe um círculo, um quadrado ou um triângulo. Um modelo de visão pequeno, treinado aqui no seu navegador, vai dizer qual é.",
  },
  padLabel: { en: "Drawing area", pt: "Área de desenho" },
  clear: { en: "Clear", pt: "Limpar" },
  go: { en: "See it", pt: "Ver" },
  examples: { en: "Or use one of ours:", pt: "Ou use um dos nossos:" },
  choiceLabel: { en: "Picture", pt: "Imagem" },
  yours: { en: "your drawing", pt: "seu desenho" },
  shapes: {
    circle: { en: "a circle", pt: "um círculo" },
    square: { en: "a square", pt: "um quadrado" },
    triangle: { en: "a triangle", pt: "um triângulo" },
    star: { en: "a star", pt: "uma estrela" },
  } as Record<string, Text>,
  shapeNames: {
    circle: { en: "Circle", pt: "Círculo" },
    square: { en: "Square", pt: "Quadrado" },
    triangle: { en: "Triangle", pt: "Triângulo" },
  } as Record<string, Text>,

  pixelsTitle: { en: "To a computer, a picture is just numbers", pt: "Para o computador, imagem é só número" },
  pixelsText: {
    en: "Your picture, shrunk to {side} × {side} = {n} squares. Each square is a number: 0 is empty, 1 is ink.",
    pt: "Sua imagem, reduzida a {side} × {side} = {n} quadradinhos. Cada um é um número: 0 é vazio, 1 é tinta.",
  },
  pixelsTerm: { en: "pixels (a grayscale image)", pt: "pixels (imagem em tons de cinza)" },

  windowTitle: { en: "A small window slides over it", pt: "Uma janelinha passa por cima dela" },
  windowText: {
    en: "This 3 × 3 window holds numbers shaped like a vertical stroke. At each spot it multiplies and adds: a good fit lights up.",
    pt: "Essa janela 3 × 3 guarda números no formato de um traço vertical. Em cada ponto ela multiplica e soma: onde encaixa, acende.",
  },
  window: { en: "The window", pt: "A janela" },
  picture: { en: "The picture", pt: "A imagem" },
  found: { en: "Where it fits", pt: "Onde encaixa" },
  windowTerm: { en: "convolution (filter or kernel)", pt: "convolução (filtro ou kernel)" },

  mapsTitle: { en: "Four windows, four kinds of stroke", pt: "Quatro janelas, quatro tipos de traço" },
  mapsText: {
    en: "Each window makes its own map of where it found its stroke.",
    pt: "Cada janela faz o próprio mapa de onde achou o traço dela.",
  },
  kernels: {
    vertical: { en: "Vertical", pt: "Vertical" },
    horizontal: { en: "Horizontal", pt: "Horizontal" },
    down: { en: "Diagonal ↘", pt: "Diagonal ↘" },
    up: { en: "Diagonal ↗", pt: "Diagonal ↗" },
  } as Record<string, Text>,
  mapsNote: {
    en: "Real models learn thousands of windows by themselves, in many layers. Ours has four, written by hand.",
    pt: "Os modelos de verdade aprendem milhares de janelas sozinhos, em várias camadas. O nosso tem quatro, escritas à mão.",
  },
  mapsTerm: { en: "feature maps", pt: "mapas de características" },

  poolTitle: { en: "Then it zooms out", pt: "Depois ela afasta o zoom" },
  poolText: {
    en: "From each {k} × {k} block it keeps only the strongest value. A stroke a little to the side still counts.",
    pt: "De cada bloco {k} × {k} ela guarda só o valor mais forte. Um traço um pouco para o lado ainda conta.",
  },
  poolNote: {
    en: "{maps} maps × {cells} values = {n} clues for the next step.",
    pt: "{maps} mapas × {cells} valores = {n} pistas para o próximo passo.",
  },
  poolTerm: { en: "max pooling", pt: "max pooling" },

  voteTitle: { en: "Last, the clues vote", pt: "Por fim, as pistas votam" },
  voteText: {
    en: "Each clue pushes toward some shapes and away from others. The pushes add up to a chance for each shape.",
    pt: "Cada pista empurra para umas formas e para longe de outras. Os empurrões somam e viram uma chance para cada forma.",
  },
  sees: { en: "It sees: {shape}", pt: "Ela vê: {shape}" },
  voteNote: {
    en: "How hard each clue pushes was learned from {n} computer-drawn shapes, in {ms} ms, just now. On {m} it had never seen, it got {acc}% right.",
    pt: "A força de cada pista foi aprendida com {n} formas desenhadas pelo computador, em {ms} ms, agora há pouco. Em {m} que ela nunca tinha visto, acertou {acc}%.",
  },
  limitWhy: {
    en: "It never saw a star, so it can't say \"star\". It picked the closest shape it knows, and it's {p}% sure.",
    pt: "Ela nunca viu uma estrela, então não sabe dizer \"estrela\". Escolheu a forma conhecida mais parecida, e com {p}% de certeza.",
  },
  voteTerm: { en: "classifier (softmax)", pt: "classificador (softmax)" },

  recapTitle: { en: "That's how it sees", pt: "É assim que ela enxerga" },
  recap: {
    en: ["Pixels", "Small windows", "Zoom out", "Vote", "Answer"],
    pt: ["Pixels", "Janelinhas", "Afasta o zoom", "Votação", "Resposta"],
  } as Record<Lang, string[]>,
  recapText: {
    en: "A vision model never \"looks\". It turns pixels into numbers, finds small patterns, then bigger ones, and votes.",
    pt: "Um modelo de visão nunca \"olha\". Ele transforma pixels em números, acha padrões pequenos, depois maiores, e vota.",
  },
  limitText: { en: "It's not magic: it only knows three shapes. Show it a star:", pt: "Não é mágica: ela só conhece três formas. Mostre uma estrela:" },
  restart: { en: "Draw again", pt: "Desenhar de novo" },
};
