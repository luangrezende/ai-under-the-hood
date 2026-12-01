// The walk-through every chapter uses: a start screen, then one idea per screen with Back/Next, a progress bar and
// arrow keys. Each screen plays its animation once when it appears (class "play"). Elements keep their final look
// and CSS keyframes animate *from* the hidden state, so with reduced motion everything is simply shown.

import { h, prefersReducedMotion } from "./dom.ts";
import { t } from "./i18n.ts";
import { markFinished } from "./progress.ts";

const S = {
  back: { en: "Back", pt: "Voltar" },
  next: { en: "Next", pt: "Próximo" },
  of: { en: "of", pt: "de" },
  change: { en: "Change", pt: "Trocar" },
  techName: { en: "Technical name", pt: "Nome técnico" },
};

/** Marks an element to animate into view `ms` after its screen appears. */
export function at<T extends HTMLElement>(el: T, ms: number, kind = "a-rise"): T {
  el.classList.add(kind);
  el.style.setProperty("--d", String(Math.round(ms)));
  return el;
}

/** A row of boxes joined by arrows, appearing one after the other; `on` marks the box the chapter is about. */
export function flowList(labels: string[], on: number, vertical = false, start = 0, gap = 220): HTMLOListElement {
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

/** One idea per screen: a title, the body and the technical name in small print. */
export function screen(title: string, term: string | null, ...body: (Node | null)[]): HTMLElement {
  return h(
    "section",
    { class: "screen", hidden: true },
    h("h2", { tabindex: -1 }, title),
    ...body,
    term ? h("p", { class: "term" }, `${t(S.techName)}: ${term}`) : null,
  );
}

/** The first screen: the chapter's question and how to begin. */
export function startScreen(title: string, lede: string, ...body: (Node | null)[]): HTMLElement {
  return h("section", { class: "screen start", hidden: true }, h("h1", { tabindex: -1 }, title), h("p", { class: "lede" }, lede), ...body);
}

/** A full-width button with an arrow, like the example questions. */
export function choice(label: string, onClick: () => void): HTMLButtonElement {
  const b = h("button", { class: "choice", type: "button" }, label);
  b.addEventListener("click", onClick);
  return b;
}

/** Runs `draw(progress)` from 0 to 1 over `duration` ms; with reduced motion it draws the end at once. */
export function tween(duration: number, draw: (p: number) => void, delay = 0): () => void {
  if (prefersReducedMotion()) {
    draw(1);
    return () => {};
  }
  let frame = 0;
  const begin = performance.now() + delay;
  const tick = (now: number) => {
    const p = Math.min(1, Math.max(0, (now - begin) / duration));
    draw(p);
    if (p < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

/** Calls `step()` once per frame until it returns false; reduced motion runs it to the end at once. */
export function loop(step: () => boolean): () => void {
  if (prefersReducedMotion()) {
    for (let i = 0; i < 100_000 && step(); i++);
    return () => {};
  }
  let frame = 0;
  const tick = () => {
    if (step()) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

export interface Stepper {
  show(n: number, focus?: boolean): void;
  readonly current: number;
  /** Sets the text of the bar above the progress ("Question: …"). */
  setChoice(text: string): void;
  destroy(): void;
}

export interface StepperOptions {
  /** The start screen first, then one screen per step. */
  screens: HTMLElement[];
  /** Label of the reader's choice shown on top while walking ("Question", "Prompt"…). */
  choiceLabel: string;
  /** False keeps the reader on the start screen (nothing chosen yet). */
  ready: () => boolean;
  /** Called after a screen appears: draw canvases, start animations. */
  onShow?: (n: number) => void;
}

export function mountStepper(root: HTMLElement, opts: StepperOptions): Stepper {
  const { screens } = opts;
  const steps = screens.length - 1;
  let current = 0;

  const choiceText = h("span", { class: "q" });
  const changeBtn = h("button", { class: "link", type: "button" }, t(S.change));
  const bar = h("div", { class: "question-bar" }, h("span", { class: "label" }, `${opts.choiceLabel}:`), choiceText, changeBtn);
  const progress = h("div", { class: "progress", "aria-hidden": "true" }, ...screens.slice(1).map(() => h("span")));
  const counter = h("span", { class: "counter", "aria-live": "polite" });
  const backBtn = h("button", { class: "btn", type: "button" }, `← ${t(S.back)}`);
  const nextBtn = h("button", { class: "btn primary", type: "button" }, `${t(S.next)} →`);
  const nav = h("nav", { class: "stepper-nav" }, backBtn, counter, nextBtn);
  const top = h("div", { class: "walk-top" }, bar, progress);
  root.append(h("div", { class: "walk" }, top, ...screens, nav));

  function show(n: number, focus = true) {
    if (!opts.ready() && n > 0) return;
    current = Math.max(0, Math.min(steps, n));
    screens.forEach((s, i) => (s.hidden = i !== current));
    const walking = current > 0;
    top.hidden = !walking;
    nav.hidden = !walking;
    [...progress.children].forEach((b, i) => b.classList.toggle("done", i < current));
    counter.textContent = `${current} ${t(S.of)} ${steps}`;
    nextBtn.classList.toggle("gone", current === steps);
    nextBtn.disabled = current === steps;
    if (current === steps) markFinished();
    // Restart this screen's animation: drop the class, force a layout, add it back.
    for (const s of screens) s.classList.remove("play");
    void screens[current].offsetWidth;
    screens[current].classList.add("play");
    opts.onShow?.(current);
    if (focus) {
      window.scrollTo(0, 0);
      screens[current].querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
    }
  }

  backBtn.addEventListener("click", () => show(current - 1));
  nextBtn.addEventListener("click", () => show(current + 1));
  changeBtn.addEventListener("click", () => show(0));
  const onKey = (e: KeyboardEvent) => {
    if (current === 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === "ArrowRight") show(current + 1);
    else if (e.key === "ArrowLeft") show(current - 1);
  };
  window.addEventListener("keydown", onKey);

  return {
    show,
    get current() {
      return current;
    },
    setChoice(text: string) {
      choiceText.textContent = text;
    },
    destroy() {
      window.removeEventListener("keydown", onKey);
    },
  };
}
