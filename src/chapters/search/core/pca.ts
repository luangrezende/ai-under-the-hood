// PCA squashes 384 numbers per sentence into 2, keeping the directions where the sentences differ the most.
// It is only for drawing. The ranking always uses all the dimensions.

import { dot } from "./vector.ts";

export interface Projection {
  readonly mean: number[];
  readonly axes: [number[], number[]];
  /** Share of the total variation each axis keeps (0..1). */
  readonly explained: [number, number];
  readonly points: [number, number][];
}

function center(v: ArrayLike<number>, mean: number[]): number[] {
  return Array.from(v, (x, i) => x - mean[i]);
}

function unit(v: number[]): number[] {
  const n = Math.sqrt(dot(v, v));
  return n === 0 ? v : v.map((x) => x / n);
}

/** Covariance times v, without building the d x d matrix: C v = Xᵀ (X v) / n. */
function covTimes(rows: number[][], v: number[]): number[] {
  const out = new Array<number>(v.length).fill(0);
  for (const row of rows) {
    const p = dot(row, v);
    for (let i = 0; i < row.length; i++) out[i] += row[i] * p;
  }
  return out.map((x) => x / rows.length);
}

function powerIteration(rows: number[][], orthogonalTo: number[][], iterations: number): number[] {
  const d = rows[0].length;
  // Deterministic start so the map looks the same on every load.
  let v = unit(Array.from({ length: d }, (_, i) => Math.sin(i * 12.9898 + orthogonalTo.length * 78.233)));
  for (let k = 0; k < iterations; k++) {
    let next = covTimes(rows, v);
    for (const axis of orthogonalTo) {
      const p = dot(next, axis);
      next = next.map((x, i) => x - p * axis[i]);
    }
    v = unit(next);
  }
  return v;
}

export function pca2(vectors: readonly ArrayLike<number>[], iterations = 300): Projection {
  if (vectors.length < 2) throw new Error("need at least two vectors");
  const d = vectors[0].length;
  const mean = new Array<number>(d).fill(0);
  for (const v of vectors) for (let i = 0; i < d; i++) mean[i] += v[i] / vectors.length;
  const rows = vectors.map((v) => center(v, mean));

  const a1 = powerIteration(rows, [], iterations);
  const a2 = powerIteration(rows, [a1], iterations);

  const total = rows.reduce((s, r) => s + dot(r, r), 0) / rows.length;
  const variance = (axis: number[]) => rows.reduce((s, r) => s + dot(r, axis) ** 2, 0) / rows.length;
  const explained: [number, number] = total === 0 ? [0, 0] : [variance(a1) / total, variance(a2) / total];

  return {
    mean,
    axes: [a1, a2],
    explained,
    points: rows.map((r) => [dot(r, a1), dot(r, a2)]),
  };
}

export function project(p: Projection, v: ArrayLike<number>): [number, number] {
  const c = center(v, p.mean);
  return [dot(c, p.axes[0]), dot(c, p.axes[1])];
}
