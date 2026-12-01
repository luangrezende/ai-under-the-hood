// RAG (retrieval-augmented generation): the search results are pasted into the prompt,
// and the language model answers using only that text.

export type Lang = "en" | "pt";

const TEMPLATE: Record<Lang, { intro: string; context: string; question: string; rule: string }> = {
  en: {
    intro: "You are a helpful assistant.",
    context: "Context:",
    question: "Question:",
    rule: "Answer using only the context above. If it does not contain the answer, say you don't know.",
  },
  pt: {
    intro: "Você é um assistente prestativo.",
    context: "Contexto:",
    question: "Pergunta:",
    rule: "Responda usando só o contexto acima. Se ele não tiver a resposta, diga que não sabe.",
  },
};

export function buildRagPrompt(question: string, passages: readonly string[], lang: Lang): string {
  const t = TEMPLATE[lang];
  const context = passages.map((p, i) => `[${i + 1}] ${p}`).join("\n");
  return `${t.intro}\n\n${t.context}\n${context}\n\n${t.question} ${question.trim()}\n\n${t.rule}`;
}
