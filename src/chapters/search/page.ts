import corpus from "./data/corpus.json";
import presets from "./data/presets.json";
import embeddings from "./data/embeddings.json";
import { buildBm25, scoreBm25, tokenize, type Bm25Index } from "./core/bm25.ts";
import { rank, rankBySimilarity, type Ranked } from "./core/rank.ts";
import { placeOnMap, tsne, type Point } from "./core/tsne.ts";
import { buildRagPrompt } from "./core/rag.ts";
import { MeaningMap, type MapDoc, type MapQuery } from "./map.ts";
import { cellAt, drawVector } from "./vector-strip.ts";
import { model, type ModelState } from "./model.ts";
import { S, fill } from "./strings.ts";
import { getLang, t, type Lang } from "../../shared/i18n.ts";
import { h, prefersReducedMotion } from "../../shared/dom.ts";

const TOP = 3;
/** The examples offered on the first screen; the others stay in presets.json for the report. */
const FEATURED = ["car", "bank", "python-animal", "cross"];
/** The example that shows where search by meaning goes wrong. */
const LIMIT_EXAMPLE = "sugar";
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

// Survive language switches and page changes within the visit.
let lastQuery: { text: string; presetId: string | null } | null = null;
let lastScreen = 0;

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

/** One idea per screen: a title, a short text, one visual and the technical name in small print. */
function screen(title: string, term: string | null, ...body: Node[]): HTMLElement {
  return h(
    "section",
    { class: "screen", hidden: true },
    h("h2", { tabindex: -1 }, title),
    ...body,
    term ? h("p", { class: "term" }, `${t(S.techName)}: ${term}`) : null,
  );
}

// ---------- animation ----------
// Each screen plays its animation once when it appears (class "play" on the screen). Elements start from their
// final look, and CSS keyframes animate *from* the hidden state, so with reduced motion everything is simply shown.

/** Marks an element to rise into view `ms` after its screen appears. */
function at<T extends HTMLElement>(el: T, ms: number, kind = "a-rise"): T {
  el.classList.add(kind);
  el.style.setProperty("--d", String(Math.round(ms)));
  return el;
}

/** A row of boxes joined by arrows, appearing one after the other; `on` marks the box this chapter is about. */
function flowList(labels: string[], on: number, vertical = false, start = 0, gap = 220): HTMLOListElement {
  const items = labels.flatMap((label, i) => [
    i > 0 ? h("li", { class: "arrow", "aria-hidden": "true" }, "→") : null,
    h("li", { class: i === on ? "on" : undefined }, label),
  ]);
  return h(
    "ol",
    { class: vertical ? "flow vertical" : "flow" },
    ...items.filter((x) => x !== null).map((li, i) => at(li, start + i * gap)),
  );
}

