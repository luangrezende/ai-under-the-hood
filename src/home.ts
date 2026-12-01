import { h } from "./shared/dom.ts";
import { t } from "./shared/i18n.ts";

export interface Chapter {
  readonly id: string;
  readonly ready: boolean;
  readonly name: { en: string; pt: string };
  readonly title: { en: string; pt: string };
  readonly blurb: { en: string; pt: string };
}

export const CHAPTERS: Chapter[] = [
  {
    id: "search",
    ready: true,
    name: { en: "Search", pt: "Busca" },
    title: { en: "How AI finds things", pt: "Como a IA busca" },
    blurb: {
      en: "Sentences become 384 numbers, land on a map of meaning, and a question finds its neighbours, even with no word in common.",
      pt: "Frases viram 384 números, caem num mapa de significados, e uma pergunta acha as vizinhas, mesmo sem nenhuma palavra em comum.",
    },
  },
  {
    id: "learn",
    ready: false,
    name: { en: "Learn", pt: "Aprende" },
    title: { en: "How a network learns from its mistakes", pt: "Como uma rede aprende com os erros" },
    blurb: {
      en: "Watch the weights move as a small network gets less wrong, one step of gradient descent at a time.",
      pt: "Veja os pesos mudarem enquanto uma rede pequena erra menos, um passo de descida do gradiente por vez.",
    },
  },
  {
    id: "talk",
    ready: false,
    name: { en: "Talk", pt: "Fala" },
    title: { en: "How a chatbot picks the next word", pt: "Como um chatbot escolhe a próxima palavra" },
    blurb: {
      en: "Every reply is a chain of guesses. See the probabilities behind each word and what temperature does to them.",
      pt: "Toda resposta é uma corrente de palpites. Veja as probabilidades por trás de cada palavra e o que a temperatura faz com elas.",
    },
  },
  {
    id: "create",
    ready: false,
    name: { en: "Create", pt: "Cria" },
    title: { en: "How an image appears out of noise", pt: "Como uma imagem surge do ruído" },
    blurb: {
      en: "Image generators start from static and remove a little noise at a time until a picture is left.",
      pt: "Geradores de imagem começam do chiado e tiram um pouco de ruído por vez até sobrar uma imagem.",
    },
  },
];

const T = {
  eyebrow: { en: "Open source · runs in your browser", pt: "Código aberto · roda no seu navegador" },
  title: { en: "AI, under the hood", pt: "IA por baixo do capô" },
  lede: {
    en: "AI tools look like magic. Each chapter here opens one part and shows what happens inside, step by step, with real models and code you can read.",
    pt: "Ferramentas de IA parecem mágica. Cada capítulo aqui abre uma parte e mostra o que acontece por dentro, passo a passo, com modelos de verdade e código que dá para ler.",
  },
  open: { en: "Open chapter", pt: "Abrir capítulo" },
  soon: { en: "Coming next", pt: "Em breve" },
  chapter: { en: "Chapter", pt: "Capítulo" },
};

export function mountHome(root: HTMLElement): () => void {
  root.append(
    h("section", { class: "hero" }, h("p", { class: "eyebrow" }, t(T.eyebrow)), h("h1", {}, t(T.title)), h("p", { class: "lede" }, t(T.lede))),
    h(
      "div",
      { class: "chapters" },
      ...CHAPTERS.map((c, i) => {
        const body = [
          h("p", { class: "eyebrow" }, `${t(T.chapter)} ${i + 1} · ${t(c.name)}`),
          h("h2", {}, t(c.title)),
          h("p", {}, t(c.blurb)),
          h("span", { class: c.ready ? "go" : "soon" }, c.ready ? `${t(T.open)} →` : t(T.soon)),
        ];
        return c.ready
          ? h("a", { class: "card chapter", href: `#/${c.id}` }, ...body)
          : h("div", { class: "card chapter disabled", "aria-disabled": "true" }, ...body);
      }),
    ),
  );
  return () => {};
}
