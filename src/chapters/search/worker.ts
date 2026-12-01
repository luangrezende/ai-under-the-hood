// Runs the embedding model off the main thread, so the page stays smooth while it downloads and thinks.

import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import { EMBEDDING } from "./config.ts";

export type WorkerRequest = { type: "load" } | { type: "embed"; id: number; text: string };

export type WorkerResponse =
  | { type: "progress"; loaded: number; total: number }
  | { type: "ready" }
  | { type: "error"; message: string }
  | {
      type: "embedding";
      id: number;
      vector: number[];
      tokens: { piece: string; id: number }[];
      ms: number;
    };

let extractor: Promise<FeatureExtractionPipeline> | null = null;
const files = new Map<string, { loaded: number; total: number }>();

const post = (msg: WorkerResponse) => self.postMessage(msg);

function load(): Promise<FeatureExtractionPipeline> {
  extractor ??= pipeline("feature-extraction", EMBEDDING.model, {
    dtype: EMBEDDING.dtype,
    progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status !== "progress" || !p.file || !p.total) return;
      files.set(p.file, { loaded: p.loaded ?? 0, total: p.total });
      let loaded = 0;
      let total = 0;
      for (const f of files.values()) {
        loaded += f.loaded;
        total += f.total;
      }
      post({ type: "progress", loaded, total });
    },
  }) as Promise<FeatureExtractionPipeline>;
  return extractor;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    const model = await load();
    if (msg.type === "load") {
      post({ type: "ready" });
      return;
    }
    const started = performance.now();
    const output = await model(msg.text, { pooling: EMBEDDING.pooling, normalize: EMBEDDING.normalize });
    const ms = performance.now() - started;
    const pieces: string[] = model.tokenizer.tokenize(msg.text);
    const ids: number[] = model.tokenizer.encode(msg.text).slice(1, -1);
    post({
      type: "embedding",
      id: msg.id,
      vector: Array.from(output.data as Float32Array),
      tokens: pieces.map((piece, i) => ({ piece, id: ids[i] })),
      ms,
    });
  } catch (error) {
    extractor = null;
    post({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
};
