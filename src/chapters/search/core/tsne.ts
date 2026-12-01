// t-SNE draws a 2D map where sentences that are close in the 384-dimensional space stay close on screen.
// Unlike PCA it does not keep global distances, only "who is near whom", which is what we want to see.
// Exact O(nÂ²) version: fine for the ~100 sentences of this chapter.

import { dot } from "./vector.ts";

export type Point = [number, number];

export interface TsneOptions {
  perplexity?: number;
  iterations?: number;
  learningRate?: number;
  seed?: number;
}

/** Small deterministic PRNG (mulberry32), so the map is identical on every load. */
export function prng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function squaredDistance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return s;
}

/**
 * Turns distances from one point into probabilities "j is my neighbour", tuning the width (beta)
 * so the distribution has the requested perplexity (roughly, the number of neighbours that matter).
 */
export function neighbourProbabilities(distances: readonly number[], perplexity: number, self = -1): number[] {
  const target = Math.log(perplexity);
  let beta = 1;
  let lo = 0;
  let hi = Infinity;
  let p: number[] = [];
  for (let step = 0; step < 64; step++) {
    p = distances.map((d, j) => (j === self ? 0 : Math.exp(-d * beta)));
    const sum = p.reduce((a, b) => a + b, 0) || 1e-12;
    let entropy = 0;
    for (let j = 0; j < p.length; j++) {
      p[j] /= sum;
      if (p[j] > 1e-12) entropy -= p[j] * Math.log(p[j]);
    }
    if (Math.abs(entropy - target) < 1e-5) break;
    if (entropy > target) {
      lo = beta;
      beta = hi === Infinity ? beta * 2 : (beta + hi) / 2;
    } else {
      hi = beta;
      beta = (beta + lo) / 2;
    }
  }
  return p;
}

export function tsne(vectors: readonly ArrayLike<number>[], options: TsneOptions = {}): Point[] {
  const n = vectors.length;
  const perplexity = Math.min(options.perplexity ?? 12, (n - 1) / 3);
  const iterations = options.iterations ?? 1000;
  const lr = options.learningRate ?? 10;
  const random = prng(options.seed ?? 7);

  // Symmetric affinities P.
  const cond = vectors.map((v, i) => neighbourProbabilities(vectors.map((w) => squaredDistance(v, w)), perplexity, i));
  const P = cond.map((row, i) => row.map((_, j) => Math.max((cond[i][j] + cond[j][i]) / (2 * n), 1e-12)));

  const Y: Point[] = Array.from({ length: n }, () => [(random() - 0.5) * 1e-2, (random() - 0.5) * 1e-2]);
  const velocity: Point[] = Y.map(() => [0, 0]);
  const gains: Point[] = Y.map(() => [1, 1]);
  const num = Array.from({ length: n }, () => new Array<number>(n).fill(0));

  for (let it = 0; it < iterations; it++) {
    const exaggeration = it < 250 ? 12 : 1;
    const momentum = it < 250 ? 0.5 : 0.8;

    let sumQ = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const q = 1 / (1 + (Y[i][0] - Y[j][0]) ** 2 + (Y[i][1] - Y[j][1]) ** 2);
        num[i][j] = num[j][i] = q;
        sumQ += 2 * q;
      }
    }

    // All gradients first, then move: updating Y in place would skew the forces for the points after it.
    const grad: Point[] = Y.map((yi, i) => {
      let gx = 0;
      let gy = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const force = (exaggeration * P[i][j] - num[i][j] / sumQ) * num[i][j];
        gx += 4 * force * (yi[0] - Y[j][0]);
        gy += 4 * force * (yi[1] - Y[j][1]);
      }
      return [gx, gy];
    });
    for (let i = 0; i < n; i++) {
      const g = grad[i];
      for (let k = 0; k < 2; k++) {
        gains[i][k] = Math.sign(g[k]) !== Math.sign(velocity[i][k]) ? gains[i][k] + 0.2 : Math.max(gains[i][k] * 0.8, 0.01);
        velocity[i][k] = momentum * velocity[i][k] - lr * gains[i][k] * g[k];
        Y[i][k] += velocity[i][k];
      }
    }
  }

  // Center on the origin.
  const cx = Y.reduce((s, p) => s + p[0], 0) / n;
  const cy = Y.reduce((s, p) => s + p[1], 0) / n;
  return Y.map(([x, y]) => [x - cx, y - cy]);
}

/**
 * Places a new point (the query) on an existing map without moving the others:
 * starts at the average of its likely neighbours and follows the t-SNE gradient for that one point.
 * Returns every step, so the screen can animate the query settling into place.
 */
export function placeOnMap(
  vector: ArrayLike<number>,
  vectors: readonly ArrayLike<number>[],
  map: readonly Point[],
  options: { perplexity?: number; steps?: number; learningRate?: number } = {},
): Point[] {
  const perplexity = Math.min(options.perplexity ?? 12, (vectors.length - 1) / 3);
  const p = neighbourProbabilities(vectors.map((w) => squaredDistance(vector, w)), perplexity);
  let y: Point = [dot(p, map.map((m) => m[0])), dot(p, map.map((m) => m[1]))];
  const path: Point[] = [[...y]];
  const lr = options.learningRate ?? 2;
  for (let step = 0; step < (options.steps ?? 120); step++) {
    const num = map.map((m) => 1 / (1 + (y[0] - m[0]) ** 2 + (y[1] - m[1]) ** 2));
    const sum = num.reduce((a, b) => a + b, 0);
    let gx = 0;
    let gy = 0;
    for (let j = 0; j < map.length; j++) {
      const force = (p[j] - num[j] / sum) * num[j];
      gx += 4 * force * (y[0] - map[j][0]);
      gy += 4 * force * (y[1] - map[j][1]);
    }
    y = [y[0] - lr * gx, y[1] - lr * gy];
    path.push([...y]);
  }
  return path;
}
