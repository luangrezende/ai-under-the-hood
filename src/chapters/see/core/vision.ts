// How a picture becomes an answer, written by hand: pixels → small sliding windows (convolution) → keep the strongest
// response per block (max pooling) → a weighted vote (softmax classifier) trained on computer-drawn shapes.
// Real vision models stack dozens of these layers and learn their windows; ours has one layer of four fixed windows.

export const GRID = 28;
/** Every drawing is scaled to fit this box, centred, so size and position stop mattering. */
const BOX = 20;
export const POOL = 4;
export const POOLED = GRID / POOL;

export const SHAPES = ["circle", "square", "triangle"] as const;
export type Shape = (typeof SHAPES)[number];
export type Point = readonly [number, number];

// ---------- drawing ----------

/** Scales strokes (any coordinates) into the centred box, keeping their proportions. */
export function fitPaths(paths: readonly (readonly Point[])[]): Point[][] {
  const all = paths.flat();
  if (all.length === 0) return [];
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const side = Math.max(maxX - minX, maxY - minY) || 1;
  const k = BOX / side;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return paths.map((path) => path.map(([x, y]) => [GRID / 2 + (x - cx) * k, GRID / 2 + (y - cy) * k] as Point));
}

function segmentDistance(px: number, py: number, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / len));
  return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
}

/** Paints strokes as ink on the grid (0 = empty, 1 = ink), with soft edges; `half` is half the pen width. */
export function rasterize(paths: readonly (readonly Point[])[], half = 1): Float32Array {
  const img = new Float32Array(GRID * GRID);
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      let d = Infinity;
      for (const path of paths) {
        if (path.length === 1) d = Math.min(d, segmentDistance(x + 0.5, y + 0.5, path[0], path[0]));
        for (let i = 1; i < path.length; i++) d = Math.min(d, segmentDistance(x + 0.5, y + 0.5, path[i - 1], path[i]));
      }
      img[y * GRID + x] = Math.max(0, Math.min(1, half + 0.5 - d));
    }
  }
  return img;
}

/** The outline of a shape as one closed path, with a random tilt, stretch and hand-drawn wobble. */
export function outline(shape: Shape | "star", random: () => number): Point[] {
  const turn = (random() - 0.5) * 0.9;
  const stretch = 0.75 + random() * 0.5;
  const wobble = () => (random() - 0.5) * 0.25;
  let corners: Point[];
  if (shape === "circle") {
    const phase = random() * Math.PI * 2;
    const bump = random() * 0.12;
    corners = Array.from({ length: 40 }, (_, k) => {
      const a = (k / 40) * Math.PI * 2;
      const r = 1 + bump * Math.sin(3 * a + phase);
      return [r * Math.cos(a), r * Math.sin(a)] as Point;
    });
  } else {
    const [n, start, radii] =
      shape === "square" ? [4, Math.PI / 4, [1]] : shape === "triangle" ? [3, -Math.PI / 2, [1]] : [10, -Math.PI / 2, [1, 0.45]];
    corners = Array.from({ length: n }, (_, k) => {
      const a = start + (k / n) * Math.PI * 2;
      const r = radii[k % radii.length] * (1 + wobble());
      return [r * Math.cos(a), r * Math.sin(a)] as Point;
    });
  }
  const placed = corners.map(([x, y]) => {
    const sx = x * stretch;
    return [sx * Math.cos(turn) - y * Math.sin(turn), sx * Math.sin(turn) + y * Math.cos(turn)] as Point;
  });
  // Hands rarely close a shape exactly: sometimes the stroke stops a little short.
  const last = placed[placed.length - 1];
  const end = random() < 0.3 ? 0.75 + random() * 0.2 : 1;
  return [...placed, [last[0] + (placed[0][0] - last[0]) * end, last[1] + (placed[0][1] - last[1]) * end]];
}

/** A computer-drawn example of a shape, ready for the model. */
export function drawShape(shape: Shape | "star", random: () => number): Float32Array {
  return rasterize(fitPaths([outline(shape, random)]), 0.8 + random() * 0.4);
}

// ---------- seeing ----------

export interface Kernel {
  readonly id: "vertical" | "horizontal" | "down" | "up";
  /** 3×3 weights, row by row: +2 along the stroke it looks for, -1 beside it. */
  readonly weights: readonly number[];
}

