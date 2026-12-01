import type { WorkerRequest, WorkerResponse } from "./worker.ts";

export type ModelState =
  | { kind: "idle" }
  | { kind: "loading"; loaded: number; total: number }
  | { kind: "ready" }
  | { kind: "error"; message: string };

export interface Embedding {
  vector: number[];
  tokens: { piece: string; id: number }[];
  ms: number;
}

type Listener = (state: ModelState) => void;

/** Talks to the worker. One instance for the whole app, so the model is downloaded once per visit. */
class EmbeddingModel {
  private worker: Worker | null = null;
  private state: ModelState = { kind: "idle" };
  private listeners = new Set<Listener>();
  private nextId = 1;
  private pending = new Map<number, { resolve: (e: Embedding) => void; reject: (e: Error) => void }>();

  get current(): ModelState {
    return this.state;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  private set(state: ModelState) {
    this.state = state;
    for (const fn of this.listeners) fn(state);
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      switch (msg.type) {
        case "progress":
          if (this.state.kind !== "ready") this.set({ kind: "loading", loaded: msg.loaded, total: msg.total });
          break;
        case "ready":
          this.set({ kind: "ready" });
          break;
        case "embedding": {
          this.set({ kind: "ready" });
          const p = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          p?.resolve({ vector: msg.vector, tokens: msg.tokens, ms: msg.ms });
          break;
        }
        case "error":
          this.set({ kind: "error", message: msg.message });
          for (const p of this.pending.values()) p.reject(new Error(msg.message));
          this.pending.clear();
          break;
      }
    };
    this.worker = worker;
    return worker;
  }

  load(): void {
    if (this.state.kind === "ready" || this.state.kind === "loading") return;
    this.set({ kind: "loading", loaded: 0, total: 0 });
    this.ensureWorker().postMessage({ type: "load" } satisfies WorkerRequest);
  }

  embed(text: string): Promise<Embedding> {
    this.load();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ensureWorker().postMessage({ type: "embed", id, text } satisfies WorkerRequest);
    });
  }
}

export const model = new EmbeddingModel();
