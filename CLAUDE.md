# ai-under-the-hood

Visual, open-source explainers of how AI works (search, learn, see, talk, create), one chapter per topic, running in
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
- Every chapter uses the shared walk-through `src/shared/stepper.ts`: start screen, one idea per screen, Back/Next,
  arrow keys. Animations are CSS keyframes that play from the hidden state (`at(el, ms, kind)`), so reduced motion
  just shows the end state; canvas animations use `tween`.
- Demos are seeded (`src/shared/random.ts`) so the text on screen matches what the reader sees.
- Each chapter ends with a failure case (the "limit" choice on the recap screen).
- Math is written by hand on purpose (the point is to show it); only the model runtime is a library.
- The embedding model and its settings live only in `src/chapters/search/config.ts`.
- Topic colors are the validated categorical slots `--series-1..8` (fixed order, dark panel #11141b); topic names
  are written on the map because 8 hues can't be told apart pair by pair.

## Regras de negócio e restrições
- Every number shown in the UI, README or articles must come from `npm run report` or a real run, never estimated.
  The README numbers for Learn, See, Talk and Create are asserted in `tests/chapters-core.test.ts`.
- Tests on Windows: run from a path with an uppercase drive letter (`C:\...`); a lowercase `c:` cwd makes vitest
  fail with "Cannot read properties of undefined (reading 'config')".
- Example explanations (`presetWhy` in strings.ts) must match the report output; rerun it after any corpus change.
