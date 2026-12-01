import type { Lang } from "../../shared/i18n.ts";

// Short on purpose: one idea per screen, at most two sentences.
export const S = {
  title: { en: "How does a chatbot write?", pt: "Como um chatbot escreve?" },
  lede: {
    en: "Pick a start. A tiny language model, built right here from {n} sentences, will continue it one word at a time.",
    pt: "Escolha um começo. Um modelo de linguagem pequeno, feito aqui mesmo com {n} frases, vai continuar uma palavra de cada vez.",
  },
  choiceLabel: { en: "Start", pt: "Começo" },
  end: { en: "(end)", pt: "(fim)" },

  nextTitle: { en: "It only guesses the next word", pt: "Ele só adivinha a próxima palavra" },
  nextText: {
    en: "Given the text so far, it gives a chance to each word that could come next.",
    pt: "Com o texto até aqui, ele dá uma chance para cada palavra que pode vir depois.",
  },
  nextTerm: { en: "next-word prediction (real chatbots predict tokens)", pt: "previsão da próxima palavra (os de verdade preveem tokens)" },

  countTitle: { en: "The chances come from what it read", pt: "As chances vêm do que ele leu" },
  countText: {
    en: "It looks at the last words, “{ctx}”, and counts what came after them in its {n} sentences:",
    pt: "Ele olha as últimas palavras, “{ctx}”, e conta o que veio depois delas nas {n} frases:",
  },
  countNote: {
    en: "Real chatbots learned this with a huge neural network instead of counting, from a big share of the internet. Same idea: what usually comes next.",
    pt: "Os chatbots de verdade aprenderam isso com uma rede neural enorme em vez de contar, a partir de boa parte da internet. Mesma ideia: o que costuma vir depois.",
  },
  countTerm: { en: "language model (here, an n-gram model)", pt: "modelo de linguagem (aqui, um modelo n-grama)" },

  pickTitle: { en: "It picks one, with a bit of luck", pt: "Ele sorteia uma, com um pouco de sorte" },
  pickText: {
    en: "Likely words win more often, but not always. That's why the same question can get different answers.",
    pt: "Palavras prováveis ganham mais vezes, mas não sempre. Por isso a mesma pergunta pode ter respostas diferentes.",
  },
  picked: { en: "Picked: {w}", pt: "Sorteada: {w}" },
  pickTerm: { en: "sampling", pt: "amostragem" },

  loopTitle: { en: "Then it does it again, word by word", pt: "E faz de novo, palavra por palavra" },
  loopText: {
    en: "The new word joins the text, and the whole thing repeats until it picks the end.",
    pt: "A palavra nova entra no texto, e tudo se repete até ele sortear o fim.",
  },
  again: { en: "Write again", pt: "Escrever de novo" },
  limitWhy: {
    en: "It only sees “Brazil is”. In what it read, “São Paulo” came after those words twice and “Brasília” once. It sounds sure, and it's wrong.",
    pt: "Ele só vê “Brasil é”. No que ele leu, “São Paulo” veio depois dessas palavras duas vezes e “Brasília” uma. Parece ter certeza, e está errado.",
  },
  loopTerm: { en: "autoregressive generation", pt: "geração autorregressiva" },

  tempTitle: { en: "Temperature: safe or surprising", pt: "Temperatura: seguro ou surpreendente" },
  tempText: {
    en: "One setting reshapes the chances before the pick. Same start, same luck, three temperatures:",
    pt: "Um ajuste muda as chances antes do sorteio. Mesmo começo, mesma sorte, três temperaturas:",
  },
  temps: {
    en: ["Low: the favourite almost always wins", "Normal: chances as counted", "High: long shots get a real chance"],
    pt: ["Baixa: a favorita quase sempre ganha", "Normal: as chances como foram contadas", "Alta: as zebras ganham chance de verdade"],
  } as Record<Lang, string[]>,
  tempTerm: { en: "temperature", pt: "temperatura" },

  recapTitle: { en: "That's how it writes", pt: "É assim que ele escreve" },
  recap: {
    en: ["Text so far", "Chances for each word", "Pick one", "Add it", "Repeat"],
    pt: ["Texto até aqui", "Chance de cada palavra", "Sorteia uma", "Junta no texto", "Repete"],
  } as Record<Lang, string[]>,
  recapText: {
    en: "A chatbot writes one word at a time, always with this same loop. It doesn't plan the sentence and doesn't look facts up.",
    pt: "Um chatbot escreve uma palavra de cada vez, sempre com esse mesmo ciclo. Ele não planeja a frase e não consulta fatos.",
  },
  limitText: { en: "That's why it can sound sure and still be wrong. Watch:", pt: "Por isso ele pode parecer seguro e mesmo assim errar. Veja:" },
  restart: { en: "Start over", pt: "Recomeçar" },
};
