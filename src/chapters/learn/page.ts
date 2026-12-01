import { h } from "../../shared/dom.ts";
import { fill } from "../../shared/text.ts";
import { getLang, t } from "../../shared/i18n.ts";
import { rng } from "../../shared/random.ts";
import { at, choice, flowList, mountStepper, screen, startScreen, tween } from "../../shared/stepper.ts";
import { cloneNet, correct, createNet, exampleLoss, knobs, loss, makeData, predict, trainStep, type Example, type Net, type Shape } from "./core/network.ts";
import { drawCurve, drawKnobs, drawPlot, knobScale, type Probe } from "./plot.ts";
import { S } from "./strings.ts";

const PER_CLASS = 60;
const HIDDEN = 8;
const RATE = 0.5;
const ROUNDS = 1000;
/** How long the training replay takes; early rounds play slowly because that is where the border moves most. */
const REPLAY_MS = 6000;
const KNOB_ROUNDS = 50;
const SHAPES: Shape[] = ["circle", "moons", "corners"];
const [TASK, GUESS, LOSS, KNOBS, REPEAT, NEW] = [1, 2, 3, 4, 5, 6];

interface Run {
  shape: Shape;
  hidden: number;
  data: Example[];
  start: Net;
  afterKnobs: Net;
  trained: Net;
  /** The wrong dot with the biggest mistake, to point at. */
  worst: number;
}

// Survive language switches and page changes within the visit.
let lastChoice: { shape: Shape; hidden: number } | null = null;
let lastScreen = 0;

function prepare(shape: Shape, hidden: number): Run {
  const data = makeData(shape, PER_CLASS, rng(7));
  const start = createNet(hidden, rng(11));
  const afterKnobs = cloneNet(start);
  for (let i = 0; i < KNOB_ROUNDS; i++) trainStep(afterKnobs, data, RATE);
  const trained = cloneNet(start);
  for (let i = 0; i < ROUNDS; i++) trainStep(trained, data, RATE);
  let worst = 0;
  data.forEach((e, i) => {
    if (exampleLoss(start, e) > exampleLoss(start, data[worst])) worst = i;
  });
  return { shape, hidden, data, start, afterKnobs, trained, worst };
}

