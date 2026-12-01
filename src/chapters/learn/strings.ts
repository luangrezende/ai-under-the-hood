import type { Lang } from "../../shared/i18n.ts";

// Short on purpose: one idea per screen, at most two sentences.
export const S = {
  title: { en: "How does a machine learn?", pt: "Como uma máquina aprende?" },
  lede: {
    en: "We'll teach a tiny network to tell orange dots from blue ones, live in your browser. It starts knowing nothing.",
    pt: "Vamos ensinar uma rede pequena a separar pontos laranja de azuis, ao vivo no seu navegador. Ela começa sem saber nada.",
  },
  choiceLabel: { en: "Shape", pt: "Formato" },
  shapes: {
    circle: { en: "Inside or outside a circle", pt: "Dentro ou fora de um círculo" },
    moons: { en: "Two moons", pt: "Duas luas" },
    corners: { en: "Opposite corners", pt: "Cantos opostos" },
  },
  limitChoice: { en: "Circle, with 1 neuron", pt: "Círculo, com 1 neurônio" },

  taskTitle: { en: "The task: colour the whole square", pt: "A tarefa: pintar o quadrado inteiro" },
  taskText: {
    en: "Each dot is an example with the right answer. From them, the machine must guess the colour of every other spot.",
    pt: "Cada ponto é um exemplo com a resposta certa. A partir deles, a máquina tem que adivinhar a cor de todo o resto.",
  },
  taskTerm: { en: "training data", pt: "dados de treino" },

  guessTitle: { en: "At first, it guesses at random", pt: "No começo, ela chuta" },
  guessText: {
    en: "Its {k} knobs start as random numbers. The shade is its guess: it gets {right} of {n} dots right.",
    pt: "Os {k} botões dela começam com números aleatórios. A sombra é o chute: ela acerta {right} de {n} pontos.",
  },
  guessNote: { en: "Dots with a ring are the ones it gets wrong.", pt: "Os pontos com anel são os que ela erra." },
  guessTerm: { en: "random weights", pt: "pesos aleatórios" },

  lossTitle: { en: "It measures how wrong it is", pt: "Ela mede o quanto errou" },
  lossDot: {
    en: "This dot is {color}. The network says: {p}% {color}.",
    pt: "Este ponto é {color}. A rede diz: {p}% {color}.",
  },
  lossAll: { en: "All the mistakes add up to one number:", pt: "Todos os erros viram um número só:" },
  lossLabel: { en: "mistake score", pt: "nota de erro" },
  lossTerm: { en: "loss function (cross-entropy)", pt: "função de perda (entropia cruzada)" },
  orange: { en: "orange", pt: "laranja" },
  blue: { en: "blue", pt: "azul" },

  knobTitle: { en: "It turns every knob a little", pt: "Ela gira cada botão um pouco" },
  knobText: {
    en: "For each of the {k} knobs, math says which way makes the mistake smaller. Every knob turns a little that way.",
    pt: "Para cada um dos {k} botões, a matemática diz para que lado o erro diminui. Cada botão gira um pouco para lá.",
  },
  knobAfter: { en: "After {s} small turns, the mistake score went from {a} to {b}.", pt: "Depois de {s} giros pequenos, a nota de erro foi de {a} para {b}." },
  knobTerm: { en: "gradient descent (the direction comes from backpropagation)", pt: "descida do gradiente (a direção vem da retropropagação)" },

  repeatTitle: { en: "Then it repeats, many times", pt: "E repete, muitas vezes" },
  repeatText: {
    en: "Guess, measure, turn the knobs. The border bends until the colours are apart.",
    pt: "Chuta, mede, gira os botões. A borda vai se curvando até separar as cores.",
  },
  round: { en: "Round {r} of {total} · right: {c} of {n}", pt: "Rodada {r} de {total} · acertos: {c} de {n}" },
  again: { en: "Watch again", pt: "Ver de novo" },
  limitWhy: {
    en: "With 1 neuron, the border can only be a straight line. It gets stuck at {c} of {n}.",
    pt: "Com 1 neurônio, a borda só pode ser uma linha reta. Ela empaca em {c} de {n}.",
  },
  repeatTerm: { en: "training", pt: "treinamento" },

  newTitle: { en: "Now it answers for new dots", pt: "Agora ela responde para pontos novos" },
  newText: {
    en: "Tap anywhere on the square. There was no example there, and it still answers.",
    pt: "Toque em qualquer lugar do quadrado. Não havia exemplo ali, e mesmo assim ela responde.",
  },
  probe: { en: "Here: {p}% orange.", pt: "Aqui: {p}% laranja." },
  newTerm: { en: "inference", pt: "inferência" },

  recapTitle: { en: "That's how it learns", pt: "É assim que ela aprende" },
  recap: {
    en: ["Examples", "Guess", "Measure the mistake", "Turn the knobs", "Repeat"],
    pt: ["Exemplos", "Chute", "Medir o erro", "Girar os botões", "Repetir"],
  } as Record<Lang, string[]>,
  recapText: {
    en: "Learning is just this: knobs tuned until the mistakes are small. Big AI models do the same, with far more knobs and examples.",
    pt: "Aprender é só isso: botões ajustados até os erros ficarem pequenos. Os modelos grandes fazem igual, com muito mais botões e exemplos.",
  },
  limitText: { en: "It's not magic. With just 1 neuron it can only draw a straight line:", pt: "Não é mágica. Com só 1 neurônio ela só consegue traçar uma linha reta:" },
  restart: { en: "Start over", pt: "Recomeçar" },
};
