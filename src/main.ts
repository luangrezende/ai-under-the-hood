import "./shared/style.css";
import { h } from "./shared/dom.ts";
import { getLang, onLangChange, setLang, t, type Lang } from "./shared/i18n.ts";
import { CHAPTERS, mountHome } from "./home.ts";

type Mount = (root: HTMLElement) => () => void;

const REPO = "https://github.com/luangrezende/ai-under-the-hood";
// Chapters load on demand: the search chapter alone carries ~600 KB of precomputed vectors.
const pages: Record<string, () => Promise<Mount>> = {
  "": async () => mountHome,
  search: async () => (await import("./chapters/search/page.ts")).mountSearch,
  learn: async () => (await import("./chapters/learn/page.ts")).mountLearn,
  see: async () => (await import("./chapters/see/page.ts")).mountSee,
  talk: async () => (await import("./chapters/talk/page.ts")).mountTalk,
  create: async () => (await import("./chapters/create/page.ts")).mountCreate,
};

const app = document.getElementById("app")!;
const nav = h("nav", { class: "tabs", "aria-label": "Chapters" });
const langSwitch = h("div", { class: "seg", role: "group", "aria-label": "Language" });
const main = h("main", { class: "page", id: "main" });

app.append(
  h("a", { class: "skip", href: "#main" }, "Skip to content"),
  h(
    "header",
    { class: "topbar" },
    h("a", { class: "brand", href: "#/" }, "AI Under the Hood"),
    nav,
    h("span", { class: "spacer" }),
    langSwitch,
    h("a", { class: "gh", href: REPO, target: "_blank", rel: "noopener" }, "GitHub"),
  ),
  main,
);

let unmount: () => void = () => {};
let renderId = 0;

function route(): string {
  const id = location.hash.replace(/^#\/?/, "");
  return id in pages ? id : "";
}

async function render() {
  const id = route();
  const mine = ++renderId;
  unmount();
  unmount = () => {};
  main.replaceChildren();
  renderChrome(id);
  try {
    const mount = await pages[id]();
    if (mine !== renderId) return; // A newer navigation started while this chapter was loading.
    unmount = mount(main);
  } catch {
    main.replaceChildren(
      h("p", { class: "load-error" }, getLang() === "pt" ? "Não deu para carregar esta página. Recarregue para tentar de novo." : "This page failed to load. Reload to try again."),
    );
  }
}

function renderChrome(id: string) {
  nav.replaceChildren(
    ...CHAPTERS.map((c) =>
      c.ready
        ? h("a", { href: `#/${c.id}`, class: id === c.id ? "active" : undefined, "aria-current": id === c.id ? "page" : undefined }, t(c.name))
        : h("span", { class: "soon", title: getLang() === "pt" ? "Em breve" : "Coming next" }, t(c.name)),
    ),
  );
  langSwitch.replaceChildren(
    ...(["en", "pt"] as Lang[]).map((l) => {
      const b = h("button", { type: "button", "aria-pressed": String(getLang() === l) }, l.toUpperCase());
      b.addEventListener("click", () => setLang(l));
      return b;
    }),
  );
  document.title = id ? `${t(CHAPTERS.find((c) => c.id === id)!.name)} · AI Under the Hood` : "AI Under the Hood";
}

window.addEventListener("hashchange", () => {
  render();
  window.scrollTo(0, 0);
});
onLangChange(render);
render();
