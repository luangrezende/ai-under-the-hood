import type { Lang } from "../../shared/i18n.ts";

type Text = Record<Lang, string>;

export const S = {
  eyebrow: { en: "Chapter 1 · Search", pt: "Capítulo 1 · Busca" },
  title: { en: "How AI finds things: by meaning, not by words", pt: "Como a IA busca: pelo significado, não pelas palavras" },
  lede: {
    en: "Type a question and watch it turn into numbers, land on a map of meaning and pull up the closest sentences, even the ones that share no word with it.",
    pt: "Digite uma pergunta e veja ela virar números, cair num mapa de significados e trazer as frases mais próximas, até as que não têm nenhuma palavra em comum com ela.",
  },
  placeholder: { en: "Ask something, in English or Portuguese…", pt: "Pergunte algo, em português ou inglês…" },
  search: { en: "Search", pt: "Buscar" },
  examples: { en: "Try one:", pt: "Experimente:" },
  why: { en: "Why this one", pt: "Por que esta" },

  modelIdle: {
    en: "The examples are precomputed. Your own words need the model: a one-time 135 MB download that then runs in your browser.",
    pt: "Os exemplos já vêm calculados. Para suas próprias palavras, o modelo baixa uma vez (135 MB) e roda no seu navegador.",
  },
  modelLoad: { en: "Load the model", pt: "Carregar o modelo" },
  modelLoading: { en: "Downloading the model", pt: "Baixando o modelo" },
  modelReady: {
    en: "Model ready. It runs in your browser: nothing you type leaves this page.",
    pt: "Modelo pronto. Ele roda no seu navegador: nada do que você digita sai desta página.",
  },
  modelError: { en: "The model failed to load:", pt: "O modelo não carregou:" },
  thinking: { en: "Turning your words into numbers…", pt: "Transformando suas palavras em números…" },

  step1: { en: "1 · Words become tokens", pt: "1 · Palavras viram tokens" },
  step1Caption: {
    en: "The model doesn't read words. It reads pieces from a fixed vocabulary of {vocab} pieces, each with an id. ▁ marks the start of a word.",
    pt: "O modelo não lê palavras. Ele lê pedaços de um vocabulário fixo de {vocab} pedaços, cada um com um número. ▁ marca o começo de uma palavra.",
  },
  step2: { en: "2 · Tokens become a vector", pt: "2 · Tokens viram um vetor" },
  step2Caption: {
    en: "384 numbers. None of them means anything alone; together they place the sentence in a space where similar meanings sit close.",
    pt: "384 números. Nenhum significa nada sozinho; juntos, eles colocam a frase num espaço onde significados parecidos ficam perto.",
  },
  step2Compare: {
    en: "Hover a result to compare its vector with yours.",
    pt: "Passe o mouse num resultado para comparar o vetor dele com o seu.",
  },
  yourVector: { en: "your question", pt: "sua pergunta" },
  similarity: { en: "similarity", pt: "similaridade" },

  step3: { en: "3 · The map of meaning", pt: "3 · O mapa de significados" },
  step3Caption: {
    en: "Each dot is one of {n} sentences. 384 dimensions don't fit on a screen, so t-SNE draws a 2D map that keeps who is near whom. The ranking below uses all 384.",
    pt: "Cada ponto é uma das {n} frases. 384 dimensões não cabem na tela, então o t-SNE desenha um mapa 2D que mantém quem está perto de quem. O ranking abaixo usa as 384.",
  },
  legendMeaning: { en: "closest by meaning", pt: "mais perto no significado" },
  legendKeyword: { en: "best keyword matches", pt: "melhores por palavra-chave" },
  legendQuery: { en: "your question", pt: "sua pergunta" },

  step4: { en: "4 · Compare and rank", pt: "4 · Comparar e ranquear" },
  keywordTitle: { en: "Keyword search (BM25)", pt: "Busca por palavra-chave (BM25)" },
  keywordCaption: {
    en: "Counts shared words, giving rare words more weight. Highlighted: the words it matched.",
    pt: "Conta palavras em comum, dando mais peso às raras. Em destaque: as palavras que bateram.",
  },
  keywordNone: { en: "No sentence shares a word with your question.", pt: "Nenhuma frase tem uma palavra da sua pergunta." },
  meaningTitle: { en: "Search by meaning (embeddings)", pt: "Busca por significado (embeddings)" },
  meaningCaption: {
    en: "Cosine similarity: how much two lists of 384 numbers point the same way (1 = same direction).",
    pt: "Similaridade de cosseno: o quanto duas listas de 384 números apontam para o mesmo lado (1 = mesma direção).",
  },
  stats: {
    en: "{n} comparisons, {mults} multiplications, {ms} ms in your browser.",
    pt: "{n} comparações, {mults} multiplicações, {ms} ms no seu navegador.",
  },

  step5: { en: "5 · What a chatbot would read (RAG)", pt: "5 · O que um chatbot leria (RAG)" },
  step5Caption: {
    en: "In RAG, the language model never searches anything. The search picks the 3 closest sentences and pastes them into the prompt; the model only reads them.",
    pt: "No RAG, o modelo de linguagem não busca nada. A busca escolhe as 3 frases mais próximas e cola no prompt; o modelo só lê.",
  },
  copy: { en: "Copy", pt: "Copiar" },
  copied: { en: "Copied", pt: "Copiado" },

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

  /** Shown after picking an example. Kept in line with `npm run report`. */
  presetWhy: {
    car: {
      en: "The sentence about a weak battery on frosty days shares no word with the question. Keyword search can only match 'car', 'cold' and 'morning' elsewhere; search by meaning finds the right one.",
      pt: "A frase da bateria fraca em dias gelados não tem nenhuma palavra da pergunta. A palavra-chave só acha 'carro', 'manhã' e 'fria' em outros textos; o significado acha a certa.",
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
      en: "A question in Portuguese over English sentences. No word in common, yet the vectors land in the same place: this model was trained on more than 50 languages.",
      pt: "Uma pergunta em inglês sobre frases em português. Nenhuma palavra em comum, e mesmo assim os vetores caem no mesmo lugar: o modelo foi treinado em mais de 50 idiomas.",
    },
  } as Record<string, Text>,
};

export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}
