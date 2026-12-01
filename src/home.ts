import { h } from "./shared/dom.ts";
import { t } from "./shared/i18n.ts";

export interface Chapter {
  readonly id: string;
  readonly ready: boolean;
  readonly name: { en: string; pt: string };
  readonly title: { en: string; pt: string };
}

export const CHAPTERS: Chapter[] = [
  {
    id: "search",
    ready: true,
    name: { en: "Search", pt: "Busca" },
    title: { en: "How AI finds things", pt: "Como a IA busca" },
  },
  {
    id: "learn",
    ready: true,
    name: { en: "Learn", pt: "Aprende" },
    title: { en: "How a network learns from its mistakes", pt: "Como uma rede aprende com os erros" },
  },
  {
    id: "see",
    ready: true,
    name: { en: "See", pt: "Enxerga" },
    title: { en: "How AI recognises what's in a picture", pt: "Como a IA reconhece o que há numa imagem" },
  },
  {
    id: "talk",
    ready: true,
    name: { en: "Talk", pt: "Fala" },
    title: { en: "How a chatbot picks the next word", pt: "Como um chatbot escolhe a próxima palavra" },
  },
  {
    id: "create",
    ready: true,
    name: { en: "Create", pt: "Cria" },
    title: { en: "How an image appears out of noise", pt: "Como uma imagem surge do ruído" },
  },
];

const T = {
  title: { en: "AI, under the hood", pt: "IA por baixo do capô" },
  lede: {
    en: "What really happens inside AI tools, one step at a time, with a real model running in your browser.",
    pt: "O que acontece de verdade dentro das ferramentas de IA, um passo de cada vez, com um modelo de verdade rodando no seu navegador.",
  },
  soon: { en: "Soon", pt: "Em breve" },
};

export function mountHome(root: HTMLElement): () => void {
  root.append(
    h("header", { class: "intro" }, h("h1", {}, t(T.title)), h("p", { class: "lede" }, t(T.lede))),
    h(
      "ol",
      { class: "chapters" },
      ...CHAPTERS.map((c, i) => {
        const body = [
          h("span", { class: "n" }, String(i + 1)),
          h("span", { class: "text" }, h("strong", {}, t(c.name)), h("span", {}, t(c.title))),
          h("span", { class: "end" }, c.ready ? "→" : t(T.soon)),
        ];
        return h("li", {}, c.ready ? h("a", { class: "chapter", href: `#/${c.id}` }, ...body) : h("div", { class: "chapter soon" }, ...body));
      }),
    ),
  );
  return () => {};
}
