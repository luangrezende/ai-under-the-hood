/** Sizes a canvas to its CSS box at the screen's pixel density and returns a context drawing in CSS pixels. */
export function fit(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number } {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const pw = Math.max(1, Math.round(rect.width * dpr));
  const ph = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  return { ctx, w: rect.width, h: rect.height };
}

/** The value of a CSS custom property on :root, e.g. cssVar("--accent"). */
export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** "#rrggbb" → [r, g, b]. */
export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Draws a grid of values (row by row, 0..1) as cells, e.g. pixels or a feature map. */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  values: ArrayLike<number>,
  cols: number,
  x: number,
  y: number,
  size: number,
  color: (v: number) => string,
  gap = 0,
  shown = values.length,
): void {
  const rows = Math.ceil(values.length / cols);
  const cw = (size - gap * (cols - 1)) / cols;
  const ch = (size - gap * (rows - 1)) / rows;
  for (let i = 0; i < Math.min(shown, values.length); i++) {
    ctx.fillStyle = color(values[i]);
    ctx.fillRect(x + (i % cols) * (cw + gap), y + Math.floor(i / cols) * (ch + gap), cw + (gap ? 0 : 0.5), ch + (gap ? 0 : 0.5));
  }
}
