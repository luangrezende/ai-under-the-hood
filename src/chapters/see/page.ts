import { h } from "../../shared/dom.ts";
import { fill } from "../../shared/text.ts";
import { getLang, t } from "../../shared/i18n.ts";
import { rng } from "../../shared/random.ts";
import { cssVar, drawGrid, fit, rgb } from "../../shared/canvas.ts";
import { at, choice, flowList, mountStepper, screen, startScreen, tween } from "../../shared/stepper.ts";
import {
  accuracy,
  chances,
  convolve,
  drawShape,
  features,
  fitPaths,
  GRID,
  KERNELS,
  makeExamples,
  pool,
  POOL,
  POOLED,
  rasterize,
  SHAPES,
  train,
  type Classifier,
  type Point,
  type Shape,
} from "./core/vision.ts";
import { S } from "./strings.ts";

const TRAIN_PER_SHAPE = 200;
const TEST_PER_SHAPE = 50;
const ROUNDS = 100;
const RATE = 1;
/** Seeds of our example drawings, so the text on screen matches what the reader sees. */
const EXAMPLE_SEED = 3;
const STAR_SEED = 4;
const WINDOW_MS = 4000;
const POOL_MS = 2500;
const PATCH = 5;
const [PIXELS, WINDOW, MAPS, POOLING, VOTE] = [1, 2, 3, 4, 5];

type Input = { kind: "drawing"; strokes: Point[][] } | { kind: "shape"; shape: Shape | "star" };

interface Trained {
  model: Classifier;
  ms: number;
  trainCount: number;
  testCount: number;
  testAccuracy: number;
}

// Trained once per visit, on first use; the input and screen survive language switches and page changes.
let trained: Trained | null = null;
let lastInput: Input | null = null;
let lastScreen = 0;

function model(): Trained {
  if (trained) return trained;
  const trainSet = makeExamples(TRAIN_PER_SHAPE, rng(1));
  const testSet = makeExamples(TEST_PER_SHAPE, rng(2));
  const begin = performance.now();
  const m = train(trainSet, ROUNDS, RATE);
  const ms = Math.round(performance.now() - begin);
  trained = { model: m, ms, trainCount: trainSet.length, testCount: testSet.length, testAccuracy: accuracy(m, testSet) };
  return trained;
}

