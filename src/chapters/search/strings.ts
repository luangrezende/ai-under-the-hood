import type { Lang } from "../../shared/i18n.ts";

type Text = Record<Lang, string>;

// Short on purpose: one idea per screen, at most two sentences.
export const S = {
  title: { en: "How does AI find the right answer?", pt: "Como a IA acha a resposta certa?" },
  lede: {
    en: "Pick a question. We'll follow it step by step, with a real AI model running in your browser.",
    pt: "Escolha uma pergunta. Vamos seguir ela passo a passo, com um modelo de IA de verdade rodando no seu navegador.",
  },
  placeholder: { en: "Or type your own, in English or Portuguese", pt: "Ou digite a sua, em português ou inglês" },
  search: { en: "Go", pt: "Ir" },

  modelIdle: {
    en: "Your own question downloads the AI model once (135 MB).",
    pt: "Uma pergunta sua baixa o modelo de IA uma vez (135 MB).",
  },
  modelLoading: { en: "Downloading the AI model", pt: "Baixando o modelo de IA" },
  modelReady: { en: "Model ready. Nothing you type leaves your browser.", pt: "Modelo pronto. Nada do que você digita sai do seu navegador." },
  modelError: { en: "The model failed to load:", pt: "O modelo não carregou:" },
  thinking: { en: "Reading your question…", pt: "Lendo sua pergunta…" },

  question: { en: "Question", pt: "Pergunta" },
  change: { en: "Change", pt: "Trocar" },
  back: { en: "Back", pt: "Voltar" },
  next: { en: "Next", pt: "Próximo" },
  of: { en: "of", pt: "de" },
  techName: { en: "Technical name", pt: "Nome técnico" },

  puzzle: { en: "The AI found the answer", pt: "A IA achou a resposta" },
  youAsked: { en: "You asked", pt: "Você perguntou" },
  aiPicked: { en: "Out of {n} sentences, it picked", pt: "Entre {n} frases, ela escolheu" },
  noCommon: { en: "Not one word in common. How did it know?", pt: "Nenhuma palavra em comum. Como ela soube?" },
  someCommon: {
    en: "In common, only {words}. Other sentences have that too. So how did it choose?",
    pt: "Em comum, só {words}. Outras frases também têm. Então como ela escolheu?",
  },

  step1: { en: "Looking for the same words fails", pt: "Procurar palavras iguais falha" },
  step1Text: {
    en: "Old-style search counts equal words. It doesn't know what they mean, so it finds this:",
    pt: "A busca antiga conta palavras iguais. Ela não sabe o que elas significam, e acha isto:",
  },
  step1Term: { en: "keyword search (BM25)", pt: "busca por palavra-chave (BM25)" },
  keywordNone: { en: "Nothing: no sentence has a word from the question.", pt: "Nada: nenhuma frase tem uma palavra da pergunta." },

  step2: { en: "The AI cuts the text into pieces", pt: "A IA corta o texto em pedaços" },
  step2Text: {
    en: "It knows {vocab} pieces, from more than 50 languages. Rare words get split.",
    pt: "Ela conhece {vocab} pedaços, de mais de 50 idiomas. Palavras raras são quebradas.",
  },
  step2Term: { en: "tokens", pt: "tokens" },

  step3: { en: "The pieces become 384 numbers", pt: "Os pedaços viram 384 números" },
  step3Text: {
    en: "The model learned from millions of sentences that mean the same thing. Same meaning, similar numbers.",
    pt: "O modelo aprendeu com milhões de frases que dizem a mesma coisa. Mesmo sentido, números parecidos.",
  },
  step3Legend: { en: "Each square is one number: orange is positive, blue is negative.", pt: "Cada quadrado é um número: laranja é positivo, azul é negativo." },
  step3Term: { en: "embedding", pt: "embedding" },

  step4: { en: "The numbers are an address on a map", pt: "Os números são um endereço num mapa" },
  step4Text: {
    en: "Sentences about the same subject live in the same neighbourhood. Your question, the star, lands there too.",
    pt: "Frases do mesmo assunto moram no mesmo bairro. Sua pergunta, a estrela, cai lá também.",
  },
  step4Note: { en: "Each dot is a sentence. Point at one to read it.", pt: "Cada ponto é uma frase. Aponte ou toque para ler." },
  step4Term: { en: "vector space, drawn in 2D with t-SNE", pt: "espaço vetorial, desenhado em 2D com t-SNE" },

  step5: { en: "Searching is finding the closest neighbours", pt: "Buscar é achar os vizinhos mais perto" },
  step5Text: {
    en: "It measures how close each sentence is, from 0 to 1. All {n} took {ms} ms.",
    pt: "Ela mede o quanto cada frase está perto, de 0 a 1. As {n} levaram {ms} ms.",
  },
  step5Term: { en: "cosine similarity", pt: "similaridade de cosseno" },
  closeness: { en: "closeness", pt: "proximidade" },

  step6: { en: "A chatbot only reads what the search found", pt: "O chatbot só lê o que a busca achou" },
  step6Text: {
    en: "The 3 closest sentences are pasted into its instructions. Then it writes the answer.",
    pt: "As 3 frases mais perto são coladas nas instruções dele. Aí ele escreve a resposta.",
  },
  flow: {
    en: ["Question", "Search", "3 sentences", "Chatbot", "Answer"],
    pt: ["Pergunta", "Busca", "3 frases", "Chatbot", "Resposta"],
  } as Record<Lang, string[]>,
  promptLabel: { en: "What the chatbot receives", pt: "O que o chatbot recebe" },
  step6Term: { en: "RAG", pt: "RAG" },

  recapTitle: { en: "That's how it works", pt: "É assim que funciona" },
  recap: {
    en: ["Text", "Pieces", "384 numbers", "Address on a map", "Closest neighbours"],
    pt: ["Texto", "Pedaços", "384 números", "Endereço no mapa", "Vizinhos mais perto"],
  } as Record<Lang, string[]>,
  recapText: {
    en: "The AI turns meaning into a position. Then it compares positions with math.",
    pt: "A IA transforma significado em posição. Depois compara posições com matemática.",
  },
  limitText: { en: "It's not magic. See it get confused by “without”:", pt: "Não é mágica. Veja ela se confundir com o “sem”:" },
  restart: { en: "Start over", pt: "Recomeçar" },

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

  /** One-line takeaway under the closest neighbours. Kept in line with `npm run report`. */
  presetWhy: {
    car: {
      en: "The battery sentence has none of your words, and it still came first.",
      pt: "A frase da bateria não tem nenhuma palavra sua, e mesmo assim veio em primeiro.",
    },
    save: {
      en: "Same words found a sentence about backing up files. Meaning found money.",
      pt: "Palavras iguais acharam só a frase da inflação. O significado achou finanças.",
    },
    "python-animal": {
      en: "“How big” told the AI you meant the snake, not the programming language.",
      pt: "“Tamanho” disse para a IA que era a cobra, não a linguagem de programação.",
    },
    "python-code": {
      en: "Now the words around “python” point to code, and the snake drops to second.",
      pt: "Agora as palavras em volta de “python” apontam para código, e a cobra cai para segundo.",
    },
    bank: {
      en: "Same words found the otters on a river bank. Meaning found real banks.",
      pt: "Palavras iguais acharam o gato no banco da praça. O significado achou bancos de verdade.",
    },
    bench: {
      en: "Here the context is a cat on a bench, and both searches agree.",
      pt: "O significado trouxe a onça antes do gato: a IA deu peso demais a “gato”.",
    },
    sugar: {
      en: "“Sugar-free” wins, but the cake with three cups of sugar is a close second.",
      pt: "O bolo com três xícaras de açúcar veio em primeiro. A IA quase ignora o “sem”.",
    },
    cross: {
      en: "A question in Portuguese, sentences in English. No word in common, right neighbourhood.",
      pt: "Pergunta em inglês, frases em português. Nenhuma palavra em comum, bairro certo.",
    },
  } as Record<string, Text>,
};

export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}
