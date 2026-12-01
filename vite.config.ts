import { defineConfig } from "vite";

export default defineConfig({
  // Relative paths so the build works under any GitHub Pages sub-path.
  base: "./",
  worker: { format: "es" },
  optimizeDeps: { exclude: ["@huggingface/transformers"] },
  // The search chapter chunk is mostly precomputed vectors (~600 KB, ~190 KB gzipped) and only loads on that page.
  build: { target: "es2022", chunkSizeWarningLimit: 700 },
  server: { port: 5280 },
  preview: { port: 5280 },
});
