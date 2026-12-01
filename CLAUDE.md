# ai-under-the-hood

Visual, open-source explainers of how AI works (search, learn, talk, create), one chapter per topic, running in
the browser. Vite + TypeScript, no UI framework. Code and docs in English; UI in EN and PT (src/shared/i18n.ts).

## Comandos
- Run: `run.cmd` (build + preview at http://localhost:5280) or `npm run dev`
- Build: `npm run build`
- Tests: `npm test`
- Lint/types: `npm run typecheck`
- Recompute vectors: `npm run embed` (after changing corpus.json, presets.json or src/chapters/search/config.ts)
- Numbers for README/article: `npm run report`

## Arquitetura e convenções
- Each chapter lives in `src/chapters/<id>/`, with `core/` (pure math, no DOM, tested in `tests/`) and a lazily
  imported `page.ts` exporting `mount<Name>(root) => cleanup`. Register it in `src/main.ts` and `src/home.ts`.
- Math is written by hand on purpose (the point is to show it); only the model runtime is a library.
- The embedding model and its settings live only in `src/chapters/search/config.ts`.
- Topic colors are the validated categorical slots `--series-1..8` (fixed order, dark panel #11141b); topic names
  are written on the map because 8 hues can't be told apart pair by pair.

## Regras de negócio e restrições
- Every number shown in the UI, README or articles must come from `npm run report` or a real run, never estimated.
- Example explanations (`presetWhy` in strings.ts) must match the report output; rerun it after any corpus change.
