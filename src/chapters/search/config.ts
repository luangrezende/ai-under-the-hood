// One place for the embedding model. The precomputed corpus vectors must come from the same model and settings,
// so changing anything here means running `npm run embed` again.
export const EMBEDDING = {
  model: "Xenova/paraphrase-multilingual-MiniLM-L12-v2",
  dtype: "q8",
  pooling: "mean",
  normalize: true,
} as const;

/** Decimal places kept in the precomputed vectors (keeps the JSON small). */
export const VECTOR_DECIMALS = 4;
