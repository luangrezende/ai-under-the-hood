// The generator's whole "training set": 4 subjects × 3 variations, drawn in code at 32×32 pixels.

import type { Picture } from "./core/diffusion.ts";

export const SIZE = 32;
export const SUBJECTS = ["heart", "star", "moon", "tree"] as const;
export type Subject = (typeof SUBJECTS)[number];

const SKIES = ["#1b2a4a", "#3a1f4d", "#12332b"];
/** Each variation moves and resizes the subject a little. */
const PLACES = [
  { x: 16, y: 16, s: 1 },
  { x: 13, y: 18, s: 0.8 },
  { x: 19, y: 14, s: 0.9 },
];

function draw(ctx: CanvasRenderingContext2D, subject: Subject, v: number) {
  const { x, y, s } = PLACES[v];
  ctx.fillStyle = SKIES[v];
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (subject === "heart") {
    ctx.fillStyle = "#eb4f6b";
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-14, 0, -11, -12, 0, -5);
    ctx.bezierCurveTo(11, -12, 14, 0, 0, 10);
    ctx.fill();
  } else if (subject === "star") {
    ctx.fillStyle = "#f2c14e";
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 12 : 5;
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    ctx.closePath();
    ctx.fill();
  } else if (subject === "moon") {
    ctx.fillStyle = "#e8eaf0";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = SKIES[v];
    ctx.beginPath();
    ctx.arc(5, -3, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(-2, 4, 4, 8);
    ctx.fillStyle = "#1f9e3a";
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(10, 6);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

let cache: Picture[] | null = null;

export function pictures(): Picture[] {
  if (cache) return cache;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  cache = SUBJECTS.flatMap((subject) =>
    PLACES.map((_, v) => {
      draw(ctx, subject, v);
      const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
      const pixels = new Float32Array(SIZE * SIZE * 3);
      for (let i = 0; i < SIZE * SIZE; i++) for (let c = 0; c < 3; c++) pixels[i * 3 + c] = (data[i * 4 + c] / 255) * 2 - 1;
      return { label: subject, pixels };
    }),
  );
  return cache;
}

/** Paints an image (RGB in [-1, 1]) onto a canvas, with big square pixels. */
export function paint(canvas: HTMLCanvasElement, x: Float32Array): void {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const px = Math.max(1, Math.round(rect.width * dpr));
  if (canvas.width !== px || canvas.height !== px) {
    canvas.width = px;
    canvas.height = px;
  }
  const small = document.createElement("canvas");
  small.width = SIZE;
  small.height = SIZE;
  const sctx = small.getContext("2d")!;
  const img = sctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    for (let c = 0; c < 3; c++) img.data[i * 4 + c] = Math.max(0, Math.min(255, ((x[i * 3 + c] + 1) / 2) * 255));
    img.data[i * 4 + 3] = 255;
  }
  sctx.putImageData(img, 0, 0);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
}
