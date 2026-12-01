import corpus from "./data/corpus.json";
import presets from "./data/presets.json";
import embeddings from "./data/embeddings.json";
import { buildBm25, scoreBm25, type Bm25Index } from "./core/bm25.ts";
import { rank, rankBySimilarity, type Ranked } from "./core/rank.ts";
import { placeOnMap, tsne, type Point } from "./core/tsne.ts";
import { buildRagPrompt } from "./core/rag.ts";
import { cosine } from "./core/vector.ts";
import { MeaningMap, type MapDoc } from "./map.ts";
import { cellAt, drawVector } from "./vector-strip.ts";
import { model, type ModelState } from "./model.ts";
import { S, fill } from "./strings.ts";
import { getLang, t, type Lang } from "../../shared/i18n.ts";
import { h } from "../../shared/dom.ts";

const TOP = 5;
const RAG_TOP = 3;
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

const color = (topic: string) => `var(${TOPIC_COLORS[corpus.topics.indexOf(topic)]})`;
const resolved = (cssVar: string) => getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();

export function mountSearch(root: HTMLElement): () => void {
  const lang = getLang();
  const data = corpusFor(lang);
  const docs: MapDoc[] = corpus.docs.map((d, i) => ({
    text: data.texts[i],
    topic: d.topic,
    topicLabel: t(S.topics[d.topic]),
    color: resolved(TOPIC_COLORS[corpus.topics.indexOf(d.topic)]),
  }));

  let query: Query | null = null;
  let meaningRank: Ranked[] = [];
  let busy = 0;

  // ---------- skeleton ----------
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
  const why = h("p", { class: "why", "aria-live": "polite" });
  const status = h("div", { class: "model-status" });

  const tokensBox = h("div", { class: "tokens" });
  const vectorCanvas = h("canvas", { class: "vector", role: "img", "aria-label": t(S.step2) });
  const compareCanvas = h("canvas", { class: "vector compare", role: "img" });
  const vectorInfo = h("p", { class: "vector-info" });
  const compareLabel = h("p", { class: "vector-label" });

  const mapCanvas = h("canvas", { class: "map", role: "img", "aria-label": t(S.step3) });
  const mapWrap = h("div", { class: "map-wrap" }, mapCanvas);
  const legend = h(
    "div",
    { class: "map-legend" },
    ...corpus.topics.map((topic) =>
      h("span", { class: "legend-item" }, h("i", { class: "dot", style: `--dot: ${color(topic)}` }), t(S.topics[topic])),
    ),
  );
  const marks = h(
    "div",
    { class: "map-marks" },
    h("span", { class: "legend-item" }, h("i", { class: "mark-star" }), t(S.legendQuery)),
    h("span", { class: "legend-item" }, h("i", { class: "mark-line" }), t(S.legendMeaning)),
    h("span", { class: "legend-item" }, h("i", { class: "mark-ring" }), t(S.legendKeyword)),
  );

  const keywordList = h("ol", { class: "results" });
  const meaningList = h("ol", { class: "results" });
  const stats = h("p", { class: "stats" });
  const prompt = h("pre", { class: "prompt", tabindex: 0 });
  const copyBtn = h("button", { class: "btn small", type: "button" }, t(S.copy));

  root.append(
    h(
      "section",
      { class: "chapter-head" },
      h("p", { class: "eyebrow" }, t(S.eyebrow)),
      h("h1", {}, t(S.title)),
      h("p", { class: "lede" }, t(S.lede)),
    ),
    h("section", { class: "card query-card" }, form, h("div", { class: "examples" }, h("span", { class: "muted" }, t(S.examples)), chips), why, status),
    h(
      "div",
      { class: "search-grid" },
      h(
        "section",
        { class: "card map-card" },
        h("h2", {}, t(S.step3)),
        mapWrap,
        h("div", { class: "map-foot" }, legend, marks),
        h("p", { class: "caption" }, fill(t(S.step3Caption), { n: corpus.docs.length })),
      ),
      h(
        "div",
        { class: "side" },
        h("section", { class: "card" }, h("h2", {}, t(S.step1)), tokensBox, h("p", { class: "caption" }, fill(t(S.step1Caption), { vocab: embeddings.vocabSize.toLocaleString(lang === "pt" ? "pt-BR" : "en") }))),
        h(
          "section",
          { class: "card" },
          h("h2", {}, t(S.step2)),
          h("p", { class: "vector-label" }, t(S.yourVector)),
          vectorCanvas,
          compareLabel,
          compareCanvas,
          vectorInfo,
          h("p", { class: "caption" }, t(S.step2Caption)),
        ),
      ),
    ),
    h(
      "section",
      { class: "card" },
      h("h2", {}, t(S.step4)),
      h(
        "div",
        { class: "compare-grid" },
        h("div", {}, h("h3", {}, t(S.keywordTitle)), h("p", { class: "caption" }, t(S.keywordCaption)), keywordList),
        h("div", {}, h("h3", {}, t(S.meaningTitle)), h("p", { class: "caption" }, t(S.meaningCaption)), meaningList),
      ),
      stats,
    ),
    h(
      "section",
      { class: "card" },
      h("div", { class: "card-head" }, h("h2", {}, t(S.step5)), copyBtn),
      h("p", { class: "caption" }, t(S.step5Caption)),
      prompt,
    ),
  );

  const map = new MeaningMap(mapCanvas, (i) => showCompare(i));
  map.setData(docs, data.map);

  // ---------- presets ----------
  for (const p of presets) {
    const chip = h("button", { class: "chip", type: "button", "data-id": p.id, "aria-pressed": "false" }, p[lang]);
    chip.addEventListener("click", () => run(presetQuery(p.id, lang)));
    chips.append(chip);
  }

  // ---------- model status ----------
  const unsubscribe = model.subscribe((state) => renderStatus(state));
  function renderStatus(state: ModelState) {
    status.replaceChildren();
    status.dataset.state = state.kind;
    if (state.kind === "idle") {
      const load = h("button", { class: "btn small", type: "button" }, t(S.modelLoad));
      load.addEventListener("click", () => model.load());
      status.append(h("span", {}, t(S.modelIdle)), load);
    } else if (state.kind === "loading") {
      const pct = state.total > 0 ? Math.round((state.loaded / state.total) * 100) : 0;
      const mb = (state.loaded / 1e6).toFixed(0);
      status.append(
        h("span", {}, `${t(S.modelLoading)}… ${pct}% (${mb} MB)`),
        h("progress", { max: 100, value: pct, "aria-label": t(S.modelLoading) }),
      );
    } else if (state.kind === "ready") {
      status.append(h("span", {}, busy > 0 ? t(S.thinking) : t(S.modelReady)));
    } else {
      status.append(h("span", { class: "error" }, `${t(S.modelError)} ${state.message}`));
    }
  }

  // ---------- search ----------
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
      chip.classList.toggle("active", on);
      chip.setAttribute("aria-pressed", String(on));
    }
    why.replaceChildren();
    if (q.presetId) why.append(h("strong", {}, `${t(S.why)}: `), t(S.presetWhy[q.presetId]));

    // Tokens.
    tokensBox.replaceChildren(
      ...q.tokens.map((tok) => h("span", { class: "token" }, h("span", { class: "piece" }, tok.piece), h("span", { class: "id" }, String(tok.id)))),
    );

    // Rankings.
    const started = performance.now();
    meaningRank = rankBySimilarity(q.vector, data.vectors);
    const ms = performance.now() - started;
    const hits = scoreBm25(data.bm25, q.text);
    const keywordRank = rank(hits.map((x) => x.score)).filter((r) => r.score > 0);

    renderList(meaningList, meaningRank.slice(0, TOP), (r) => r.score.toFixed(3), 1, null);
    if (keywordRank.length === 0) keywordList.replaceChildren(h("li", { class: "empty" }, t(S.keywordNone)));
    else renderList(keywordList, keywordRank.slice(0, TOP), (r) => r.score.toFixed(2), keywordRank[0].score, (i) => hits[i].matched);

    const n = data.vectors.length;
    const dims = q.vector.length;
    stats.textContent = fill(t(S.stats), {
      n,
      mults: (n * dims).toLocaleString(lang === "pt" ? "pt-BR" : "en"),
      ms: ms.toFixed(2),
    });

    prompt.textContent = buildRagPrompt(q.text, meaningRank.slice(0, RAG_TOP).map((r) => data.texts[r.index]), lang);

    drawVector(vectorCanvas, q.vector);
    showCompare(-1);

    map.setQuery({
      path: placeOnMap(q.vector, data.vectors, data.map),
      meaning: meaningRank.slice(0, TOP).map((r) => r.index),
      keyword: keywordRank.slice(0, TOP).map((r) => r.index),
    });
  }

  function renderList(list: HTMLOListElement, items: Ranked[], label: (r: Ranked) => string, max: number, matched: ((i: number) => string[]) | null) {
    list.replaceChildren(
      ...items.map((r) => {
        const doc = corpus.docs[r.index];
        const li = h(
          "li",
          { class: "result", tabindex: 0 },
          h("i", { class: "dot", style: `--dot: ${color(doc.topic)}`, title: t(S.topics[doc.topic]) }),
          h("span", { class: "text" }, ...highlight(data.texts[r.index], matched ? matched(r.index) : [])),
          h("span", { class: "score" }, h("span", { class: "bar", style: `--w: ${Math.max(0, r.score / max) * 100}%` }), h("span", { class: "num" }, label(r))),
        );
        const enter = () => {
          map.setHighlight(r.index);
          showCompare(r.index);
        };
        const leave = () => {
          map.setHighlight(-1);
          showCompare(-1);
        };
        li.addEventListener("pointerenter", enter);
        li.addEventListener("pointerleave", leave);
        li.addEventListener("focus", enter);
        li.addEventListener("blur", leave);
        return li;
      }),
    );
  }

  // The compare slot always keeps its space (an empty grid when nothing is hovered), so the layout never jumps.
  function showCompare(index: number) {
    if (!query) return;
    if (index >= 0) {
      const sim = cosine(query.vector, data.vectors[index]);
      compareLabel.textContent = `“${data.texts[index]}”`;
      drawVector(compareCanvas, data.vectors[index]);
      vectorInfo.replaceChildren(h("span", { class: "muted" }, `${t(S.similarity)}: `), h("strong", {}, sim.toFixed(3)));
    } else {
      compareLabel.textContent = t(S.step2Compare);
      drawVector(compareCanvas, new Array(query.vector.length).fill(0));
      vectorInfo.replaceChildren(h("span", { class: "muted" }, `${t(S.similarity)}: `), h("strong", {}, "–"));
    }
  }

  vectorCanvas.addEventListener("pointermove", (e) => {
    if (!query) return;
    const i = cellAt(vectorCanvas, e.clientX, e.clientY, query.vector.length);
    vectorCanvas.title = i >= 0 ? `#${i}: ${query.vector[i].toFixed(4)}` : "";
  });

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(prompt.textContent ?? "");
      copyBtn.textContent = t(S.copied);
      setTimeout(() => (copyBtn.textContent = t(S.copy)), 1500);
    } catch {
      // Clipboard blocked: the prompt is still selectable.
    }
  });

  const redraw = () => query && (drawVector(vectorCanvas, query.vector), showCompare(-1));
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
