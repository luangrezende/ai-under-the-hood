import { h } from "./shared/dom.ts";
import { t } from "./shared/i18n.ts";
import { finished } from "./shared/progress.ts";
import { fill } from "./shared/text.ts";

export interface Chapter {
  readonly id: string;
  readonly ready: boolean;
  readonly name: { en: string; pt: string };
  readonly title: { en: string; pt: string };
  /** What the reader does in it, so the list says more than a topic. */
  readonly does: { en: string; pt: string };
}

export const CHAPTERS: Chapter[] = [
  {
    id: "search",
    ready: true,
    name: { en: "Search", pt: "Busca" },
    title: { en: "How AI finds things", pt: "Como a IA busca" },
    does: { en: "You type a question", pt: "Você digita uma pergunta" },
  },
  {
    id: "learn",
    ready: true,
    name: { en: "Learn", pt: "Aprende" },
    title: { en: "How a network learns from its mistakes", pt: "Como uma rede aprende com os erros" },
    does: { en: "You pick a pattern of dots", pt: "Você escolhe um desenho de pontos" },
  },
  {
    id: "see",
    ready: true,
    name: { en: "See", pt: "Enxerga" },
    title: { en: "How AI recognises what's in a picture", pt: "Como a IA reconhece o que há numa imagem" },
    does: { en: "You draw a shape", pt: "Você desenha uma forma" },
  },
  {
    id: "talk",
    ready: true,
    name: { en: "Talk", pt: "Fala" },
    title: { en: "How a chatbot picks the next word", pt: "Como um chatbot escolhe a próxima palavra" },
    does: { en: "You start a sentence", pt: "Você começa uma frase" },
  },
  {
    id: "create",
    ready: true,
    name: { en: "Create", pt: "Cria" },
    title: { en: "How an image appears out of noise", pt: "Como uma imagem surge do ruído" },
    does: { en: "You pick what to draw", pt: "Você escolhe o que desenhar" },
  },
];

const T = {
  title: { en: "AI, under the hood", pt: "IA por baixo do capô" },
  lede: {
    en: "What really happens inside AI tools, one step at a time, with a real model running in your browser.",
    pt: "O que acontece de verdade dentro das ferramentas de IA, um passo de cada vez, com um modelo de verdade rodando no seu navegador.",
  },
  begin: { en: "Start with {name}", pt: "Começar por {name}" },
  resume: { en: "Continue with {name}", pt: "Continuar com {name}" },
  again: { en: "Start again", pt: "Começar de novo" },
  meta: { en: "{n} chapters · nothing to install", pt: "{n} capítulos · nada para instalar" },
  done: { en: "Done", pt: "Concluído" },
  soon: { en: "Soon", pt: "Em breve" },
};

export function mountHome(root: HTMLElement): () => void {
  const ready = CHAPTERS.filter((c) => c.ready);
  const done = finished();
  const next = ready.find((c) => !done.has(c.id));
  const cta = next
    ? fill(t(done.size ? T.resume : T.begin), { name: t(next.name) })
    : t(T.again);
  const thumbs = new Map<string, HTMLCanvasElement>();

  root.append(
    h(
      "header",
      { class: "intro" },
      h("h1", {}, t(T.title)),
      h("p", { class: "lede" }, t(T.lede)),
      h(
        "div",
        { class: "intro-actions" },
        h("a", { class: "btn primary", href: `#/${(next ?? ready[0]).id}` }, `${cta} →`),
        h("span", { class: "meta" }, fill(t(T.meta), { n: ready.length })),
      ),
    ),
    h(
      "ol",
      { class: "chapters" },
      ...CHAPTERS.map((c, i) => {
        const thumb = h("canvas", { class: "thumb", "aria-hidden": "true" });
        if (c.ready) thumbs.set(c.id, thumb);
        const finishedIt = done.has(c.id);
        const body = [
          thumb,
          h(
            "span",
            { class: "text" },
            h("strong", {}, h("span", { class: "n" }, String(i + 1)), t(c.name)),
            h("span", {}, t(c.title)),
            h("span", { class: "does" }, t(c.does)),
          ),
          h("span", { class: finishedIt ? "end done" : "end" }, c.ready ? (finishedIt ? `✓ ${t(T.done)}` : "→") : t(T.soon)),
        ];
        return h("li", {}, c.ready ? h("a", { class: "chapter", href: `#/${c.id}` }, ...body) : h("div", { class: "chapter soon" }, ...body));
      }),
    ),
  );

  // The pictures run each chapter's code, so they load after the list is on screen.
  let alive = true;
  import("./home-thumbs.ts").then((m) => alive && m.drawThumbs(thumbs)).catch(() => {});
  return () => {
    alive = false;
  };
}
