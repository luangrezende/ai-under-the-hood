// Draws a 384-number vector as a grid of cells: blue below zero, orange above, gray near zero.

const NEG: [number, number, number] = [0x33, 0x8c, 0xed];
const MID: [number, number, number] = [0x38, 0x3c, 0x48];
const POS: [number, number, number] = [0xe7, 0x66, 0x24];

function mix(a: number[], b: number[], t: number): string {
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function cellColor(value: number, maxAbs: number): string {
  const t = Math.min(1, Math.abs(value) / (maxAbs || 1));
  return value < 0 ? mix(MID, NEG, t) : mix(MID, POS, t);
}

const EMPTY = "rgb(26,30,40)";

/** Draws the first `shown` numbers (all by default); the rest are empty cells, so the grid can fill in. */
export function drawVector(canvas: HTMLCanvasElement, vector: readonly number[], columns = 48, shown = vector.length): void {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  if (vector.length === 0) return;
  const rows = Math.ceil(vector.length / columns);
  const gap = 1;
  const w = (rect.width - gap * (columns - 1)) / columns;
  const hgt = (rect.height - gap * (rows - 1)) / rows;
  const maxAbs = Math.max(...vector.map(Math.abs));
  vector.forEach((v, i) => {
    ctx.fillStyle = i < shown ? cellColor(v, maxAbs) : EMPTY;
    ctx.fillRect((i % columns) * (w + gap), Math.floor(i / columns) * (hgt + gap), w, hgt);
  });
}

/** Index of the cell under a pointer position, or -1. */
export function cellAt(canvas: HTMLCanvasElement, clientX: number, clientY: number, length: number, columns = 48): number {
  const rect = canvas.getBoundingClientRect();
  const rows = Math.ceil(length / columns);
  const col = Math.floor(((clientX - rect.left) / rect.width) * columns);
  const row = Math.floor(((clientY - rect.top) / rect.height) * rows);
  const i = row * columns + col;
  return col >= 0 && col < columns && row >= 0 && i < length ? i : -1;
}
