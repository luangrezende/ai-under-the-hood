import type { Lang } from "../../shared/i18n.ts";

type Text = Record<Lang, string>;

// Short on purpose: one idea per screen, at most two sentences.
export const S = {
  title: { en: "How does AI draw a picture?", pt: "Como a IA desenha uma imagem?" },
  lede: {
    en: "Pick what to draw. A tiny image generator will paint it out of pure noise, right here in your browser.",
    pt: "Escolha o que desenhar. Um gerador de imagens pequeno vai pintar isso a partir de puro ruído, aqui no seu navegador.",
  },
  choiceLabel: { en: "Prompt", pt: "Pedido" },
  prompts: {
    heart: { en: "a heart", pt: "um coração" },
    star: { en: "a star", pt: "uma estrela" },
    moon: { en: "a moon", pt: "uma lua" },
    tree: { en: "a tree", pt: "uma árvore" },
  } as Record<string, Text>,
  limitPrompt: { en: "a cat", pt: "um gato" },

  noiseTitle: { en: "It starts from pure static", pt: "Começa do puro chiado" },
  noiseText: {
    en: "No sketch, no plan: {n} random numbers, one per colour of each pixel.",
    pt: "Sem rascunho, sem plano: {n} números aleatórios, um para cada cor de cada pixel.",
  },
  noiseTerm: { en: "Gaussian noise", pt: "ruído gaussiano" },

  ruinTitle: { en: "It learned by watching pictures get ruined", pt: "Ela aprendeu vendo imagens serem estragadas" },
  ruinText: {
    en: "In training, it saw its {n} pictures under more and more noise, and practised undoing it.",
    pt: "No treino, ela viu as {n} imagens dela debaixo de cada vez mais ruído, e treinou desfazer isso.",
  },
  ruinTerm: { en: "forward diffusion", pt: "difusão direta" },

  guessTitle: { en: "Its one skill: guess what's under the noise", pt: "A única habilidade: adivinhar o que há sob o ruído" },
  guessText: {
    en: "Under heavy noise, the guess is a blur: a mix of everything that could be there.",
    pt: "Com muito ruído, o chute é um borrão: uma mistura de tudo que poderia estar ali.",
  },
  noisy: { en: "Noisy", pt: "Com ruído" },
  guess: { en: "Its guess", pt: "O chute" },
  guessNote: {
    en: "Real models train a neural network to make this guess. With only {n} pictures, ours can compute it exactly.",
    pt: "Os modelos de verdade treinam uma rede neural para fazer esse chute. Com só {n} imagens, o nosso calcula ele exato.",
  },
  guessTerm: { en: "denoiser", pt: "removedor de ruído (denoiser)" },

  stepsTitle: { en: "Then a small step toward the guess, again and again", pt: "Depois um passo pequeno na direção do chute, de novo e de novo" },
  stepsText: {
    en: "Each step removes a little noise. The guess gets sharper, and the picture follows it.",
    pt: "Cada passo tira um pouco do ruído. O chute fica mais nítido, e a imagem vai atrás.",
  },
  now: { en: "The picture", pt: "A imagem" },
  step: { en: "Step {k} of {n}", pt: "Passo {k} de {n}" },
  again: { en: "Watch again", pt: "Ver de novo" },
  limitWhy: {
    en: "It never saw a cat, so the words steered nothing. It drew {thing}: one of its {n} pictures.",
    pt: "Ela nunca viu um gato, então as palavras não guiaram nada. Ela desenhou {thing}: uma das {n} imagens dela.",
  },
  stepsTerm: { en: "reverse diffusion (sampling)", pt: "difusão reversa (amostragem)" },

  wordsTitle: { en: "Your words steer every guess", pt: "Suas palavras guiam cada chute" },
  wordsText: {
    en: "Same starting noise, different words. The prompt decides which pictures count as a good guess.",
    pt: "Mesmo ruído de partida, palavras diferentes. O pedido decide quais imagens valem como um bom chute.",
  },
  wordsTerm: { en: "conditioning (text guidance)", pt: "condicionamento (guia por texto)" },

  recapTitle: { en: "That's how it draws", pt: "É assim que ela desenha" },
  recap: {
    en: ["Noise", "Guess the picture", "Small step", "Repeat", "Image"],
    pt: ["Ruído", "Chuta a imagem", "Passo pequeno", "Repete", "Imagem"],
  } as Record<Lang, string[]>,
  recapText: {
    en: "An image generator never draws lines. It removes noise, step by step, toward what the words describe.",
    pt: "Um gerador de imagens nunca traça linhas. Ele tira ruído, passo a passo, na direção do que as palavras descrevem.",
  },
  limitText: { en: "It's not magic: it can only make what it has seen. It never saw a cat:", pt: "Não é mágica: ela só faz o que já viu. Ela nunca viu um gato:" },
  restart: { en: "Start over", pt: "Recomeçar" },
};
