// Small pictures for the chapter list. Each one is drawn from the chapter's own code (a trained network, a real
// drawing, real word chances, a real noisy picture), except Search, whose map needs 600 KB of vectors: that one is a
// sketch of the idea (a question next to its closest neighbours). Loaded after the home page shows.

import { cssVar, drawGrid, fit, rgb } from "./shared/canvas.ts";
import { getLang } from "./shared/i18n.ts";
import { rng } from "./shared/random.ts";
import { createNet, makeData, predict, trainStep } from "./chapters/learn/core/network.ts";
import { drawShape, GRID } from "./chapters/see/core/vision.ts";
import { chances, train, words } from "./chapters/talk/core/ngram.ts";
import { CORPUS, STARTS } from "./chapters/talk/corpus.ts";
import { addNoise, noiseImage, signalLeft } from "./chapters/create/core/diffusion.ts";
import { paint, pictures, SIZE } from "./chapters/create/pictures.ts";

type Draw = (canvas: HTMLCanvasElement) => void;

const mix = (a: [number, number, number], b: [number, number, number], k: number) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;

const search: Draw = (canvas) => {
  const { ctx, w, h } = fit(canvas);
  const random = rng(4);
  const centres = [
    [0.3, 0.32, "--series-1"],
    [0.72, 0.3, "--series-2"],
    [0.5, 0.74, "--series-3"],
  ] as const;
  const dots = centres.flatMap(([x, y, color]) =>
    Array.from({ length: 7 }, () => ({ x: x + (random() - 0.5) * 0.26, y: y + (random() - 0.5) * 0.24, color: cssVar(color) })),
  );
  const q = { x: 0.66, y: 0.38 };
  const near = [...dots].sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y)).slice(0, 3);
  ctx.strokeStyle = cssVar("--faint");
  ctx.lineWidth = 1;
  for (const d of near) {
    ctx.beginPath();
    ctx.moveTo(q.x * w, q.y * h);
    ctx.lineTo(d.x * w, d.y * h);
    ctx.stroke();
  }
  for (const d of dots) {
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x * w, d.y * h, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = cssVar("--text");
  ctx.beginPath();
  ctx.arc(q.x * w, q.y * h, 4, 0, Math.PI * 2);
  ctx.fill();
};

/** The circle the Learn chapter starts with, after the same training: background = what the network believes. */
const learn: Draw = (canvas) => {
  const { ctx, w, h } = fit(canvas);
  const data = makeData("circle", 60, rng(7));
  const net = createNet(8, rng(11));
  for (let i = 0; i < 1000; i++) trainStep(net, data, 0.5);
  const bg = rgb(cssVar("--panel"));
  const one = rgb(cssVar("--series-2"));
  const zero = rgb(cssVar("--series-1"));
  const cells = 24;
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      const p = predict(net, ((i + 0.5) / cells) * 2 - 1, 1 - ((j + 0.5) / cells) * 2);
      ctx.fillStyle = mix(bg, p > 0.5 ? one : zero, Math.abs(p - 0.5) * 2 * 0.42);
      ctx.fillRect((i * w) / cells, (j * h) / cells, w / cells + 0.5, h / cells + 0.5);
    }
  }
  const colors = [cssVar("--series-1"), cssVar("--series-2")];
  for (const e of data) {
    ctx.fillStyle = colors[e.label];
    ctx.beginPath();
    ctx.arc(((e.x + 1) / 2) * w, ((1 - e.y) / 2) * h, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** The See chapter's example triangle, pixel by pixel. */
const see: Draw = (canvas) => {
  const { ctx, w } = fit(canvas);
  const [r, g, b] = rgb(cssVar("--text"));
  drawGrid(ctx, drawShape("triangle", rng(3)), GRID, 0, 0, w, (v) => `rgba(${r},${g},${b},${0.04 + 0.96 * v})`, 0.5);
};

/** The chances for the word after the Talk chapter's first example. */
const talk: Draw = (canvas) => {
  const { ctx, w, h } = fit(canvas);
  const lang = getLang();
  const model = train(CORPUS[lang]);
  const options = chances(model, words(STARTS[0].text[lang])).options.slice(0, 5);
  const accent = cssVar("--accent");
  const line = cssVar("--line");
  const gap = 6;
  const bar = (h - 16 - gap * (options.length - 1)) / options.length;
  options.forEach((o, i) => {
    const y = 8 + i * (bar + gap);
    ctx.fillStyle = line;
    ctx.fillRect(8, y, w - 16, bar);
    ctx.fillStyle = i === 0 ? accent : cssVar("--muted");
    ctx.fillRect(8, y, Math.max(2, (w - 16) * (o.p / options[0].p)), bar);
  });
};

/** A Create picture halfway out of the noise. */
const create: Draw = (canvas) => {
  const heart = pictures().find((p) => p.label === "heart")!;
  paint(canvas, addNoise(heart.pixels, signalLeft(14, 40), noiseImage(SIZE * SIZE * 3, rng(5))));
};

const DRAW: Record<string, Draw> = { search, learn, see, talk, create };

export function drawThumbs(canvases: Map<string, HTMLCanvasElement>): void {
  for (const [id, canvas] of canvases) {
    try {
      DRAW[id]?.(canvas);
      canvas.classList.add("ready");
    } catch {
      // A thumbnail is decoration; the list works without it.
    }
  }
}
