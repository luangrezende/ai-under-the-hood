import corpus from "./data/corpus.json";
import presets from "./data/presets.json";
import embeddings from "./data/embeddings.json";
import { buildBm25, scoreBm25, type Bm25Index } from "./core/bm25.ts";
import { rank, rankBySimilarity, type Ranked } from "./core/rank.ts";
import { placeOnMap, tsne, type Point } from "./core/tsne.ts";
import { buildRagPrompt } from "./core/rag.ts";
import { MeaningMap, type MapDoc } from "./map.ts";
import { cellAt, drawVector } from "./vector-strip.ts";
import { model, type ModelState } from "./model.ts";
import { S, fill } from "./strings.ts";
import { getLang, t, type Lang } from "../../shared/i18n.ts";
import { h } from "../../shared/dom.ts";

const TOP = 3;
/** The examples offered as buttons; the others stay in presets.json for the report. */
const FEATURED = ["car", "bank", "python-animal", "cross"];
const TOPIC_COLORS = ["--series-1", "--series-2", "--series-3", "--series-4", "--series-5", "--series-6", "--series-7", "--series-8"];

interface Query {
  text: string;
  presetId: string | null;
  vector: number[];
  tokens: { piece: string; id: number }[];
}

interface Corpus {
  texts: string[];
  vectors: number[][];
  bm25: Bm25Index;
  map: Point[];
}

// Built once per language and kept for the visit: the t-SNE layout takes ~50-100 ms.
const corpusCache = new Map<Lang, Corpus>();
function corpusFor(lang: Lang): Corpus {
  let c = corpusCache.get(lang);
  if (!c) {
    const texts = corpus.docs.map((d) => d[lang]);
    const vectors = embeddings.docs[lang];
    c = { texts, vectors, bm25: buildBm25(texts), map: tsne(vectors) };
    corpusCache.set(lang, c);
  }
  return c;
}

// Survives language switches and page changes within the visit.
let lastQuery: { text: string; presetId: string | null } = { text: presets[0].en, presetId: presets[0].id };

function presetQuery(id: string, lang: Lang): Query {
  const i = presets.findIndex((p) => p.id === id);
  return {
    text: presets[i][lang],
    presetId: id,
    vector: embeddings.presets[lang][i],
    tokens: embeddings.presetTokens[lang][i],
  };
}

const resolved = (cssVar: string) => getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();

function step(n: number, title: string, ...body: Node[]): HTMLElement {
  return h("section", { class: "step" }, h("h2", {}, h("span", { class: "n" }, String(n)), title), ...body);
}