export function mountSee(root: HTMLElement): () => void {
  const locale = getLang() === "pt" ? "pt-BR" : "en";
  const [tr, tg, tb] = rgb(cssVar("--text"));
  const [ar, ag, ab] = rgb(cssVar("--accent"));
  const ink = (v: number) => `rgba(${tr},${tg},${tb},${0.05 + 0.95 * v})`;
  const lit = (v: number) => `rgba(${ar},${ag},${ab},${0.05 + 0.95 * v})`;
  const num = (v: number) => (v < 0.05 ? "0" : v > 0.95 ? "1" : v.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

  let image: Float32Array | null = null;
  let maps: Float32Array[] = [];
  let input: Input | null = null;
  let stop = () => {};

  // ---------- start: the drawing pad ----------
  let strokes: Point[][] = lastInput?.kind === "drawing" ? lastInput.strokes.map((s) => [...s]) : [];
  const pad = h("canvas", { class: "pixels pad", role: "img", "aria-label": t(S.padLabel) });
  const clearBtn = h("button", { class: "btn", type: "button" }, t(S.clear));
  const goBtn = h("button", { class: "btn primary", type: "button" }, `${t(S.go)} →`);
  const examples = h("div", { class: "choices" });

  // ---------- screens ----------
  const pixelCanvas = h("canvas", { class: "pixels", role: "img" });
  const patch = h("div", { class: "patch mono", "aria-hidden": "true" });
  const pixelText = h("p", { class: "text" }, fill(t(S.pixelsText), { side: GRID, n: (GRID * GRID).toLocaleString(locale) }));
  const windowIn = h("canvas", { class: "pixels", role: "img", "aria-label": t(S.picture) });
  const windowOut = h("canvas", { class: "pixels", role: "img", "aria-label": t(S.found) });
  const kernelBox = h(
    "div",
    { class: "kernel mono", "aria-label": t(S.window) },
    ...KERNELS[0].weights.map((w) => h("span", { class: w > 0 ? "on" : undefined }, w > 0 ? `+${w}` : `−${-w}`)),
  );
  const mapRow = h("div", { class: "frames four" });
  const poolIn = h("canvas", { class: "pixels", role: "img" });
  const poolOut = h("canvas", { class: "pixels", role: "img" });
  const poolCaption = h("figcaption");
  const verdict = h("p", { class: "verdict" });
  const voteList = h("ol", { class: "results" });
  const voteNote = h("p", { class: "note" });
  const limitWhy = h("p", { class: "why" });
  const restartBtn = h("button", { class: "btn", type: "button" }, t(S.restart));
  const fig = (el: HTMLElement, caption: string | HTMLElement) => h("figure", {}, el, typeof caption === "string" ? h("figcaption", {}, caption) : caption);
  const arrow = (delay: number) => at(h("span", { class: "pair-arrow", "aria-hidden": "true" }, "→"), delay, "a-fade");

  const screens = [
    startScreen(
      t(S.title),
      t(S.lede),
      pad,
      h("div", { class: "actions pad-actions" }, clearBtn, goBtn),
      h("p", { class: "note" }, t(S.examples)),
      examples,
    ),
    screen(t(S.pixelsTitle), t(S.pixelsTerm), pixelText, h("div", { class: "pair" }, fig(pixelCanvas, t(S.picture)), arrow(600), at(patch, 900))),
    screen(
      t(S.windowTitle),
      t(S.windowTerm),
      h("p", { class: "text" }, t(S.windowText)),
      h("div", { class: "row kernel-row" }, h("span", { class: "label" }, t(S.window)), kernelBox),
      h("div", { class: "pair" }, fig(windowIn, t(S.picture)), arrow(0), fig(windowOut, t(S.found))),
    ),
    screen(t(S.mapsTitle), t(S.mapsTerm), h("p", { class: "text" }, t(S.mapsText)), mapRow, at(h("p", { class: "note" }, t(S.mapsNote)), 1800, "a-fade")),
    screen(
      t(S.poolTitle),
      t(S.poolTerm),
      h("p", { class: "text" }, fill(t(S.poolText), { k: POOL })),
      h("div", { class: "pair" }, fig(poolIn, poolCaption), arrow(300), fig(poolOut, `${POOLED} × ${POOLED}`)),
      at(
        h("p", { class: "note" }, fill(t(S.poolNote), { maps: KERNELS.length, cells: POOLED * POOLED, n: KERNELS.length * POOLED * POOLED })),
        POOL_MS + 600,
        "a-fade",
      ),
    ),
    screen(t(S.voteTitle), t(S.voteTerm), h("p", { class: "text" }, t(S.voteText)), voteList, at(verdict, 1500), limitWhy, at(voteNote, 2000, "a-fade")),
    screen(
      t(S.recapTitle),
      null,
      flowList(t(S.recap), -1, true, 200, 260),
      at(h("p", { class: "text" }, t(S.recapText)), 2700),
      at(h("p", { class: "text" }, t(S.limitText)), 3400),
      at(h("div", { class: "actions" }, choice(t(S.shapes.star), () => begin({ kind: "shape", shape: "star" }, VOTE)), restartBtn), 3400),
    ),
  ];

  const stepper = mountStepper(root, {
    screens,
    choiceLabel: t(S.choiceLabel),
    ready: () => image !== null,
    onShow(n) {
      lastScreen = n;
      stop();
      stop = () => {};
      if (n === 0) drawPad();
      else if (image) enter(n);
    },
  });

  for (const shape of SHAPES) examples.append(choice(t(S.shapes[shape]), () => begin({ kind: "shape", shape }, PIXELS)));
  clearBtn.addEventListener("click", () => {
    strokes = [];
    drawPad();
  });
  goBtn.addEventListener("click", () => {
    if (strokes.length) begin({ kind: "drawing", strokes }, PIXELS);
  });
  restartBtn.addEventListener("click", () => {
    strokes = [];
    stepper.show(0);
  });

  // Drawing with mouse, pen or finger.
  let drawing = false;
  const point = (e: PointerEvent): Point => {
    const r = pad.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  pad.addEventListener("pointerdown", (e) => {
    drawing = true;
    pad.setPointerCapture(e.pointerId);
    strokes.push([point(e)]);
    drawPad();
  });
  pad.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    const stroke = strokes[strokes.length - 1];
    const p = point(e);
    const q = stroke[stroke.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 2) return;
    stroke.push(p);
    drawPad();
  });
  const end = () => (drawing = false);
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);

  function drawPad() {
    const { ctx, w } = fit(pad);
    ctx.strokeStyle = cssVar("--text");
    ctx.fillStyle = cssVar("--text");
    ctx.lineWidth = Math.max(6, w * 0.035);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes) {
      ctx.beginPath();
      ctx.moveTo(s[0][0], s[0][1]);
      for (const [x, y] of s.slice(1)) ctx.lineTo(x, y);
      if (s.length === 1) ctx.lineTo(s[0][0] + 0.1, s[0][1]);
      ctx.stroke();
    }
    goBtn.disabled = strokes.length === 0;
  }

  function label(i: Input) {
    return i.kind === "drawing" ? t(S.yours) : t(S.shapes[i.shape]);
  }

  function begin(i: Input, go: number) {
    input = i;
    lastInput = i;
    image = i.kind === "drawing" ? rasterize(fitPaths(i.strokes), 1) : drawShape(i.shape, rng(i.shape === "star" ? STAR_SEED : EXAMPLE_SEED));
    maps = KERNELS.map((k) => convolve(image!, k));
    stepper.setChoice(i.kind === "drawing" ? t(S.yours) : `“${label(i)}”`);
    buildVote();
    stepper.show(go);
  }

  function buildVote() {
    const run = model();
    const p = chances(run.model, features(image!));
    const order = SHAPES.map((_, i) => i).sort((a, b) => p[b] - p[a]);
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    voteList.replaceChildren(
      ...order.map((c, k) =>
        at(
          h(
            "li",
            { class: "result scored" },
            h("span", {}, t(S.shapeNames[SHAPES[c]])),
            h("span", { class: "score" }, h("span", { class: "bar", style: `--w: ${p[c] * 100}%` }), h("span", { class: "num" }, pct(p[c]))),
          ),
          300 + k * 350,
        ),
      ),
    );
    verdict.textContent = fill(t(S.sees), { shape: t(S.shapes[SHAPES[order[0]]]) });
    voteNote.textContent = fill(t(S.voteNote), {
      n: run.trainCount,
      ms: run.ms,
      m: run.testCount,
      acc: Math.round(run.testAccuracy * 100),
    });
    const star = input?.kind === "shape" && input.shape === "star";
    limitWhy.hidden = !star;
    limitWhy.textContent = fill(t(S.limitWhy), { p: Math.round(p[order[0]] * 100) });
    if (star) at(limitWhy, 2000, "a-fade");
  }

  /** Draws a 28×28 (or pooled) grid of values, with a box around some cells. */
  function grid(canvas: HTMLCanvasElement, values: Float32Array, cols: number, color: (v: number) => string, shown = values.length, box?: [number, number, number]) {
    const { ctx, w } = fit(canvas);
    drawGrid(ctx, values, cols, 0, 0, w, color, 1, shown);
    if (box) {
      const cell = w / cols;
      const [x, y, size] = box;
      ctx.strokeStyle = cssVar("--accent");
      ctx.lineWidth = 2;
      ctx.strokeRect(x * cell, y * cell, size * cell, size * cell);
    }
  }

  /** Each screen's drawing and animation, started when it appears. */
  function enter(n: number) {
    const img = image!;
    if (n === PIXELS) {
      // The 5×5 corner with the most mixed ink and paper, to show both 0s and 1s.
      let bx = 0;
      let by = 0;
      let bestScore = -1;
      for (let y = 0; y + PATCH <= GRID; y++) {
        for (let x = 0; x + PATCH <= GRID; x++) {
          let inked = 0;
          for (let j = 0; j < PATCH; j++) for (let i = 0; i < PATCH; i++) inked += img[(y + j) * GRID + x + i] > 0.5 ? 1 : 0;
          const score = Math.min(inked, PATCH * PATCH - inked);
          if (score > bestScore) [bx, by, bestScore] = [x, y, score];
        }
      }
      grid(pixelCanvas, img, GRID, ink, img.length, [bx, by, PATCH]);
      pixelCanvas.setAttribute("aria-label", t(S.picture));
      patch.replaceChildren();
      for (let j = 0; j < PATCH; j++) {
        for (let i = 0; i < PATCH; i++) {
          const v = img[(by + j) * GRID + bx + i];
          patch.append(h("span", { class: v > 0.5 ? "on" : v > 0.05 ? undefined : "off" }, num(v)));
        }
      }
    }
    if (n === WINDOW) {
      const total = GRID * GRID;
      const map = maps[0];
      let last = -1;
      stop = tween(
        WINDOW_MS,
        (p) => {
          const i = Math.min(total - 1, Math.floor(p * total));
          if (i === last) return;
          last = i;
          const [x, y] = [i % GRID, Math.floor(i / GRID)];
          grid(windowIn, img, GRID, ink, total, [x - 1, y - 1, 3]);
          // The map fills in up to where the window has been.
          grid(windowOut, map, GRID, lit, i + 1);
        },
        400,
      );
    }
    if (n === MAPS) {
      const canvases = KERNELS.map((k) => h("canvas", { class: "pixels small", role: "img", "aria-label": t(S.kernels[k.id]) }));
      mapRow.replaceChildren(...KERNELS.map((k, i) => at(fig(canvases[i], t(S.kernels[k.id])), 200 + i * 350)));
      canvases.forEach((c, i) => grid(c, maps[i], GRID, lit));
    }
    if (n === POOLING) {
      // The map with the most ink: the clearest picture of what pooling does.
      const sums = maps.map((m) => m.reduce((a, b) => a + b, 0));
      const k = sums.indexOf(Math.max(...sums));
      const pooled = pool(maps[k]);
      poolCaption.textContent = t(S.kernels[KERNELS[k].id]);
      poolIn.setAttribute("aria-label", t(S.kernels[KERNELS[k].id]));
      poolOut.setAttribute("aria-label", `${POOLED} × ${POOLED}`);
      const cells = POOLED * POOLED;
      let last = -1;
      stop = tween(
        POOL_MS,
        (p) => {
          const i = Math.min(cells, Math.floor(p * (cells + 1)));
          if (i === last) return;
          last = i;
          const block = Math.min(i, cells - 1);
          grid(poolIn, maps[k], GRID, lit, GRID * GRID, i < cells ? [(block % POOLED) * POOL, Math.floor(block / POOLED) * POOL, POOL] : undefined);
          grid(poolOut, pooled, POOLED, lit, i);
        },
        600,
      );
    }
  }

  let width = window.innerWidth;
  const onResize = () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    if (stepper.current === 0) drawPad();
    else if (image) {
      stop();
      enter(stepper.current);
    }
  };
  window.addEventListener("resize", onResize);

  if (lastInput && lastScreen > 0) begin(lastInput, lastScreen);
  else {
    stepper.show(0, false);
    drawPad();
  }

  return () => {
    stop();
    window.removeEventListener("resize", onResize);
    stepper.destroy();
  };
}
