# AI Under the Hood

AI tools look like magic. This project opens them up one part at a time and shows what happens inside,
step by step, with real models running in your browser and code short enough to read in an afternoon.

**Try it:** https://luangrezende.github.io/ai-under-the-hood/

| Chapter | What you see | Status |
|---|---|---|
| **1 · Search** | How AI finds things by meaning instead of by words | Ready |
| 2 · Learn | How a network learns from its mistakes (gradient descent) | Next |
| 3 · Talk | How a chatbot picks the next word (probabilities, temperature) | Next |
| 4 · Create | How an image appears out of noise (diffusion) | Next |

The interface is in English and Portuguese (switch in the top bar).

## Chapter 1 · Search

Type a question and follow it through the five steps a semantic search (and every RAG chatbot) goes through:

1. **Words become tokens.** The model reads pieces from a vocabulary of 250,037, not words.
2. **Tokens become a vector.** 384 numbers that place the sentence in a space where similar meanings sit close.
3. **The map of meaning.** 96 sentences on 8 topics, drawn in 2D with t-SNE. Your question flies to where it belongs.
4. **Compare and rank.** Keyword search (BM25) next to search by meaning (cosine similarity), on the same sentences.
5. **What a chatbot would read.** The top 3 sentences pasted into a RAG prompt.

The examples were picked to show where each approach wins and fails. These numbers come from `npm run report`:

| Question | Keyword search (BM25) puts first | Search by meaning puts first |
|---|---|---|
| my car won't start on a cold morning | a cold tomato soup (gazpacho) | "Engine won't crank on frosty days? A weak battery…" (no word in common) |
| where to open a bank account | otters digging into the river **bank** | banks paying interest on deposits |
| how big can a python get | the Python indentation error | the reticulated python, six metres long |
| como economizar dinheiro (over English sentences) | nothing: no word in common | "Diversifying means not putting all your savings into a single asset." |
| sobremesa sem açúcar | a sugar-free dessert | the cake with **three cups of sugar**: models are weak at negation |

The 2D map is only a drawing. The nearest neighbour of a sentence is on the same topic 76% of the time in the full
384 dimensions; a straight PCA projection keeps that for 46% of the sentences, the t-SNE map for 76%.
The ranking always uses all 384 dimensions.

### How it works

- **Model:** [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2)
  (quantized ONNX build from `Xenova/`), run with [Transformers.js](https://github.com/huggingface/transformers.js) in a
  Web Worker. It is downloaded once (135 MB) and only when you type your own question; the examples are precomputed.
  Nothing you type leaves the browser.
- **Written by hand, in [src/chapters/search/core](src/chapters/search/core):** cosine similarity, BM25, PCA (power
  iteration), t-SNE (exact, with placement of new points by gradient descent) and the RAG prompt. No ML library
  besides the model runtime.

## Run it

Requires Node.js 22+.

```bash
npm ci
npm run dev        # http://localhost:5280
```

On Windows, `run.cmd` builds and opens the production version.

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the core math (vitest) |
| `npm run typecheck` | TypeScript, strict |
| `npm run build` | Production build in `dist/` |
| `npm run embed` | Recomputes the corpus vectors after changing the corpus, the presets or the model |
| `npm run report` | Prints keyword vs meaning results for every example, and how much of the map survives in 2D |

## Project layout

```
src/
  main.ts, home.ts           shell, routing, chapter list
  shared/                    i18n (EN/PT), DOM helper, styles
  chapters/search/
    core/                    the math, no DOM (tested in tests/)
    data/                    corpus (EN + PT), presets, precomputed vectors
    worker.ts, model.ts      the embedding model in a Web Worker
    page.ts, map.ts, ...     the chapter UI
scripts/                     embed-corpus.ts, report.ts (run with Node 22+, no build step)
```

## License

MIT
