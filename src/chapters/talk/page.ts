import { h, prefersReducedMotion } from "../../shared/dom.ts";
import { fill } from "../../shared/text.ts";
import { getLang, t, type Lang } from "../../shared/i18n.ts";
import { rng } from "../../shared/random.ts";
import { at, choice, flowList, mountStepper, screen, startScreen } from "../../shared/stepper.ts";
import { chances, examples, generate, join, train, withTemperature, words, type Model, type Option, type Step } from "./core/ngram.ts";
import { CORPUS, LIMIT_START, STARTS } from "./corpus.ts";
import { S } from "./strings.ts";

const TOP = 5;
const TEMPERATURES = [0.3, 1, 2.5];
/** Luck is seeded, so the explanation on screen matches what the reader sees. */
const SEED = 1;
const STEP_MS = 1200;
const SWEEP_MS = 800;
const NEXT = 1;
const LOOP = 4;

const models = new Map<Lang, Model>();
function modelFor(lang: Lang): Model {
  let m = models.get(lang);
  if (!m) models.set(lang, (m = train(CORPUS[lang])));
  return m;
}

// Survive language switches and page changes within the visit.
let lastStart: string | null = null;
let lastScreen = 0;

export function mountTalk(root: HTMLElement): () => void {
  const lang = getLang();
  const model = modelFor(lang);
  const pct = (p: number) => `${Math.round(p * 100)}%`;
  const label = (w: string) => (w === "." ? t(S.end) : (model.cased.get(w) ?? w));
  let start: string[] | null = null;
  let seed = SEED;
  let timers: number[] = [];
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  // ---------- screens ----------
  const choices = h("div", { class: "choices" });
  const nextQuote = h("p", { class: "quote" });
  const nextList = h("ol", { class: "results" });
  const countText = h("p", { class: "text" });
  const countList = h("ol", { class: "results" });
  const pickQuote = h("p", { class: "quote" });
  const pickStrip = h("div");
  const pickedLine = h("p", { class: "verdict" });
  const loopQuote = h("p", { class: "quote", "aria-live": "polite" });
  const loopStrip = h("div");
  const againBtn = h("button", { class: "link", type: "button" }, t(S.again));
  const limitWhy = h("p", { class: "why" });
  const tempRows = h("div", { class: "temps" });
  const restartBtn = h("button", { class: "btn", type: "button" }, t(S.restart));

  const screens = [
    startScreen(t(S.title), fill(t(S.lede), { n: CORPUS[lang].length }), choices),
    screen(t(S.nextTitle), t(S.nextTerm), h("p", { class: "text" }, t(S.nextText)), nextQuote, nextList),
    screen(t(S.countTitle), t(S.countTerm), countText, countList, at(h("p", { class: "note" }, t(S.countNote)), 2600, "a-fade")),
    screen(t(S.pickTitle), t(S.pickTerm), h("p", { class: "text" }, t(S.pickText)), pickQuote, pickStrip, pickedLine),
    screen(t(S.loopTitle), t(S.loopTerm), h("p", { class: "text" }, t(S.loopText)), loopQuote, loopStrip, h("p", { class: "note" }, againBtn), limitWhy),
    screen(t(S.tempTitle), t(S.tempTerm), h("p", { class: "text" }, t(S.tempText)), tempRows),
    screen(
      t(S.recapTitle),
      null,
      flowList(t(S.recap), -1, true, 200, 260),
      at(h("p", { class: "text" }, t(S.recapText)), 2700),
      at(h("p", { class: "text" }, t(S.limitText)), 3400),
      at(h("div", { class: "actions" }, choice(LIMIT_START.text[lang], () => begin(LIMIT_START.id, LOOP)), restartBtn), 3400),
    ),
  ];

  const stepper = mountStepper(root, {
    screens,
    choiceLabel: t(S.choiceLabel),
    ready: () => start !== null,
    onShow(n) {
      lastScreen = n;
      clearTimers();
      if (start && n === LOOP) write(start);
    },
  });

  for (const s of STARTS) choices.append(choice(s.text[lang], () => begin(s.id, NEXT)));
  restartBtn.addEventListener("click", () => stepper.show(0));
  againBtn.addEventListener("click", () => {
    if (!start) return;
    seed++;
    clearTimers();
    write(start);
  });

  function textOf(id: string): string {
    return (STARTS.find((s) => s.id === id) ?? LIMIT_START).text[lang];
  }

  function begin(id: string, go: number) {
    const text = textOf(id);
    start = words(text);
    lastStart = id;
    seed = SEED;
    stepper.setChoice(`“${text}”`);
    const first = chances(model, start);

    // Screen: the next word.
    nextQuote.replaceChildren(`${text} `, h("span", { class: "cursor", "aria-hidden": "true" }, "▍"));
    nextList.replaceChildren(...first.options.slice(0, TOP).map((o, i) => optionRow(o, 300 + i * 350)));

    // Screen: where the chances come from.
    countText.textContent = fill(t(S.countText), { ctx: join(first.context, model), n: CORPUS[lang].length });
    countList.replaceChildren(
      ...examples(model, first.context, 4).map((ex, i) =>
        at(
          h(
            "li",
            { class: "result counted" },
            h("span", {}, ...sentenceParts(ex.sentence, ex.at - first.context.length, ex.at)),
            h("span", { class: "num" }, `${first.options.find((o) => o.word === ex.sentence[ex.at])?.count ?? 1}×`),
          ),
          300 + i * 450,
        ),
      ),
    );

    // Screen: the pick.
    const run = generate(model, start, 1, rng(SEED));
    const step = run.steps[0];
    pickQuote.replaceChildren(`${text} `, h("span", { class: "cursor", "aria-hidden": "true" }, "▍"));
    pickStrip.replaceChildren(strip(step, 500));
    pickedLine.textContent = fill(t(S.picked), { w: label(step.options[step.picked].word) });
    at(pickedLine, 500 + SWEEP_MS + 300);

    // Screen: temperature.
    tempRows.replaceChildren(
      ...TEMPERATURES.map((temp, i) => {
        const out = generate(model, start!, temp, rng(SEED));
        const first = out.steps[0];
        return at(
          h(
            "div",
            { class: "temp" },
            h("p", { class: "label" }, t(S.temps)[i]),
            first ? strip({ ...first, options: withTemperature(first.chances.options, temp) }, 0, false) : null,
            h("p", { class: "quote small" }, join(out.text, model)),
          ),
          300 + i * 900,
        );
      }),
    );

    limitWhy.hidden = id !== LIMIT_START.id;
    limitWhy.textContent = t(S.limitWhy);
    stepper.show(go);
  }

  /** A sentence with the context underlined and the word that followed it in the accent colour. */
  function sentenceParts(tokens: string[], from: number, next: number): (Node | string)[] {
    const out: (Node | string)[] = [];
    const ctx: string[] = [];
    tokens.forEach((w, i) => {
      let word = model.cased.get(w) ?? w;
      if (i === 0) word = word.charAt(0).toUpperCase() + word.slice(1);
      const space = i > 0 && !/^[.,!?]$/.test(w) ? " " : "";
      if (i >= from && i < next) {
        if (i === from) out.push(space);
        ctx.push(i === from ? word : space + word);
        if (i === next - 1) out.push(h("mark", {}, ctx.join("")));
      } else if (i === next) out.push(space, h("strong", { class: "next" }, word));
      else out.push(space + word);
    });
    return out;
  }

  /** One candidate word with its chance as a bar. */
  function optionRow(o: Option, delay: number): HTMLElement {
    return at(
      h(
        "li",
        { class: "result scored" },
        h("span", { class: o.word === "." ? "muted" : undefined }, label(o.word)),
        h("span", { class: "score" }, h("span", { class: "bar", style: `--w: ${o.p * 100}%` }), h("span", { class: "num" }, pct(o.p))),
      ),
      delay,
    );
  }

  /** The chances laid side by side; a marker lands where the luck fell and lights the picked word. */
  function strip(step: Step, delay: number, withMarker = true): HTMLElement {
    const segs = step.options.map((o, i) =>
      h(
        "span",
        { class: i === step.picked && withMarker ? "part on" : "part", style: `flex-grow: ${o.p}`, title: `${label(o.word)} ${pct(o.p)}` },
        h("span", {}, label(o.word)),
      ),
    );
    if (withMarker) at(segs[step.picked], delay + SWEEP_MS, "a-light");
    const marker = withMarker ? at(h("span", { class: "marker", style: `left: ${step.r * 100}%`, "aria-hidden": "true" }), delay, "a-sweep") : null;
    return h("div", { class: "strip-wrap" }, marker, h("div", { class: "strip" }, ...segs));
  }

  /** Writes the sentence step by step: the strip for each word, then the word joins the text. */
  function write(from: string[]) {
    const out = generate(model, from, 1, rng(seed));
    const base = join(from, model);
    const done = () => loopQuote.replaceChildren(base, h("span", { class: "added" }, join(out.text, model).slice(base.length)));
    if (prefersReducedMotion()) {
      done();
      loopStrip.replaceChildren();
      return;
    }
    loopQuote.replaceChildren(base, " ", h("span", { class: "cursor", "aria-hidden": "true" }, "▍"));
    loopStrip.replaceChildren();
    out.steps.forEach((step, i) => {
      timers.push(
        window.setTimeout(() => loopStrip.replaceChildren(strip(step, 0)), 400 + i * STEP_MS),
        window.setTimeout(() => {
          const text = join(out.text.slice(0, from.length + i + 1), model);
          const added = text.slice(base.length);
          loopQuote.replaceChildren(base, h("span", { class: "added" }, added), " ", h("span", { class: "cursor", "aria-hidden": "true" }, "▍"));
        }, 400 + i * STEP_MS + SWEEP_MS + 150),
      );
    });
    timers.push(window.setTimeout(done, 400 + out.steps.length * STEP_MS + 200));
  }

  if (lastStart) begin(lastStart, lastScreen);
  else stepper.show(0, false);

  return () => {
    clearTimers();
    stepper.destroy();
  };
}

