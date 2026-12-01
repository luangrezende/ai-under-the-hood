// Draws the dots and, when there is a network, the colour it would give every spot of the square.

import { cssVar, fit, rgb } from "../../shared/canvas.ts";
import { knobs, predict, type Example, type Net } from "./core/network.ts";

export interface Probe {
  readonly x: number;
  readonly y: number;
  readonly p: number;
}

export interface PlotOptions {
  data: readonly Example[];
  net?: Net | null;
  /** How many dots to draw (for the appear animation). */
  shown?: number;
  /** Ring the dots the network gets wrong. */
  markWrong?: boolean;
  /** Index of one dot to point at. */
  focus?: number;
  /** New dots the network answers for. */
  probes?: readonly Probe[];
}

const GRID = 56;
let field: HTMLCanvasElement | null = null;

export function drawPlot(canvas: HTMLCanvasElement, o: PlotOptions): void {
  const { ctx, w, h } = fit(canvas);
  const bg = cssVar("--bg");
  const one = cssVar("--series-2");
  const zero = cssVar("--series-1");
  const text = cssVar("--text");
  const toX = (x: number) => ((x + 1) / 2) * w;
  const toY = (y: number) => ((1 - y) / 2) * h;

  if (o.net) {
    field ??= document.createElement("canvas");
    field.width = GRID;
    field.height = GRID;
    const fctx = field.getContext("2d")!;
    const img = fctx.createImageData(GRID, GRID);
    const [br, bgc, bb] = rgb(bg);
    const c1 = rgb(one);
    const c0 = rgb(zero);
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        const p = predict(o.net, (i + 0.5) / GRID * 2 - 1, 1 - (j + 0.5) / GRID * 2);
        const c = p >= 0.5 ? c1 : c0;
        const k = Math.abs(p - 0.5) * 2 * 0.42;
        const at = (j * GRID + i) * 4;
        img.data[at] = br + (c[0] - br) * k;
        img.data[at + 1] = bgc + (c[1] - bgc) * k;
        img.data[at + 2] = bb + (c[2] - bb) * k;
        img.data[at + 3] = 255;
      }
    }
    fctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(field, 0, 0, w, h);
  }

  const shown = Math.min(o.shown ?? o.data.length, o.data.length);
  for (let i = 0; i < shown; i++) {
    const e = o.data[i];
    dot(ctx, toX(e.x), toY(e.y), 5, e.label === 1 ? one : zero, bg);
    if (o.markWrong && o.net && (predict(o.net, e.x, e.y) >= 0.5 ? 1 : 0) !== e.label) ring(ctx, toX(e.x), toY(e.y), 9, text);
  }
  if (o.focus !== undefined && o.focus >= 0) {
    const e = o.data[o.focus];
    ring(ctx, toX(e.x), toY(e.y), 12, text, 2.5);
  }
  for (const p of o.probes ?? []) {
    const x = toX(p.x);
    const y = toY(p.y);
    ctx.beginPath();
    ctx.rect(x - 7, y - 7, 14, 14);
    ctx.fillStyle = p.p >= 0.5 ? one : zero;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = text;
    ctx.stroke();
  }
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, edge: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, width = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

/** The knobs as bars from a middle line: orange above (positive), blue below (negative). */
export function drawKnobs(canvas: HTMLCanvasElement, values: readonly number[], scale: number): void {
  const { ctx, w, h } = fit(canvas);
  const mid = h / 2;
  const gap = 2;
  const bw = (w - gap * (values.length - 1)) / values.length;
  ctx.fillStyle = cssVar("--line");
  ctx.fillRect(0, mid - 0.5, w, 1);
  values.forEach((v, i) => {
    const len = Math.max(1, (Math.min(1, Math.abs(v) / scale) * (h / 2 - 2)));
    ctx.fillStyle = v >= 0 ? cssVar("--series-2") : cssVar("--series-1");
    ctx.fillRect(i * (bw + gap), v >= 0 ? mid - len : mid, bw, len);
  });
}

export const knobScale = (net: Net) => Math.max(...knobs(net).map(Math.abs));

/** The mistake score over the training rounds, as a line falling towards zero. */
export function drawCurve(canvas: HTMLCanvasElement, history: readonly number[], total: number, max: number): void {
  const { ctx, w, h } = fit(canvas);
  ctx.fillStyle = cssVar("--line");
  ctx.fillRect(0, h - 1, w, 1);
  if (history.length < 2) return;
  ctx.strokeStyle = cssVar("--accent");
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  history.forEach((v, i) => {
    const x = (i / (total - 1)) * w;
    const y = 4 + (1 - Math.min(1, v / max)) * (h - 8);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}
