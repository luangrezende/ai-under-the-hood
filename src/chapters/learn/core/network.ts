// A tiny neural network written by hand: 2 inputs (x, y) → hidden neurons (tanh) → 1 output (sigmoid), trained by
// gradient descent on binary cross-entropy. Small enough to train live, big enough to draw curved borders.

import { gaussian } from "../../../shared/random.ts";

export interface Example {
  readonly x: number;
  readonly y: number;
  /** 1 or 0: which of the two colours this dot is. */
  readonly label: number;
}

export interface Net {
  readonly hidden: number;
  /** hidden × 2 input weights, row by row. */
  readonly w1: Float64Array;
  readonly b1: Float64Array;
  readonly w2: Float64Array;
  b2: number;
}

export function createNet(hidden: number, random: () => number): Net {
  const w1 = new Float64Array(hidden * 2).map(() => gaussian(random) * 1.0);
  const b1 = new Float64Array(hidden).map(() => gaussian(random) * 0.5);
  const w2 = new Float64Array(hidden).map(() => gaussian(random) * 1.0);
  return { hidden, w1, b1, w2, b2: 0 };
}

export function cloneNet(net: Net): Net {
  return { hidden: net.hidden, w1: net.w1.slice(), b1: net.b1.slice(), w2: net.w2.slice(), b2: net.b2 };
}

/** Every number the network can adjust, in a fixed order: the "knobs". */
export function knobs(net: Net): number[] {
  return [...net.w1, ...net.b1, ...net.w2, net.b2];
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Chance (0 to 1) that the point (x, y) belongs to colour 1. */
export function predict(net: Net, x: number, y: number): number {
  let z = net.b2;
  for (let j = 0; j < net.hidden; j++) z += net.w2[j] * Math.tanh(net.w1[2 * j] * x + net.w1[2 * j + 1] * y + net.b1[j]);
  return sigmoid(z);
}

/** Mistake for one example: small when the network is confident and right, large when confident and wrong. */
export function exampleLoss(net: Net, e: Example): number {
  const p = Math.min(1 - 1e-9, Math.max(1e-9, predict(net, e.x, e.y)));
  return e.label === 1 ? -Math.log(p) : -Math.log(1 - p);
}

export function loss(net: Net, data: readonly Example[]): number {
  return data.reduce((s, e) => s + exampleLoss(net, e), 0) / data.length;
}

export function correct(net: Net, data: readonly Example[]): number {
  return data.filter((e) => (predict(net, e.x, e.y) >= 0.5 ? 1 : 0) === e.label).length;
}

/** One step of gradient descent over all examples (backpropagation by hand). Returns the loss before the step. */
export function trainStep(net: Net, data: readonly Example[], rate: number): number {
  const H = net.hidden;
  const gw1 = new Float64Array(H * 2);
  const gb1 = new Float64Array(H);
  const gw2 = new Float64Array(H);
  let gb2 = 0;
  let total = 0;
  const a = new Float64Array(H);
  for (const e of data) {
    let z = net.b2;
    for (let j = 0; j < H; j++) {
      a[j] = Math.tanh(net.w1[2 * j] * e.x + net.w1[2 * j + 1] * e.y + net.b1[j]);
      z += net.w2[j] * a[j];
    }
    const p = sigmoid(z);
    total += e.label === 1 ? -Math.log(Math.max(p, 1e-9)) : -Math.log(Math.max(1 - p, 1e-9));
    // With sigmoid + cross-entropy, the error signal at the output is simply p - label.
    const dz = p - e.label;
    gb2 += dz;
    for (let j = 0; j < H; j++) {
      gw2[j] += dz * a[j];
      const da = dz * net.w2[j] * (1 - a[j] * a[j]);
      gw1[2 * j] += da * e.x;
      gw1[2 * j + 1] += da * e.y;
      gb1[j] += da;
    }
  }
  const k = rate / data.length;
  for (let i = 0; i < H * 2; i++) net.w1[i] -= k * gw1[i];
  for (let j = 0; j < H; j++) {
    net.b1[j] -= k * gb1[j];
    net.w2[j] -= k * gw2[j];
  }
  net.b2 -= k * gb2;
  return total / data.length;
}

export type Shape = "circle" | "moons" | "corners";

/** Two colours of dots in the square [-1, 1]², arranged so that no straight line separates them. */
export function makeData(shape: Shape, perClass: number, random: () => number): Example[] {
  const out: Example[] = [];
  const jitter = () => gaussian(random) * 0.05;
  for (let i = 0; i < perClass; i++) {
    if (shape === "circle") {
      const a1 = random() * Math.PI * 2;
      const r1 = Math.sqrt(random()) * 0.42;
      out.push({ x: r1 * Math.cos(a1), y: r1 * Math.sin(a1), label: 1 });
      const a0 = random() * Math.PI * 2;
      const r0 = 0.62 + random() * 0.3;
      out.push({ x: r0 * Math.cos(a0), y: r0 * Math.sin(a0), label: 0 });
    } else if (shape === "moons") {
      const t1 = random() * Math.PI;
      out.push({ x: 0.55 * Math.cos(t1) - 0.25 + jitter(), y: 0.55 * Math.sin(t1) - 0.15 + jitter(), label: 1 });
      const t0 = random() * Math.PI;
      out.push({ x: 0.55 - 0.55 * Math.cos(t0) - 0.05 + jitter(), y: 0.15 - 0.55 * Math.sin(t0) + jitter(), label: 0 });
    } else {
      // Opposite corners share a colour.
      const sx = random() < 0.5 ? -1 : 1;
      const sy = random() < 0.5 ? -1 : 1;
      const px = sx * (0.12 + random() * 0.78);
      const py = sy * (0.12 + random() * 0.78);
      out.push({ x: px, y: py, label: sx === sy ? 1 : 0 });
      const qx = -sx * (0.12 + random() * 0.78);
      const qy = sy * (0.12 + random() * 0.78);
      out.push({ x: qx, y: qy, label: -sx === sy ? 1 : 0 });
    }
  }
  return out;
}