/** Rough reading time, so a sentence has been read before the next thing moves. */
const PUZZLE_ANSWER_AT = 900;
const PUZZLE_CHECK_AT = 1900;
const PUZZLE_CHECK_GAP = 450;
const ROW_GAP = 450;
const PROMPT_AT = 300 + 9 * 220 + 200;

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
  let current = 0;

  // ---------- screen 0: pick a question ----------
  const input = h("input", {
    type: "search",
    class: "query-input",
    placeholder: t(S.placeholder),
    "aria-label": t(S.placeholder),
    autocomplete: "off",
    spellcheck: "false",
  });
  const form = h("form", { class: "query-form", role: "search" }, input, h("button", { class: "btn", type: "submit" }, t(S.search)));
  const choices = h("div", { class: "choices" });
  const status = h("p", { class: "model-status", "aria-live": "polite" });
  const start = h(
    "section",
    { class: "screen start", hidden: true },
    h("h1", { tabindex: -1 }, t(S.title)),
    h("p", { class: "lede" }, t(S.lede)),
    choices,
    form,
    status,
  );

  // ---------- the walk-through ----------
  const askedQuote = h("p", { class: "quote" });
  const pickedQuote = h("p", { class: "quote answer" });
  const verdict = h("p", { class: "verdict" });
  const keywordList = h("ol", { class: "results" });
  const tokensBox = h("div", { class: "tokens" });
  const vectorCanvas = h("canvas", { class: "vector", role: "img", "aria-label": t(S.step3) });
  const mapCanvas = h("canvas", { class: "map", role: "img", "aria-label": t(S.step4) });
  const step5Text = h("p", { class: "text" });
  const meaningList = h("ol", { class: "results" });
  const why = h("p", { class: "why" });
  const prompt = h("pre", { class: "prompt", tabindex: 0 });
  const limitBtn = h("button", { class: "choice", type: "button" }, presets.find((p) => p.id === LIMIT_EXAMPLE)![lang]);
  const restartBtn = h("button", { class: "btn", type: "button" }, t(S.restart));

  const screens: HTMLElement[] = [
    start,
    screen(
      t(S.puzzle),
      null,
      h("p", { class: "label" }, t(S.youAsked)),
      askedQuote,
      at(h("p", { class: "label" }, fill(t(S.aiPicked), { n: corpus.docs.length })), PUZZLE_ANSWER_AT),
      at(pickedQuote, PUZZLE_ANSWER_AT),
      verdict,
    ),
    screen(t(S.step1), t(S.step1Term), h("p", { class: "text" }, t(S.step1Text)), keywordList),
    screen(t(S.step2), t(S.step2Term), h("p", { class: "text" }, fill(t(S.step2Text), { vocab: embeddings.vocabSize.toLocaleString(locale) })), tokensBox),
    screen(t(S.step3), t(S.step3Term), h("p", { class: "text" }, t(S.step3Text)), vectorCanvas, at(h("p", { class: "note" }, t(S.step3Legend)), 1600, "a-fade")),
    screen(t(S.step4), t(S.step4Term), h("p", { class: "text" }, t(S.step4Text)), h("div", { class: "map-wrap" }, mapCanvas), h("p", { class: "note" }, t(S.step4Note))),
    screen(t(S.step5), t(S.step5Term), step5Text, meaningList, why),
    screen(
      t(S.step6),
      t(S.step6Term),
      h("p", { class: "text" }, t(S.step6Text)),
      flowList(t(S.flow), 1, false, 300),
      at(h("p", { class: "label" }, t(S.promptLabel)), PROMPT_AT),
      at(prompt, PROMPT_AT),
    ),
    screen(
      t(S.recapTitle),
      null,
      flowList(t(S.recap), -1, true, 200, 260),
      at(h("p", { class: "text" }, t(S.recapText)), 2700),
      at(h("p", { class: "text" }, t(S.limitText)), 3400),
      at(h("div", { class: "actions" }, limitBtn, restartBtn), 3400),
    ),
  ];
  const MAP_SCREEN = 5;
  const VECTOR_SCREEN = 4;
  const steps = screens.length - 1;

  // ---------- chrome: the current question on top, navigation at the bottom ----------
  const questionText = h("span", { class: "q" });
  const changeBtn = h("button", { class: "link", type: "button" }, t(S.change));
  const questionBar = h("div", { class: "question-bar" }, h("span", { class: "label" }, `${t(S.question)}:`), questionText, changeBtn);
  const progress = h("div", { class: "progress", "aria-hidden": "true" }, ...screens.slice(1).map(() => h("span")));
  const counter = h("span", { class: "counter", "aria-live": "polite" });
  const backBtn = h("button", { class: "btn", type: "button" }, `← ${t(S.back)}`);
  const nextBtn = h("button", { class: "btn primary", type: "button" }, `${t(S.next)} →`);
  const nav = h("nav", { class: "stepper-nav" }, backBtn, counter, nextBtn);
  const top = h("div", { class: "walk-top" }, questionBar, progress);

  root.append(h("div", { class: "walk" }, top, ...screens, nav));

  const map = new MeaningMap(mapCanvas);
  map.setData(docs, data.map);
  let mapQuery: MapQuery | null = null;

  /** The 384 numbers appear one by one, left to right, like the model writing them out. */
  let vectorFrame = 0;
  function fillVector(vector: number[]) {
    if (prefersReducedMotion()) {
      drawVector(vectorCanvas, vector);
      return;
    }
    const begin = performance.now() + 300;
    const duration = 1300;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - begin) / duration));
      drawVector(vectorCanvas, vector, undefined, Math.round(p * vector.length));
      if (p < 1) vectorFrame = requestAnimationFrame(tick);
    };
    vectorFrame = requestAnimationFrame(tick);
  }

  function show(n: number, focus = true) {
    if (!query && n > 0) return;
    current = Math.max(0, Math.min(steps, n));
    lastScreen = current;
    screens.forEach((s, i) => (s.hidden = i !== current));
    const walking = current > 0;
    top.hidden = !walking;
    nav.hidden = !walking;
    [...progress.children].forEach((bar, i) => bar.classList.toggle("done", i < current));
    counter.textContent = `${current} ${t(S.of)} ${steps}`;
    nextBtn.classList.toggle("gone", current === steps);
    nextBtn.disabled = current === steps;
    // Restart this screen's animation: drop the class, force a layout, add it back.
    for (const s of screens) s.classList.remove("play");
    void screens[current].offsetWidth;
    screens[current].classList.add("play");
    // Canvases have no size while hidden, so draw them when their screen appears.
    cancelAnimationFrame(vectorFrame);
    if (current === VECTOR_SCREEN && query) fillVector(query.vector);
    if (current === MAP_SCREEN && mapQuery) map.setQuery(mapQuery, true);
    if (focus) {
      window.scrollTo(0, 0);
      screens[current].querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
    }
  }

  // ---------- screen 0 ----------
  for (const id of FEATURED) {
    const p = presets.find((x) => x.id === id)!;
    const btn = h("button", { class: "choice", type: "button" }, p[lang]);
    btn.addEventListener("click", () => {
      run(presetQuery(p.id, lang));
      show(1);
    });
    choices.append(btn);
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
      show(1);
      return;
    }
    busy++;
    renderStatus(model.current);
    try {
      const out = await model.embed(text);
      run({ text, presetId: null, vector: out.vector, tokens: out.tokens });
      if (current === 0) show(1);
    } catch {
      // The status line already shows the error.
    } finally {
      busy--;
      renderStatus(model.current);
    }
  });

  // ---------- fill every screen for a question ----------
  function run(q: Query) {
    query = q;
    lastQuery = { text: q.text, presetId: q.presetId };
    questionText.textContent = `“${q.text}”`;

    const started = performance.now();
    const meaningRank = rankBySimilarity(q.vector, data.vectors);
    const ms = performance.now() - started;
    const hits = scoreBm25(data.bm25, q.text);
    const keywordRank = rank(hits.map((x) => x.score)).filter((r) => r.score > 0);
    const best = meaningRank[0].index;

    const asked = new Set(tokenize(q.text));
    const common = [...new Set(tokenize(data.texts[best]).filter((w) => asked.has(w)))];
    // The puzzle: each word of the question is looked for in the answer, one at a time.
    let checked = 0;
    askedQuote.replaceChildren(
      "“",
      ...q.text.split(/(\s+)/).map((part) => {
        const words = tokenize(part);
        if (words.length === 0) return part.trim() ? h("span", { class: "qword stop" }, part) : part;
        const found = words.some((w) => common.includes(w));
        return at(h("span", { class: `qword ${found ? "hit" : "miss"}` }, part), PUZZLE_CHECK_AT + checked++ * PUZZLE_CHECK_GAP, "a-check");
      }),
      "”",
    );
    pickedQuote.replaceChildren("“", ...highlight(data.texts[best], common), "”");
    verdict.textContent = common.length === 0 ? t(S.noCommon) : fill(t(S.someCommon), { words: common.map((w) => `“${w}”`).join(", ") });
    at(verdict, PUZZLE_CHECK_AT + checked * PUZZLE_CHECK_GAP + 300);

    if (keywordRank.length === 0) keywordList.replaceChildren(at(h("li", { class: "empty" }, t(S.keywordNone)), 300));
    else renderList(keywordList, keywordRank.slice(0, TOP), (i) => hits[i].matched, false);

    renderTokens(q.tokens);
    mapQuery = { path: placeOnMap(q.vector, data.vectors, data.map), meaning: meaningRank.slice(0, TOP).map((r) => r.index) };

    step5Text.textContent = fill(t(S.step5Text), { n: data.vectors.length, ms: Math.max(ms, 0.01).toLocaleString(locale, { maximumFractionDigits: 2 }) });
    renderList(meaningList, meaningRank.slice(0, TOP), () => [], true);
    why.textContent = q.presetId ? t(S.presetWhy[q.presetId]) : "";
    why.hidden = !q.presetId;
    at(why, 300 + TOP * ROW_GAP + 700);

    // The prompt appears with its context lines dropping in one by one: the search results being pasted.
    let pasted = 0;
    prompt.replaceChildren(
      ...buildRagPrompt(q.text, meaningRank.slice(0, TOP).map((r) => data.texts[r.index]), lang)
        .split("\n")
        .map((line) => (/^\[\d+\]/.test(line) ? at(h("span", { class: "line ctx" }, line), PROMPT_AT + 600 + pasted++ * 450) : h("span", { class: "line" }, line))),
    );
  }

  /** Pieces that continue a word (no leading ▁) are drawn attached to the piece before them. */
  function renderTokens(tokens: Query["tokens"]) {
    const words: HTMLElement[] = [];
    tokens.forEach((tok, i) => {
      if (tok.piece.startsWith("▁") || words.length === 0) words.push(h("span", { class: "word" }));
      words[words.length - 1].append(at(h("span", { class: "token", title: `id ${tok.id}` }, tok.piece.replace(/^▁/, "")), 300 + i * 180, "a-pop"));
    });
    tokensBox.replaceChildren(...words);
  }

  function renderList(list: HTMLOListElement, items: Ranked[], matched: (i: number) => string[], scored: boolean) {
    list.replaceChildren(
      ...items.map((r, i) =>
        at(h(
          "li",
          { class: scored ? "result scored" : "result" },
          h("span", {}, ...highlight(data.texts[r.index], matched(r.index))),
          scored &&
            h(
              "span",
              { class: "score", title: t(S.closeness) },
              h("span", { class: "bar", style: `--w: ${Math.max(0, r.score) * 100}%` }),
              h("span", { class: "num" }, r.score.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })),
            ),
        ), 300 + i * ROW_GAP),
      ),
    );
  }

  // ---------- navigation ----------
  backBtn.addEventListener("click", () => show(current - 1));
  nextBtn.addEventListener("click", () => show(current + 1));
  changeBtn.addEventListener("click", () => show(0));
  restartBtn.addEventListener("click", () => show(0));
  limitBtn.addEventListener("click", () => {
    run(presetQuery(LIMIT_EXAMPLE, lang));
    show(1);
  });
  const onKey = (e: KeyboardEvent) => {
    if (current === 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === "ArrowRight") show(current + 1);
    else if (e.key === "ArrowLeft") show(current - 1);
  };
  window.addEventListener("keydown", onKey);

  vectorCanvas.addEventListener("pointermove", (e) => {
    if (!query) return;
    const i = cellAt(vectorCanvas, e.clientX, e.clientY, query.vector.length);
    vectorCanvas.title = i >= 0 ? `#${i + 1}: ${query.vector[i].toFixed(4)}` : "";
  });
  const redraw = () => current === VECTOR_SCREEN && query && drawVector(vectorCanvas, query.vector);
  window.addEventListener("resize", redraw);

  // Come back to where the reader was, in the current language when the question was an example.
  if (lastQuery?.presetId) {
    run(presetQuery(lastQuery.presetId, lang));
    show(lastScreen, false);
  } else if (lastQuery) {
    input.value = lastQuery.text;
    show(0, false);
    form.requestSubmit();
  } else show(0, false);

  return () => {
    cancelAnimationFrame(vectorFrame);
    unsubscribe();
    map.destroy();
    window.removeEventListener("resize", redraw);
    window.removeEventListener("keydown", onKey);
  };
}

/** Wraps the given words of a sentence in <mark>, comparing without accents or case. */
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
