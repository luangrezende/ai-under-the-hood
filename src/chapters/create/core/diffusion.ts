// Image generation by removing noise (diffusion), written by hand. A real model trains a neural network to guess the
// clean picture under the noise. With only a dozen pictures we can compute that best guess exactly: an average of
// the pictures, each weighted by how well it explains the noisy image. The sampling loop around it is the real one.

import { gaussian } from "../../../shared/random.ts";

export interface Picture {
  readonly label: string;
  /** RGB values in [-1, 1], row by row. */
  readonly pixels: Float32Array;
}

/**
 * How much of the picture is left at step t of T (1 = clean, ~0 = pure noise), with a cosine schedule,
 * which spends more steps on the low-noise end where the details appear.
 */
export function signalLeft(t: number, T: number): number {
  const s = 0.008;
  const f = (x: number) => Math.cos(((x / T + s) / (1 + s)) * (Math.PI / 2)) ** 2;
  return Math.min(1, Math.max(1e-4, f(t) / f(0)));
}

export function noiseImage(length: number, random: () => number): Float32Array {
  return Float32Array.from({ length }, () => gaussian(random));
}

/** The picture after training-style corruption: some of it kept, the rest replaced by noise. */
export function addNoise(x0: Float32Array, kept: number, noise: Float32Array): Float32Array {
  const a = Math.sqrt(kept);
  const b = Math.sqrt(1 - kept);
  return x0.map((v, i) => a * v + b * noise[i]);
}

/** The best guess of the clean picture behind `x` (posterior mean over the known pictures), and each one's weight. */
export function bestGuess(x: Float32Array, kept: number, pictures: readonly Picture[]): { guess: Float32Array; weights: number[] } {
  const a = Math.sqrt(kept);
  const variance = 1 - kept;
  const logs = pictures.map((p) => {
    let d = 0;
    for (let i = 0; i < x.length; i++) {
      const e = x[i] - a * p.pixels[i];
      d += e * e;
    }
    return -d / (2 * variance);
  });
  const max = Math.max(...logs);
  const raw = logs.map((l) => Math.exp(l - max));
  const total = raw.reduce((s, w) => s + w, 0);
  const weights = raw.map((w) => w / total);
  const guess = new Float32Array(x.length);
  pictures.forEach((p, k) => {
    if (weights[k] < 1e-6) return;
    for (let i = 0; i < x.length; i++) guess[i] += weights[k] * p.pixels[i];
  });
  return { guess, weights };
}

export interface Frame {
  /** The image at this step. */
  readonly x: Float32Array;
  /** What the model believes is under the noise at this step. */
  readonly guess: Float32Array;
  readonly weights: number[];
}

/** From pure noise to a picture in `steps` small steps (deterministic DDIM sampling). */
export function generate(noise: Float32Array, pictures: readonly Picture[], steps: number): Frame[] {
  let x = noise;
  const frames: Frame[] = [];
  for (let t = steps; t >= 1; t--) {
    const kept = signalLeft(t, steps);
    const { guess, weights } = bestGuess(x, kept, pictures);
    frames.push({ x, guess, weights });
    // The noise this guess implies, then the same picture-plus-noise mix one step cleaner.
    const a = Math.sqrt(kept);
    const b = Math.sqrt(1 - kept);
    const nextKept = t === 1 ? 1 : signalLeft(t - 1, steps);
    const na = Math.sqrt(nextKept);
    const nb = Math.sqrt(1 - nextKept);
    x = x.map((v, i) => na * guess[i] + nb * ((v - a * guess[i]) / b));
  }
  frames.push({ x, guess: x, weights: frames[frames.length - 1].weights });
  return frames;
}

/** Index of the known picture closest to an image. */
export function closest(x: Float32Array, pictures: readonly Picture[]): number {
  let best = 0;
  let bestD = Infinity;
  pictures.forEach((p, k) => {
    let d = 0;
    for (let i = 0; i < x.length; i++) d += (x[i] - p.pixels[i]) ** 2;
    if (d < bestD) [best, bestD] = [k, d];
  });
  return best;
}
