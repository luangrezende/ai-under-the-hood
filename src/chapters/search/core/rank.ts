import { cosine, type Vec } from "./vector.ts";

export interface Ranked {
  readonly index: number;
  readonly score: number;
}

/** Sort scores from best to worst, keeping the original position of each document. */
export function rank(scores: readonly number[]): Ranked[] {
  return scores.map((score, index) => ({ index, score })).sort((a, b) => b.score - a.score || a.index - b.index);
}

export function rankBySimilarity(query: Vec, docs: readonly Vec[]): Ranked[] {
  return rank(docs.map((d) => cosine(query, d)));
}
