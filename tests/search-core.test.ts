import { describe, expect, it } from "vitest";
import { cosine, dot, normalize } from "../src/chapters/search/core/vector.ts";
import { buildBm25, idf, scoreBm25, tokenize } from "../src/chapters/search/core/bm25.ts";
import { rank, rankBySimilarity } from "../src/chapters/search/core/rank.ts";
import { pca2, project } from "../src/chapters/search/core/pca.ts";
import { neighbourProbabilities, placeOnMap, prng, tsne } from "../src/chapters/search/core/tsne.ts";
import { buildRagPrompt } from "../src/chapters/search/core/rag.ts";

describe("vector", () => {
  it("cosine is 1 for the same direction, 0 for orthogonal, -1 for opposite", () => {
    expect(cosine([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
    expect(cosine([1, 0], [0, 5])).toBeCloseTo(0);
    expect(cosine([1, 1], [-1, -1])).toBeCloseTo(-1);
  });

  it("cosine of a zero vector is 0 instead of NaN", () => {
    expect(cosine([0, 0], [1, 1])).toBe(0);
  });

  it("normalize gives unit length", () => {
    const v = normalize([3, 4]);
    expect(dot(v, v)).toBeCloseTo(1);
  });

  it("dot rejects vectors of different sizes", () => {
    expect(() => dot([1], [1, 2])).toThrow();
  });
});

describe("bm25", () => {
  it("tokenize lowercases, strips accents and drops stopwords", () => {
    expect(tokenize("Como ECONOMIZAR dinheiro?")).toEqual(["economizar", "dinheiro"]);
    expect(tokenize("My car won't start")).toEqual(["car", "start"]);
    expect(tokenize("meu carro não pega numa manhã fria")).toEqual(["carro", "pega", "manha", "fria"]);
  });

  it("rare words weigh more than common ones", () => {
    const index = buildBm25(["cat dog", "cat bird", "cat fish"]);
    expect(idf(index, "fish")).toBeGreaterThan(idf(index, "cat"));
  });

  it("scores only documents that share a word, and reports which words matched", () => {
    const index = buildBm25(["the engine will not crank", "a car is red", "red car red car"]);
    const hits = scoreBm25(index, "red car");
    expect(hits[0].score).toBe(0);
    expect(hits[0].matched).toEqual([]);
    expect(hits[1].matched).toEqual(["red", "car"]);
    expect(hits[2].score).toBeGreaterThan(hits[1].score);
  });
});

describe("rank", () => {
  it("sorts best first and keeps the original index; ties keep document order", () => {
    expect(rank([0.1, 0.9, 0.9, 0.5]).map((r) => r.index)).toEqual([1, 2, 3, 0]);
  });

  it("rankBySimilarity puts the closest vector first", () => {
    const r = rankBySimilarity([1, 0], [[0, 1], [0.9, 0.1], [-1, 0]]);
    expect(r[0].index).toBe(1);
    expect(r[2].index).toBe(2);
  });
});

describe("pca", () => {
  it("finds the axis with the most spread first", () => {
    const pts = Array.from({ length: 50 }, (_, i) => [i, (i % 2) * 0.1, 0]);
    const p = pca2(pts);
    expect(Math.abs(p.axes[0][0])).toBeCloseTo(1, 3);
    expect(p.explained[0]).toBeGreaterThan(0.99);
    expect(project(p, pts[10])[0]).toBeCloseTo(p.points[10][0]);
  });
});

describe("tsne", () => {
  const random = prng(1);
  // Three well separated clouds in 10 dimensions.
  const cloud = (center: number) =>
    Array.from({ length: 10 }, () => Array.from({ length: 10 }, (_, d) => (d === center ? 5 : 0) + random() * 0.3));
  const vectors = [...cloud(0), ...cloud(1), ...cloud(2)];
  const group = (i: number) => Math.floor(i / 10);

  it("neighbour probabilities sum to 1, ignore the point itself and reach the perplexity", () => {
    const p = neighbourProbabilities([0, 1, 1, 4, 9, 9], 3, 0);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(p[0]).toBe(0);
    const entropy = -p.filter((x) => x > 0).reduce((s, x) => s + x * Math.log(x), 0);
    expect(Math.exp(entropy)).toBeCloseTo(3, 2);
  });

  it("is deterministic for a seed", () => {
    expect(tsne(vectors, { iterations: 300 })).toEqual(tsne(vectors, { iterations: 300 }));
  });

  it("keeps each cloud together on the map", () => {
    const map = tsne(vectors, { iterations: 500 });
    map.forEach((a, i) => {
      let best = -1;
      let bestD = Infinity;
      map.forEach((b, j) => {
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (i !== j && d < bestD) [best, bestD] = [j, d];
      });
      expect(group(best)).toBe(group(i));
    });
  });

  it("places a new point inside the cloud it belongs to", () => {
    const map = tsne(vectors, { iterations: 500 });
    const query = Array.from({ length: 10 }, (_, d) => (d === 2 ? 5 : 0) + 0.15);
    const path = placeOnMap(query, vectors, map);
    const [x, y] = path[path.length - 1];
    const nearest = map.map((m, j) => ({ j, d: Math.hypot(m[0] - x, m[1] - y) })).sort((a, b) => a.d - b.d)[0];
    expect(group(nearest.j)).toBe(2);
    expect(path.length).toBeGreaterThan(1);
  });
});

describe("rag", () => {
  it("numbers the passages and puts the question after the context", () => {
    const prompt = buildRagPrompt("  why?  ", ["first", "second"], "en");
    expect(prompt).toContain("[1] first\n[2] second");
    expect(prompt.indexOf("Context:")).toBeLessThan(prompt.indexOf("Question: why?"));
    expect(buildRagPrompt("por quê?", ["a"], "pt")).toContain("Pergunta: por quê?");
  });
});
