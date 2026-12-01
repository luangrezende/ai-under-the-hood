import { h } from "../../shared/dom.ts";
import { fill } from "../../shared/text.ts";
import { getLang, t } from "../../shared/i18n.ts";
import { rng } from "../../shared/random.ts";
import { at, choice, flowList, mountStepper, screen, startScreen, tween } from "../../shared/stepper.ts";
import { addNoise, bestGuess, closest, generate, noiseImage, signalLeft, type Frame } from "./core/diffusion.ts";
import { paint, pictures, SIZE, SUBJECTS, type Subject } from "./pictures.ts";
import { S } from "./strings.ts";

const STEPS = 40;
const NOISE_SEED = 5;
/** Steps shown in the "getting ruined" strip. */
const RUIN = [0, 8, 16, 24, 32, 40];
/** How noisy the image is on the "guess" screen. */
const GUESS_AT = 38;
const PLAY_MS = 4500;
const LIMIT = "cat";
const [NOISE, RUINED, GUESS, STEPS_SCREEN, WORDS] = [1, 2, 3, 4, 5];

// Survive language switches and page changes within the visit.
let lastPrompt: string | null = null;
let lastScreen = 0;

export function mountCreate(root: HTMLElement): () => void {
  const lang = getLang();
  const all = pictures();
  const length = SIZE * SIZE * 3;
  const noise = noiseImage(length, rng(NOISE_SEED));
  let prompt: string | null = null;
  let frames: Frame[] = [];
  let stop = () => {};
  const stops: (() => void)[] = [];
  const stopAll = () => {
    stop();
    stops.splice(0).forEach((s) => s());
  };

  const subjectsFor = (p: string) => (SUBJECTS.includes(p as Subject) ? all.filter((x) => x.label === p) : all);
  const big = () => h("canvas", { class: "pixels", role: "img" });

  // ---------- screens ----------
  const choices = h("div", { class: "choices" });
  const noiseCanvas = big();
  const ruinRow = h("div", { class: "frames" });
  const noisyCanvas = big();
  const guessCanvas = big();
  const nowCanvas = big();
  const stepGuessCanvas = big();
  const stepLine = h("p", { class: "note mono" });
  const againBtn = h("button", { class: "link", type: "button" }, t(S.again));
  const limitWhy = h("p", { class: "why" });
  const wordsRow = h("div", { class: "frames four" });
  const restartBtn = h("button", { class: "btn", type: "button" }, t(S.restart));
  const pair = (a: HTMLCanvasElement, al: string, b: HTMLCanvasElement, bl: string, delay: number) =>
    h(
      "div",
      { class: "pair" },
      h("figure", {}, a, h("figcaption", {}, al)),
      at(h("span", { class: "pair-arrow", "aria-hidden": "true" }, "→"), delay, "a-fade"),
      at(h("figure", {}, b, h("figcaption", {}, bl)), delay + 300),
    );

  const screens = [
    startScreen(t(S.title), t(S.lede), choices),
    screen(t(S.noiseTitle), t(S.noiseTerm), h("p", { class: "text" }, fill(t(S.noiseText), { n: length.toLocaleString(lang === "pt" ? "pt-BR" : "en") })), noiseCanvas),
    screen(t(S.ruinTitle), t(S.ruinTerm), h("p", { class: "text" }, fill(t(S.ruinText), { n: all.length })), ruinRow),
    screen(
      t(S.guessTitle),
      t(S.guessTerm),
      h("p", { class: "text" }, t(S.guessText)),
      pair(noisyCanvas, t(S.noisy), guessCanvas, t(S.guess), 700),
      at(h("p", { class: "note" }, fill(t(S.guessNote), { n: all.length })), 1800, "a-fade"),
    ),
    screen(
      t(S.stepsTitle),
      t(S.stepsTerm),
      h("p", { class: "text" }, t(S.stepsText)),
      pair(nowCanvas, t(S.now), stepGuessCanvas, t(S.guess), 0),
      h("div", { class: "row" }, stepLine, againBtn),
      limitWhy,
    ),
    screen(t(S.wordsTitle), t(S.wordsTerm), h("p", { class: "text" }, t(S.wordsText)), wordsRow),
    screen(
      t(S.recapTitle),
      null,
      flowList(t(S.recap), -1, true, 200, 260),
      at(h("p", { class: "text" }, t(S.recapText)), 2700),
      at(h("p", { class: "text" }, t(S.limitText)), 3400),
      at(h("div", { class: "actions" }, choice(t(S.limitPrompt), () => begin(LIMIT, STEPS_SCREEN)), restartBtn), 3400),
    ),
  ];
  noiseCanvas.setAttribute("aria-label", t(S.noiseTitle));
  nowCanvas.setAttribute("aria-label", t(S.now));

  const stepper = mountStepper(root, {
    screens,
    choiceLabel: t(S.choiceLabel),
    ready: () => prompt !== null,
    onShow(n) {
      lastScreen = n;
      stopAll();
      if (prompt) enter(n);
    },
  });

  for (const id of SUBJECTS) choices.append(choice(t(S.prompts[id]), () => begin(id, NOISE)));
  restartBtn.addEventListener("click", () => stepper.show(0));
  againBtn.addEventListener("click", () => {
    stopAll();
    enter(STEPS_SCREEN);
  });

  function label(p: string) {
    return p === LIMIT ? t(S.limitPrompt) : t(S.prompts[p]);
  }

  function begin(p: string, go: number) {
    prompt = p;
    lastPrompt = p;
    stepper.setChoice(`“${label(p)}”`);
    frames = generate(noise, subjectsFor(p), STEPS);
    const result = frames[frames.length - 1].x;
    limitWhy.hidden = p !== LIMIT;
    limitWhy.textContent = fill(t(S.limitWhy), { thing: t(S.prompts[all[closest(result, all)].label]), n: all.length });
    stepper.show(go);
  }

  /** Each screen's animation, started when it appears. */
  function enter(n: number) {
    const p = prompt!;
    const set = subjectsFor(p);
    if (n === NOISE) {
      // A moment of moving static, then it settles on this run's noise.
      const random = rng(99);
      stop = tween(900, (k) => paint(noiseCanvas, k < 1 ? noiseImage(length, random) : noise));
    }
    if (n === RUINED) {
      const picture = set[0];
      ruinRow.replaceChildren(
        ...RUIN.map((step, i) => {
          const c = h("canvas", { class: "pixels small", role: "img", "aria-label": `${step}/${STEPS}` });
          return at(h("figure", {}, c, h("figcaption", {}, `${step}`)), 200 + i * 350);
        }),
      );
      const ruinNoise = noiseImage(length, rng(21));
      ruinRow.querySelectorAll("canvas").forEach((c, i) => paint(c, addNoise(picture.pixels, RUIN[i] === 0 ? 1 : signalLeft(RUIN[i], STEPS), ruinNoise)));
    }
    if (n === GUESS) {
      const kept = signalLeft(GUESS_AT, STEPS);
      const x = addNoise(set[0].pixels, kept, noiseImage(length, rng(21)));
      paint(noisyCanvas, x);
      paint(guessCanvas, bestGuess(x, kept, set).guess);
    }
    if (n === STEPS_SCREEN) play(nowCanvas, stepGuessCanvas, frames, stepLine);
    if (n === WORDS) {
      const canvases = SUBJECTS.map(() => h("canvas", { class: "pixels small", role: "img" }));
      wordsRow.replaceChildren(
        ...SUBJECTS.map((id, i) => {
          canvases[i].setAttribute("aria-label", t(S.prompts[id]));
          return h("figure", {}, canvases[i], h("figcaption", {}, `“${t(S.prompts[id])}”`));
        }),
      );
      SUBJECTS.forEach((id, i) => play(canvases[i], null, generate(noise, subjectsFor(id), STEPS), null));
    }
  }

  /** Plays the frames from noise to picture; optionally the guess beside it and a step counter. */
  function play(canvas: HTMLCanvasElement, guess: HTMLCanvasElement | null, fr: Frame[], line: HTMLElement | null) {
    let last = -1;
    stops.push(
      tween(
        PLAY_MS,
        (p) => {
          const i = Math.min(fr.length - 1, Math.floor(p * fr.length));
          if (i === last) return;
          last = i;
          paint(canvas, fr[i].x);
          if (guess) paint(guess, fr[i].guess);
          if (line) line.textContent = fill(t(S.step), { k: i, n: STEPS });
        },
        500,
      ),
    );
  }

  if (lastPrompt) begin(lastPrompt, lastScreen);
  else stepper.show(0, false);

  return () => {
    stopAll();
    stepper.destroy();
  };
}
