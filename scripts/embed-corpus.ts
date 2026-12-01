// Turns every sentence of the search corpus (and the preset queries) into a vector, once, ahead of time.
// The browser then only has to embed what the visitor types.
// Run: npm run embed

import { writeFileSync } from "node:fs";
import { pipeline } from "@huggingface/transformers";
import corpus from "../src/chapters/search/data/corpus.json" with { type: "json" };
import presets from "../src/chapters/search/data/presets.json" with { type: "json" };
import { EMBEDDING, VECTOR_DECIMALS } from "../src/chapters/search/config.ts";

const out = new URL("../src/chapters/search/data/embeddings.json", import.meta.url);

const extractor = await pipeline("feature-extraction", EMBEDDING.model, { dtype: EMBEDDING.dtype });

async function embed(texts: string[]): Promise<number[][]> {
  const tensor = await extractor(texts, { pooling: EMBEDDING.pooling, normalize: EMBEDDING.normalize });
  const factor = 10 ** VECTOR_DECIMALS;
  return (tensor.tolist() as number[][]).map((v) => v.map((x) => Math.round(x * factor) / factor));
}

/** The pieces the model actually reads, with their vocabulary ids (special start/end tokens left out). */
function tokens(text: string): { piece: string; id: number }[] {
  const pieces: string[] = extractor.tokenizer.tokenize(text);
  const ids: number[] = extractor.tokenizer.encode(text).slice(1, -1);
  return pieces.map((piece, i) => ({ piece, id: ids[i] }));
}

const started = performance.now();
const result = {
  model: EMBEDDING.model,
  dtype: EMBEDDING.dtype,
  vocabSize: (extractor.model.config as unknown as { vocab_size: number }).vocab_size,
  docs: {
    en: await embed(corpus.docs.map((d) => d.en)),
    pt: await embed(corpus.docs.map((d) => d.pt)),
  },
  presets: {
    en: await embed(presets.map((p) => p.en)),
    pt: await embed(presets.map((p) => p.pt)),
  },
  presetTokens: {
    en: presets.map((p) => tokens(p.en)),
    pt: presets.map((p) => tokens(p.pt)),
  },
};

writeFileSync(out, JSON.stringify(result));
const dims = result.docs.en[0].length;
console.log(
  `${corpus.docs.length} docs x 2 languages + ${presets.length} presets, ${dims} dims, ` +
    `${((performance.now() - started) / 1000).toFixed(1)} s -> ${out.pathname}`,
);
