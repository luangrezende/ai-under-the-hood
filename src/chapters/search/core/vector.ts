// Plain vector math. An embedding is just a list of numbers, so this is all we need to compare two of them.

export type Vec = ArrayLike<number>;

export function dot(a: Vec, b: Vec): number {
  if (a.length !== b.length) throw new Error(`length mismatch: ${a.length} vs ${b.length}`);
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

export function norm(a: Vec): number {
  return Math.sqrt(dot(a, a));
}

export function normalize(a: Vec): number[] {
  const n = norm(a);
  if (n === 0) return Array.from(a);
  return Array.from(a, (x) => x / n);
}

/** Cosine similarity: 1 = same direction (same meaning), 0 = unrelated, -1 = opposite. */
export function cosine(a: Vec, b: Vec): number {
  const n = norm(a) * norm(b);
  return n === 0 ? 0 : dot(a, b) / n;
}