export function mountLearn(root: HTMLElement): () => void {
  const locale = getLang() === "pt" ? "pt-BR" : "en";
  const num = (v: number, digits = 2) => v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  let run: Run | null = null;
  let stop = () => {};
  let probes: Probe[] = [];

  // ---------- screens ----------
  const choices = h("div", { class: "choices" });
  const plots = [S.taskTitle, S.guessTitle, S.lossTitle, S.repeatTitle, S.newTitle].map((title) => h("canvas", { class: "plot", role: "img", "aria-label": t(title) }));
  const guessText = h("p", { class: "text" });
  const lossDot = h("p", { class: "text" });
  const lossValue = h("p", { class: "big" });
  const knobText = h("p", { class: "text" });
  const knobCanvas = h("canvas", { class: "knobs", role: "img", "aria-label": t(S.knobTitle) });
  const knobAfter = h("p", { class: "note" });
  const curve = h("canvas", { class: "curve", role: "img", "aria-label": t(S.lossLabel) });
  const roundLine = h("p", { class: "note mono" });
  const againBtn = h("button", { class: "link", type: "button" }, t(S.again));
  const limitWhy = h("p", { class: "why" });
  const probeLine = h("p", { class: "note", "aria-live": "polite" });
  const restartBtn = h("button", { class: "btn", type: "button" }, t(S.restart));

  const screens = [
    startScreen(t(S.title), t(S.lede), choices),
    screen(t(S.taskTitle), t(S.taskTerm), h("p", { class: "text" }, t(S.taskText)), plots[0]),
    screen(t(S.guessTitle), t(S.guessTerm), guessText, plots[1], at(h("p", { class: "note" }, t(S.guessNote)), 600, "a-fade")),
    screen(
      t(S.lossTitle),
      t(S.lossTerm),
      plots[2],
      at(lossDot, 500),
      at(h("p", { class: "label" }, t(S.lossAll)), 2000),
      at(lossValue, 2400, "a-pop"),
    ),
    screen(t(S.knobTitle), t(S.knobTerm), knobText, knobCanvas, at(knobAfter, 2300, "a-fade")),
    screen(t(S.repeatTitle), t(S.repeatTerm), h("p", { class: "text" }, t(S.repeatText)), plots[3], curve, h("div", { class: "row" }, roundLine, againBtn), limitWhy),
    screen(t(S.newTitle), t(S.newTerm), h("p", { class: "text" }, t(S.newText)), plots[4], probeLine),
    screen(
      t(S.recapTitle),
      null,
      flowList(t(S.recap), -1, true, 200, 260),
      at(h("p", { class: "text" }, t(S.recapText)), 2700),
      at(h("p", { class: "text" }, t(S.limitText)), 3400),
      at(h("div", { class: "actions" }, choice(t(S.limitChoice), () => choose("circle", 1, 5)), restartBtn), 3400),
    ),
  ];

  const stepper = mountStepper(root, {
    screens,
    choiceLabel: t(S.choiceLabel),
    ready: () => run !== null,
    onShow(n) {
      lastScreen = n;
      stop();
      stop = () => {};
      if (run) enter(n, run);
    },
  });

  for (const shape of SHAPES) choices.append(choice(t(S.shapes[shape]), () => choose(shape, HIDDEN, 1)));
  restartBtn.addEventListener("click", () => stepper.show(0));
  againBtn.addEventListener("click", () => run && enter(REPEAT, run));

  function choose(shape: Shape, hidden: number, go: number) {
    run = prepare(shape, hidden);
    lastChoice = { shape, hidden };
    probes = [];
    stepper.setChoice(hidden === HIDDEN ? t(S.shapes[shape]) : t(S.limitChoice));
    const n = run.data.length;
    const k = knobs(run.start).length;
    guessText.textContent = fill(t(S.guessText), { k, right: correct(run.start, run.data), n });
    const e = run.data[run.worst];
    const color = e.label === 1 ? t(S.orange) : t(S.blue);
    const p = e.label === 1 ? predict(run.start, e.x, e.y) : 1 - predict(run.start, e.x, e.y);
    lossDot.textContent = fill(t(S.lossDot), { color, p: Math.round(p * 100) });
    lossValue.replaceChildren(num(loss(run.start, run.data)), h("span", {}, ` ${t(S.lossLabel)}`));
    knobText.textContent = fill(t(S.knobText), { k });
    knobAfter.textContent = fill(t(S.knobAfter), { s: KNOB_ROUNDS, a: num(loss(run.start, run.data)), b: num(loss(run.afterKnobs, run.data)) });
    limitWhy.hidden = hidden === HIDDEN;
    limitWhy.textContent = fill(t(S.limitWhy), { c: correct(run.trained, run.data), n });
    stepper.show(go);
  }

  /** Each screen's animation, started when it appears. */
  function enter(n: number, r: Run) {
    const { data } = r;
    if (n === TASK) stop = tween(1600, (p) => drawPlot(plots[0], { data, shown: Math.ceil(p * data.length) }), 200);
    if (n === GUESS) drawPlot(plots[1], { data, net: r.start, markWrong: true });
    if (n === LOSS) drawPlot(plots[2], { data, net: r.start, focus: r.worst });
    if (n === KNOBS) {
      const a = knobs(r.start);
      const b = knobs(r.afterKnobs);
      const scale = Math.max(knobScale(r.start), knobScale(r.afterKnobs));
      drawKnobs(knobCanvas, a, scale);
      stop = tween(1400, (p) => drawKnobs(knobCanvas, a.map((v, i) => v + (b[i] - v) * ease(p)), scale), 700);
    }
    if (n === REPEAT) {
      const net = cloneNet(r.start);
      const history: number[] = [];
      const max = loss(r.start, data);
      let round = 0;
      const draw = () => {
        drawPlot(plots[3], { data, net });
        drawCurve(curve, history, ROUNDS, max);
        roundLine.textContent = fill(t(S.round), {
          r: round.toLocaleString(locale),
          total: ROUNDS.toLocaleString(locale),
          c: correct(net, data),
          n: data.length,
        });
      };
      draw();
      stop = tween(REPLAY_MS, (p) => {
        const target = Math.round(ROUNDS * p * p);
        for (; round < target; round++) history.push(trainStep(net, data, RATE));
        draw();
      }, 400);
    }
    if (n === NEW) {
      // Three new dots the network never saw, then whatever the reader taps.
      if (probes.length === 0) {
        const random = rng(3);
        probes = Array.from({ length: 3 }, () => {
          const x = random() * 1.8 - 0.9;
          const y = random() * 1.8 - 0.9;
          return { x, y, p: predict(r.trained, x, y) };
        });
      }
      const all = probes;
      stop = tween(900, (p) => drawPlot(plots[4], { data, net: r.trained, probes: all.slice(0, Math.ceil(p * all.length)) }), 300);
      probeLine.textContent = "";
    }
  }

  plots[4].addEventListener("pointerdown", (e) => {
    if (!run) return;
    const rect = plots[4].getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    const p = predict(run.trained, x, y);
    probes = [...probes, { x, y, p }];
    stop();
    drawPlot(plots[4], { data: run.data, net: run.trained, probes });
    probeLine.textContent = fill(t(S.probe), { p: Math.round(p * 100) });
  });

  // Only a width change needs a redraw (a phone's address bar showing or hiding changes just the height).
  let width = window.innerWidth;
  const redraw = () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    if (run && stepper.current !== REPEAT) enter(stepper.current, run);
  };
  window.addEventListener("resize", redraw);

  if (lastChoice) choose(lastChoice.shape, lastChoice.hidden, lastScreen);
  else stepper.show(0, false);

  return () => {
    stop();
    stepper.destroy();
    window.removeEventListener("resize", redraw);
  };
}

const ease = (p: number) => 1 - (1 - p) ** 3;
