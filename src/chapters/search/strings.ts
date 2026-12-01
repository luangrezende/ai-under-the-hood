import type { Lang } from "../../shared/i18n.ts";

type Text = Record<Lang, string>;

export const S = {
  title: { en: "How AI searches by meaning", pt: "Como a IA busca pelo significado" },
  lede: {
    en: "Pick a question and follow what happens to it, step by step.",
    pt: "Escolha uma pergunta e veja o que acontece com ela, passo a passo.",
  },
  placeholder: { en: "Ask something, in English or Portuguese", pt: "Pergunte algo, em português ou inglês" },
  search: { en: "Search", pt: "Buscar" },

  modelIdle: {
    en: "Examples are instant. Your own question downloads a 135 MB model once, then runs in your browser.",
    pt: "Os exemplos são instantâneos. Uma pergunta sua baixa um modelo de 135 MB uma vez, que roda no seu navegador.",
  },
  modelLoading: { en: "Downloading the model", pt: "Baixando o modelo" },
  modelReady: { en: "Model ready. Nothing you type leaves your browser.", pt: "Modelo pronto. Nada do que você digita sai do seu navegador." },
  modelError: { en: "The model failed to load:", pt: "O modelo não carregou:" },
  thinking: { en: "Reading your question…", pt: "Lendo sua pergunta…" },

  step1: { en: "The words are split into pieces", pt: "As palavras viram pedaços" },
  step1Caption: {
    en: "The model doesn't read words. It reads pieces from a fixed list of {vocab}.",
    pt: "O modelo não lê palavras. Ele lê pedaços de uma lista fixa de {vocab}.",
  },
  step2: { en: "The pieces become 384 numbers", pt: "Os pedaços viram 384 números" },
  step2Caption: {
    en: "Each square is one number: orange above zero, blue below. Alone they mean nothing. Together they describe what the sentence is about.",
    pt: "Cada quadrado é um número: laranja acima de zero, azul abaixo. Sozinhos não dizem nada. Juntos, descrevem do que a frase fala.",
  },
  step3: { en: "Similar meanings land close together", pt: "Significados parecidos ficam perto" },
  step3Caption: {
    en: "Each dot is one of {n} sentences, drawn in 2D with t-SNE. The star is your question; the lines go to its 3 closest sentences.",
    pt: "Cada ponto é uma das {n} frases, desenhadas em 2D com t-SNE. A estrela é sua pergunta; as linhas vão até as 3 frases mais próximas.",
  },
  step4: { en: "Same words or same meaning?", pt: "Mesmas palavras ou mesmo significado?" },
  keywordTitle: { en: "Same words", pt: "Mesmas palavras" },
  keywordSub: { en: "Classic keyword search (BM25)", pt: "Busca clássica por palavra-chave (BM25)" },
  keywordNone: { en: "No sentence shares a word with the question.", pt: "Nenhuma frase tem uma palavra da pergunta." },
  meaningTitle: { en: "Same meaning", pt: "Mesmo significado" },
  meaningSub: { en: "Search by embeddings (cosine similarity)", pt: "Busca por embeddings (similaridade de cosseno)" },

  step5: { en: "What the chatbot reads", pt: "O que o chatbot lê" },
  step5Caption: {
    en: "A chatbot with search (RAG) doesn't look anything up itself. The 3 closest sentences are pasted into its prompt, and it only reads them.",
    pt: "Um chatbot com busca (RAG) não procura nada sozinho. As 3 frases mais próximas são coladas no prompt, e ele só lê.",
  },

  topics: {
    cooking: { en: "cooking", pt: "cozinha" },
    cars: { en: "cars", pt: "carros" },
    space: { en: "space", pt: "espaço" },
    sports: { en: "sports", pt: "esportes" },
    health: { en: "health", pt: "saúde" },
    tech: { en: "tech", pt: "tecnologia" },
    animals: { en: "animals", pt: "animais" },
    money: { en: "money", pt: "dinheiro" },
  } as Record<string, Text>,

  /** Shown under the comparison after picking an example. Kept in line with `npm run report`. */
  presetWhy: {
    car: {
      en: "The right answer, about a weak battery on frosty days, shares no word with the question. Keyword search can only find 'car', 'cold' and 'morning' in unrelated sentences.",
      pt: "A resposta certa, da bateria fraca em dias gelados, não tem nenhuma palavra da pergunta. A palavra-chave só acha 'carro', 'manhã' e 'fria' em frases que não têm nada a ver.",
    },
    save: {
      en: "Keyword search matches 'save' in a sentence about backing up files. Search by meaning goes to the money sentences.",
      pt: "A palavra-chave só acha 'dinheiro' na frase da inflação. A busca por significado traz as frases de finanças.",
    },
    "python-animal": {
      en: "Same word, two meanings. Keyword search puts the programming error first; the rest of the question ('how big') tells the model you mean the snake.",
      pt: "Mesma palavra, dois sentidos. A palavra-chave põe o erro de programação em primeiro; o resto da pergunta ('tamanho') diz ao modelo que é a cobra.",
    },
    "python-code": {
      en: "Now the words around 'python' point to code, and the snake drops to second place.",
      pt: "Agora as palavras em volta de 'python' apontam para código, e a cobra cai para o segundo lugar.",
    },
    bank: {
      en: "In English, a bank is also the edge of a river. Keyword search returns the otters; search by meaning returns the banks.",
      pt: "'Banco' também é o banco da praça. A palavra-chave traz o gato dormindo no banco; o significado traz os bancos de verdade.",
    },
    bench: {
      en: "Here the context is a cat on a bench, and both searches agree.",
      pt: "Agora o contexto é um gato no banco. Repare que o significado traz a onça antes: o modelo deu muito peso a 'gato'.",
    },
    sugar: {
      en: "Search by meaning is not magic: models are weak at negation. 'Sugar-free' wins here, but the cake with three cups of sugar is a close second. In Portuguese it comes first.",
      pt: "Busca por significado não é mágica: o modelo entende mal o 'sem'. O bolo com três xícaras de açúcar vem em primeiro.",
    },
    cross: {
      en: "A question in Portuguese over English sentences. No word in common, yet it lands in the right place: this model was trained on more than 50 languages.",
      pt: "Uma pergunta em inglês sobre frases em português. Nenhuma palavra em comum, e mesmo assim ela cai no lugar certo: o modelo foi treinado em mais de 50 idiomas.",
    },
  } as Record<string, Text>,
};

export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}
