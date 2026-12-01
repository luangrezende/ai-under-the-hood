// Prints keyword vs meaning results for every preset query, plus how well the 2D maps keep the topics apart.
// These are the numbers quoted in the README and the article. Run: npm run report

import corpus from "../src/chapters/search/data/corpus.json" with { type: "json" };
import presets from "../src/chapters/search/data/presets.json" with { type: "json" };
import embeddings from "../src/chapters/search/data/embeddings.json" with { type: "json" };
import { buildBm25, scoreBm25 } from "../src/chapters/search/core/bm25.ts";
import { rank, rankBySimilarity } from "../src/chapters/search/core/rank.ts";
import { pca2 } from "../src/chapters/search/core/pca.ts";
import { placeOnMap, tsne, type Point } from "../src/chapters/search/core/tsne.ts";
import { cosine } from "../src/chapters/search/core/vector.ts";

type Lang = "en" | "pt";
const TOP = 3;
const topicOf = corpus.docs.map((d) => d.topic);

/** Share of sentences whose nearest neighbour (by the given distance) has the same topic. */
function sameTopicNeighbour(n: number, dist: (a: number, b: number) => number): number {
  let hits = 0;
  for (let a = 0; a < n; a++) {
    let best = -1;
    let bestD = Infinity;
    for (let b = 0; b < n; b++) {
      if (a === b) continue;
      const d = dist(a, b);
      if (d < bestD) [best, bestD] = [b, d];
    }
    if (topicOf[best] === topicOf[a]) hits++;
  }
  return hits / n;
}

const flat = (pts: Point[]) => (a: number, b: number) => Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
const pct = (x: number) => `${(x * 100).toFixed(0)}%`;

for (const lang of ["en", "pt"] as Lang[]) {
  const texts = corpus.docs.map((d) => d[lang]);
  const vectors = embeddings.docs[lang];
  const bm25 = buildBm25(texts);
  console.log(`\n================ corpus: ${lang} ================`);

  const started = performance.now();
  const map = tsne(vectors);
  const tsneMs = performance.now() - started;

  presets.forEach((preset, i) => {
    const query = preset[lang];
    const keyword = rank(scoreBm25(bm25, query).map((h) => h.score)).filter((r) => r.score > 0);
    const meaning = rankBySimilarity(embeddings.presets[lang][i], vectors);
    const list = (l: { index: number; score: number }[], digits: number) =>
      l.length === 0
        ? "(no word in common)"
        : l
            .slice(0, TOP)
            .map((r) => `${corpus.docs[r.index].id} (${r.score.toFixed(digits)})`)
            .join(", ");
    const path = placeOnMap(embeddings.presets[lang][i], vectors, map);
    const [qx, qy] = path[path.length - 1];
    const nearestOnMap = map
      .map((m, j) => ({ j, d: Math.hypot(m[0] - qx, m[1] - qy) }))
      .sort((a, b) => a.d - b.d)[0].j;
    console.log(`\n"${query}"  [${preset.id}]`);
    console.log(`  keyword: ${list(keyword, 2)}`);
    console.log(`  meaning: ${list(meaning, 3)}`);
    console.log(`  map: query lands next to ${corpus.docs[nearestOnMap].id}`);
  });

  const p = pca2(vectors);
  const full = sameTopicNeighbour(vectors.length, (a, b) => 1 - cosine(vectors[a], vectors[b]));
  console.log(
    `\nNearest neighbour has the same topic: ${pct(full)} in 384D, ` +
      `${pct(sameTopicNeighbour(vectors.length, flat(p.points)))} on the PCA map ` +
      `(keeps ${pct(p.explained[0] + p.explained[1])} of the variation), ` +
      `${pct(sameTopicNeighbour(vectors.length, flat(map)))} on the t-SNE map (${tsneMs.toFixed(0)} ms).`,
  );
}