export const KERNELS: readonly Kernel[] = [
  { id: "vertical", weights: [-1, 2, -1, -1, 2, -1, -1, 2, -1] },
  { id: "horizontal", weights: [-1, -1, -1, 2, 2, 2, -1, -1, -1] },
  { id: "down", weights: [2, -1, -1, -1, 2, -1, -1, -1, 2] },
  { id: "up", weights: [-1, -1, 2, -1, 2, -1, 2, -1, -1] },
];

/** The value one window position gives: multiply the 3×3 pixels by the weights, add up, keep 0..1. */
export function windowAt(img: Float32Array, kernel: Kernel, x: number, y: number): number {
  let sum = 0;
  for (let ky = -1; ky <= 1; ky++) {
    for (let kx = -1; kx <= 1; kx++) {
      const ix = x + kx;
      const iy = y + ky;
      if (ix < 0 || iy < 0 || ix >= GRID || iy >= GRID) continue;
      sum += img[iy * GRID + ix] * kernel.weights[(ky + 1) * 3 + kx + 1];
    }
  }
  return Math.max(0, Math.min(1, sum / 3));
}

/** Slides the window over every pixel: a map of where this kind of stroke is. */
export function convolve(img: Float32Array, kernel: Kernel): Float32Array {
  const out = new Float32Array(GRID * GRID);
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) out[y * GRID + x] = windowAt(img, kernel, x, y);
  return out;
}

/** Keeps the strongest value of each POOL×POOL block. */
export function pool(map: Float32Array): Float32Array {
  const out = new Float32Array(POOLED * POOLED);
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const i = Math.floor(y / POOL) * POOLED + Math.floor(x / POOL);
      out[i] = Math.max(out[i], map[y * GRID + x]);
    }
  }
  return out;
}

/** The clues the classifier votes with: the four pooled maps, one after the other. */
export function features(img: Float32Array): Float32Array {
  const out = new Float32Array(KERNELS.length * POOLED * POOLED);
  KERNELS.forEach((k, i) => out.set(pool(convolve(img, k)), i * POOLED * POOLED));
  return out;
}

// ---------- voting ----------

export interface Classifier {
  /** One weight per clue, per shape. */
  readonly weights: Float32Array[];
  readonly bias: number[];
}

export interface Example {
  readonly image: Float32Array;
  readonly features: Float32Array;
  readonly label: number;
}

export function makeExamples(perShape: number, random: () => number): Example[] {
  const out: Example[] = [];
  for (let i = 0; i < perShape; i++) {
    SHAPES.forEach((shape, label) => {
      const image = drawShape(shape, random);
      out.push({ image, features: features(image), label });
    });
  }
  return out;
}

/** Turns scores into chances that add up to 1. */
export function softmax(scores: number[]): number[] {
  const max = Math.max(...scores);
  const e = scores.map((s) => Math.exp(s - max));
  const total = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / total);
}

export function scores(model: Classifier, x: Float32Array): number[] {
  return model.weights.map((w, c) => {
    let s = model.bias[c];
    for (let i = 0; i < x.length; i++) s += w[i] * x[i];
    return s;
  });
}

export function chances(model: Classifier, x: Float32Array): number[] {
  return softmax(scores(model, x));
}

/** Gradient descent on the cross-entropy loss, all examples at once, starting from all-zero weights. */
export function train(examples: readonly Example[], rounds: number, rate: number): Classifier {
  const n = examples[0].features.length;
  const weights = SHAPES.map(() => new Float32Array(n));
  const bias = SHAPES.map(() => 0);
  const model = { weights, bias };
  for (let r = 0; r < rounds; r++) {
    const gw = SHAPES.map(() => new Float32Array(n));
    const gb = SHAPES.map(() => 0);
    for (const ex of examples) {
      const p = chances(model, ex.features);
      p.forEach((pc, c) => {
        const err = pc - (c === ex.label ? 1 : 0);
        gb[c] += err;
        for (let i = 0; i < n; i++) gw[c][i] += err * ex.features[i];
      });
    }
    const step = rate / examples.length;
    SHAPES.forEach((_, c) => {
      bias[c] -= step * gb[c];
      for (let i = 0; i < n; i++) weights[c][i] -= step * gw[c][i];
    });
  }
  return model;
}

export function best(p: number[]): number {
  return p.indexOf(Math.max(...p));
}

export function accuracy(model: Classifier, examples: readonly Example[]): number {
  return examples.filter((ex) => best(chances(model, ex.features)) === ex.label).length / examples.length;
}
