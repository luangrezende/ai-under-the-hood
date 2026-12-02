# AI Under the Hood

[![Live demo](https://img.shields.io/badge/live%20demo-luangrezende.github.io-6f86ff)](https://luangrezende.github.io/ai-under-the-hood/)
[![Test and deploy](https://github.com/luangrezende/ai-under-the-hood/actions/workflows/pages.yml/badge.svg)](https://github.com/luangrezende/ai-under-the-hood/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Visual explainers of how AI works, running in your browser: five short chapters that open up search, learning,
vision, chatbots and image generation one step at a time, with real models and code short enough to read in an
afternoon. **Try it:** https://luangrezende.github.io/ai-under-the-hood/

![Home page of AI Under the Hood: a dark page with the title "AI, under the hood", a "Start with Search" button and the list of chapters with a small picture for each](docs/images/home.png)

![Learn chapter, step 6 of 7: a scatter of orange and blue dots with the shape the trained network drew around the orange ones](docs/images/learn-train.png)

![Search chapter, step 5 of 8: 96 sentences drawn as dots on a 2D map, grouped by topic, with the question shown as a star landing in the cars neighbourhood](docs/images/search-map.png)

## What it does

| Chapter | What you see |
|---|---|
| **1 · Search** | How AI finds things by meaning instead of by words (embeddings, RAG) |
| **2 · Learn** | How a network learns from its mistakes (loss, gradient descent, backpropagation) |
| **3 · See** | How AI recognises what's in a picture (convolution, pooling, softmax) |
| **4 · Talk** | How a chatbot picks the next word (probabilities, sampling, temperature) |
| **5 · Create** | How an image appears out of noise (diffusion) |

- Every chapter is a short walk-through, one idea per screen, ending with a case where the model fails, because
  seeing where it breaks is the fastest way to see what it really does.
- The interface is in English and Portuguese (switch in the top bar).
- The math is written by hand in each chapter's `core/` folder and covered by unit tests. The only library doing
  AI work is the model runtime, used by chapter 1.

## Architecture

```mermaid
flowchart LR
    main["main.ts: shell and routing"]
    home["home.ts: chapter list and thumbnails"]
    page["chapters/name/page.ts: loaded when opened"]
    core["core/: the math, no DOM, unit tested"]
    shared["shared/: i18n EN and PT, stepper, canvas"]
    worker["Search only: model.ts and worker.ts, Transformers.js in a Web Worker"]
    main --> home
    main -->|"dynamic import"| page
    page --> core
    page --> shared
    page --> worker
```

A static site built with Vite and TypeScript, with no backend. Each chapter loads only when you open it.

## Quick start

Requires Node.js 22+.

```bash
git clone https://github.com/luangrezende/ai-under-the-hood.git
cd ai-under-the-hood
npm ci
npm run dev        # http://localhost:5280
```

On Windows, `run.cmd` builds the production version and opens it at the same address.

## How it works

### Chapter 1 · Search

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

- **Model:** [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2)
  (quantized ONNX build from `Xenova/`), run with [Transformers.js](https://github.com/huggingface/transformers.js) in a
  Web Worker. It is downloaded once (135 MB) and only when you type your own question; the examples are precomputed.
  Nothing you type leaves the browser.
- **Written by hand, in [src/chapters/search/core](src/chapters/search/core):** cosine similarity, BM25, PCA (power
  iteration), t-SNE (exact, with placement of new points by gradient descent) and the RAG prompt.

### Chapter 2 · Learn

Pick a pattern of dots (circle, moons, corners) and watch a neural network with 2 inputs, 8 hidden neurons and
1 output learn to split the colours. The background is what the network believes at each point.

- Before training, the random network gets 40 of the 120 circle dots right; after 1,000 rounds of gradient descent,
  all 120.
- The failure case: with a single neuron the border can only be a straight line, so it stops at 82 of 120.
- Written by hand in [src/chapters/learn/core](src/chapters/learn/core): forward pass, cross-entropy loss,
  backpropagation, full-batch gradient descent.

### Chapter 3 · See

Draw a circle, a square or a triangle with the mouse or a finger. The picture is shrunk to 28 × 28 pixels, four
3 × 3 windows (vertical, horizontal and two diagonals) slide over it, max pooling zooms each map out to 7 × 7, and a
softmax classifier votes with the 196 values left.

- The classifier is trained in your browser, on first use: 600 computer-drawn shapes, 100 rounds (the page shows
  how many milliseconds it took on your device). On 150 drawings it never saw it gets 100% right.
- The failure case: it never saw a star, so it calls the star a triangle, 96% sure.
- Real vision models learn thousands of windows in many layers; ours has four, written by hand, so you can see them.
- Written by hand in [src/chapters/see/core](src/chapters/see/core): rasterising strokes, convolution, max pooling,
  softmax regression.

### Chapter 4 · Talk

Start a sentence and watch a tiny language model finish it one word at a time: the chances for the next word, where
they come from (counts in its 46 sentences), the weighted draw, the loop, and what temperature does.

- The failure case: asked for "The capital of Brazil is", it has seen "São Paulo" twice and "Brasília" once after
  "Brazil is", so it says "São Paulo" with confidence. Fluent is not the same as true.
- Written by hand in [src/chapters/talk/core](src/chapters/talk/core): a word n-gram model (two words of context,
  with back-off), temperature and sampling. Real chatbots use a neural network instead of counts; the loop is the same.

### Chapter 5 · Create

Pick what to draw and watch a 32 × 32 image appear out of 3,072 random numbers in 40 steps: how training ruins
pictures with noise, the model's one skill (guessing what is under the noise), the denoising steps, and how the
prompt steers the guess.

- The generator knows 12 pictures (4 subjects × 3 variations). With so few, the best guess under the noise can be
  computed exactly (the average of the pictures, each weighted by how well it explains the noisy image), so no
  network is trained. The sampling loop (DDIM with a cosine schedule) is the one real models use.
- The failure case: it never saw a cat, so "a cat" turns into one of the pictures it knows.
- Written by hand in [src/chapters/create/core](src/chapters/create/core).

## Project structure

```
src/
  main.ts, home.ts           shell, routing, chapter list
  home-thumbs.ts             the chapter pictures on the home page, drawn by each chapter's own code
  shared/                    i18n (EN/PT), the step-by-step walk-through, progress, canvas, seeded random, styles
  chapters/<chapter>/
    core/                    the math, no DOM (tested in tests/)
    strings.ts               every text on screen, EN + PT
    page.ts                  the chapter UI, loaded only when opened
  chapters/search/
    data/                    corpus (EN + PT), presets, precomputed vectors
    worker.ts, model.ts      the embedding model in a Web Worker
scripts/                     embed-corpus.ts, report.ts (run with Node 22+, no build step)
tests/                       unit tests for every chapter's core math
docs/images/                 screenshots used in this README
```

## Development

| Command | What it does |
|---|---|
| `npm test` | Unit tests for every chapter's core math (vitest) |
| `npm run typecheck` | TypeScript, strict |
| `npm run build` | Type check, then production build in `dist/` |
| `npm run embed` | Recomputes the corpus vectors after changing the corpus, the presets or the model |
| `npm run report` | Prints keyword vs meaning results for every example, and how much of the map survives in 2D |

On Windows, run the tests from a path with an uppercase drive letter (`C:\...`); a lowercase `c:` working directory
makes vitest fail with "Cannot read properties of undefined (reading 'config')".

CI (`.github/workflows/pages.yml`) runs `npm ci`, `npm test` and `npm run build` on every push to `main` and on pull
requests, then deploys `dist/` to GitHub Pages from `main`.

## License

[MIT](LICENSE)