export function mountSearch(root: HTMLElement): () => void {
  const lang = getLang();
  const locale = lang === "pt" ? "pt-BR" : "en";
  const data = corpusFor(lang);
  const docs: MapDoc[] = corpus.docs.map((d, i) => ({
    text: data.texts[i],
    topic: d.topic,
    topicLabel: t(S.topics[d.topic]),
    color: resolved(TOPIC_COLORS[corpus.topics.indexOf(d.topic)]),
  }));

  let query: Query | null = null;
  let busy = 0;

  const input = h("input", {
    type: "search",
    class: "query-input",
    placeholder: t(S.placeholder),
    "aria-label": t(S.placeholder),
    autocomplete: "off",
    spellcheck: "false",
  });
  const form = h("form", { class: "query-form", role: "search" }, input, h("button", { class: "btn primary", type: "submit" }, t(S.search)));
  const chips = h("div", { class: "chips" });
  const status = h("p", { class: "model-status", "aria-live": "polite" });

  const tokensBox = h("div", { class: "tokens" });
  const vectorCanvas = h("canvas", { class: "vector", role: "img", "aria-label": t(S.step2) });
  const mapCanvas = h("canvas", { class: "map", role: "img", "aria-label": t(S.step3) });
  const keywordList = h("ol", { class: "results" });
  const meaningList = h("ol", { class: "results" });
  const why = h("p", { class: "why", "aria-live": "polite" });
  const prompt = h("pre", { class: "prompt", tabindex: 0 });

  root.append(
    h("header", { class: "intro" }, h("h1", {}, t(S.title)), h("p", { class: "lede" }, t(S.lede))),
    h("div", { class: "ask" }, form, chips, status),
    step(1, t(S.step1), tokensBox, h("p", { class: "caption" }, fill(t(S.step1Caption), { vocab: embeddings.vocabSize.toLocaleString(locale) }))),
    step(2, t(S.step2), vectorCanvas, h("p", { class: "caption" }, t(S.step2Caption))),
    step(3, t(S.step3), h("div", { class: "map-wrap" }, mapCanvas), h("p", { class: "caption" }, fill(t(S.step3Caption), { n: corpus.docs.length }))),
    step(
      4,
      t(S.step4),
      h(
        "div",
        { class: "compare" },
        h("div", {}, h("h3", {}, t(S.keywordTitle)), h("p", { class: "sub" }, t(S.keywordSub)), keywordList),
        h("div", {}, h("h3", {}, t(S.meaningTitle)), h("p", { class: "sub" }, t(S.meaningSub)), meaningList),
      ),
      why,
    ),
    step(5, t(S.step5), h("p", { class: "caption first" }, t(S.step5Caption)), prompt),
  );

  const map = new MeaningMap(mapCanvas);
  map.setData(docs, data.map);

  for (const id of FEATURED) {
    const p = presets.find((x) => x.id === id)!;
    const chip = h("button", { class: "chip", type: "button", "data-id": p.id, "aria-pressed": "false" }, p[lang]);
    chip.addEventListener("click", () => run(presetQuery(p.id, lang)));
    chips.append(chip);
  }

  const unsubscribe = model.subscribe((state) => renderStatus(state));
  function renderStatus(state: ModelState) {
    status.replaceChildren();
    status.classList.toggle("error", state.kind === "error");
    if (state.kind === "idle") status.append(t(S.modelIdle));
    else if (state.kind === "loading") {
      const pct = state.total > 0 ? Math.round((state.loaded / state.total) * 100) : 0;
      status.append(`${t(S.modelLoading)}… ${pct}%`, h("progress", { max: 100, value: pct, "aria-label": t(S.modelLoading) }));
    } else if (state.kind === "ready") status.append(busy > 0 ? t(S.thinking) : t(S.modelReady));
    else status.append(`${t(S.modelError)} ${state.message}`);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const preset = presets.find((p) => p[lang] === text);
    if (preset) {
      run(presetQuery(preset.id, lang));
      return;
    }
    busy++;
    renderStatus(model.current);
    try {
      const out = await model.embed(text);
      run({ text, presetId: null, vector: out.vector, tokens: out.tokens });
    } catch {
      // The status line already shows the error.
    } finally {
      busy--;
      renderStatus(model.current);
    }
  });

  function run(q: Query) {
    query = q;
    lastQuery = { text: q.text, presetId: q.presetId };
    input.value = q.text;
    for (const chip of chips.children) {
      const on = (chip as HTMLElement).dataset.id === q.presetId;
      chip.setAttribute("aria-pressed", String(on));
    }

    renderTokens(q.tokens);

    const meaningRank = rankBySimilarity(q.vector, data.vectors);
    const hits = scoreBm25(data.bm25, q.text);
    const keywordRank = rank(hits.map((x) => x.score)).filter((r) => r.score > 0);

    renderList(meaningList, meaningRank.slice(0, TOP), () => []);
    if (keywordRank.length === 0) keywordList.replaceChildren(h("li", { class: "empty" }, t(S.keywordNone)));
    else renderList(keywordList, keywordRank.slice(0, TOP), (i) => hits[i].matched);

    why.textContent = q.presetId ? t(S.presetWhy[q.presetId]) : "";
    why.hidden = !q.presetId;

    prompt.textContent = buildRagPrompt(q.text, meaningRank.slice(0, TOP).map((r) => data.texts[r.index]), lang);
    drawVector(vectorCanvas, q.vector);
    map.setQuery({ path: placeOnMap(q.vector, data.vectors, data.map), meaning: meaningRank.slice(0, TOP).map((r) => r.index) });
  }

  /** Pieces that continue a word (no leading ▁) are drawn attached to the piece before them. */
  function renderTokens(tokens: Query["tokens"]) {
    const words: HTMLElement[] = [];
    for (const tok of tokens) {
      const starts = tok.piece.startsWith("▁") || words.length === 0;
      if (starts) words.push(h("span", { class: "word" }));
      words[words.length - 1].append(h("span", { class: "token", title: `id ${tok.id}` }, tok.piece.replace(/^▁/, "")));
    }
    tokensBox.replaceChildren(...words);
  }

  function renderList(list: HTMLOListElement, items: Ranked[], matched: (i: number) => string[]) {
    list.replaceChildren(
      ...items.map((r) => {
        const li = h("li", { class: "result", tabindex: 0 }, h("span", {}, ...highlight(data.texts[r.index], matched(r.index))));
        const on = () => map.setHighlight(r.index);
        const off = () => map.setHighlight(-1);
        li.addEventListener("pointerenter", on);
        li.addEventListener("pointerleave", off);
        li.addEventListener("focus", on);
        li.addEventListener("blur", off);
        return li;
      }),
    );
  }

  vectorCanvas.addEventListener("pointermove", (e) => {
    if (!query) return;
    const i = cellAt(vectorCanvas, e.clientX, e.clientY, query.vector.length);
    vectorCanvas.title = i >= 0 ? `#${i + 1}: ${query.vector[i].toFixed(4)}` : "";
  });

  const redraw = () => query && drawVector(vectorCanvas, query.vector);
  window.addEventListener("resize", redraw);

  // Start with the last query, in the current language when it was an example.
  if (lastQuery.presetId) run(presetQuery(lastQuery.presetId, lang));
  else {
    input.value = lastQuery.text;
    form.requestSubmit();
  }

  return () => {
    unsubscribe();
    map.destroy();
    window.removeEventListener("resize", redraw);
  };
}

/** Wraps the matched words of a sentence in <mark>, comparing without accents or case. */
function highlight(text: string, words: string[]): (Node | string)[] {
  if (words.length === 0) return [text];
  const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const out: (Node | string)[] = [];
  for (const part of text.split(/(\s+)/)) {
    const word = plain(part).replace(/[^a-z0-9']/g, "");
    out.push(words.includes(word) ? h("mark", {}, part) : part);
  }
  return out;
}
