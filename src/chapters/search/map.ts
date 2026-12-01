// The map of meaning: every sentence as a dot, the question as a star that flies to where it belongs.

import type { Point } from "./core/tsne.ts";
import { prefersReducedMotion } from "../../shared/dom.ts";

export interface MapDoc {
  readonly text: string;
  readonly topic: string;
  readonly topicLabel: string;
  readonly color: string;
}

export interface MapQuery {
  /** Every step of the placement, so the star can travel along it. */
  readonly path: Point[];
  readonly meaning: number[];
  readonly keyword: number[];
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export class MeaningMap {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly tooltip: HTMLDivElement;
  private docs: MapDoc[] = [];
  private points: Point[] = [];
  private query: MapQuery | null = null;
  private progress = 1;
  private hover = -1;
  private highlight = -1;
  private frame = 0;
  private readonly resize: ResizeObserver;
  private readonly onHover: (index: number) => void;
  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, onHover: (index: number) => void = () => {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.onHover = onHover;
    this.tooltip = document.createElement("div");
    this.tooltip.className = "map-tooltip";
    this.tooltip.hidden = true;
    canvas.parentElement!.append(this.tooltip);
    this.resize = new ResizeObserver(() => this.draw());
    this.resize.observe(canvas);
    canvas.addEventListener("pointermove", (e) => this.pointer(e));
    canvas.addEventListener("pointerleave", () => this.setHover(-1));
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.tooltip.remove();
  }

  setData(docs: MapDoc[], points: Point[]): void {
    this.docs = docs;
    this.points = points;
    this.draw();
  }

  setQuery(query: MapQuery | null): void {
    this.query = query;
    cancelAnimationFrame(this.frame);
    if (!query || prefersReducedMotion()) {
      this.progress = 1;
      this.draw();
      return;
    }
    const started = performance.now();
    const duration = 1100;
    const tick = (now: number) => {
      // rAF timestamps can be slightly earlier than `started`, so clamp at both ends.
      const t = Math.min(1, Math.max(0, (now - started) / duration));
      this.progress = 1 - (1 - t) ** 3;
      this.draw();
      if (t < 1) this.frame = requestAnimationFrame(tick);
    };
    this.progress = 0;
    this.frame = requestAnimationFrame(tick);
  }

  /** Ring a dot from outside (hovering a result row). */
  setHighlight(index: number): void {
    this.highlight = index;
    this.draw();
  }

  // ---------- geometry ----------

  private view() {
    const rect = this.canvas.getBoundingClientRect();
    const pad = 28;
    const xs = this.points.map((p) => p[0]);
    const ys = this.points.map((p) => p[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const scale = Math.min((rect.width - 2 * pad) / (maxX - minX || 1), (rect.height - 2 * pad) / (maxY - minY || 1));
    const offX = (rect.width - (maxX - minX) * scale) / 2;
    const offY = (rect.height - (maxY - minY) * scale) / 2;
    const toScreen = (p: Point): Point => [offX + (p[0] - minX) * scale, offY + (p[1] - minY) * scale];
    return { rect, toScreen };
  }

  private queryPoint(toScreen: (p: Point) => Point): Point | null {
    if (!this.query) return null;
    const path = this.query.path;
    const at = Math.min(path.length - 1, Math.max(0, Math.floor(this.progress * (path.length - 1))));
    return toScreen(path[at]);
  }

  // ---------- interaction ----------

  private pointer(e: PointerEvent) {
    if (this.points.length === 0) return;
    const { rect, toScreen } = this.view();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best = -1;
    let bestD = 14;
    this.points.forEach((p, i) => {
      const [sx, sy] = toScreen(p);
      const d = Math.hypot(sx - x, sy - y);
      if (d < bestD) [best, bestD] = [i, d];
    });
    this.setHover(best);
    if (best >= 0) {
      const doc = this.docs[best];
      this.tooltip.replaceChildren();
      const tag = document.createElement("span");
      tag.className = "map-tooltip-topic";
      tag.style.setProperty("--dot", doc.color);
      tag.textContent = doc.topicLabel;
      this.tooltip.append(tag, document.createTextNode(doc.text));
      this.tooltip.hidden = false;
      const [sx, sy] = toScreen(this.points[best]);
      const left = Math.min(Math.max(sx - 140, 8), rect.width - 288);
      this.tooltip.style.left = `${left}px`;
      this.tooltip.style.top = `${sy > rect.height / 2 ? sy - 16 : sy + 16}px`;
      this.tooltip.style.transform = sy > rect.height / 2 ? "translateY(-100%)" : "none";
    } else {
      this.tooltip.hidden = true;
    }
  }

  private setHover(index: number) {
    if (index === this.hover) return;
    this.hover = index;
    if (index < 0) this.tooltip.hidden = true;
    this.onHover(index);
    this.draw();
  }

  // ---------- drawing ----------

  draw(): void {
    const { rect, toScreen } = this.view();
    const dpr = window.devicePixelRatio || 1;
    if (this.canvas.width !== Math.round(rect.width * dpr) || this.canvas.height !== Math.round(rect.height * dpr)) {
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    if (this.points.length === 0) return;

    const surface = css("--panel");
    const text = css("--text");
    const muted = css("--muted");
    const accent = css("--accent");
    const screen = this.points.map(toScreen);
    const q = this.queryPoint(toScreen);
    const meaning = this.query?.meaning ?? [];
    const keyword = this.query?.keyword ?? [];
    const focus = new Set([...meaning, ...keyword, this.hover, this.highlight]);

    // Lines from the question to its closest sentences, drawn as the star arrives.
    if (q && this.progress > 0.6) {
      const alpha = (this.progress - 0.6) / 0.4;
      meaning.forEach((i, rank) => {
        const [x, y] = screen[i];
        ctx.strokeStyle = accent;
        ctx.globalAlpha = alpha * (1 - rank * 0.15);
        ctx.lineWidth = rank === 0 ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(q[0], q[1]);
        ctx.lineTo(x, y);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }

    // Dots: faded when a query is showing, so the results stand out.
    screen.forEach(([x, y], i) => {
      const doc = this.docs[i];
      const dim = this.query && !focus.has(i);
      ctx.globalAlpha = dim ? 0.35 : 1;
      ctx.beginPath();
      ctx.arc(x, y, focus.has(i) && this.query ? 6 : 5, 0, Math.PI * 2);
      ctx.fillStyle = doc.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = surface;
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Keyword matches: dashed rings, wherever they are on the map.
    if (this.progress > 0.6) {
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = text;
      ctx.lineWidth = 1.5;
      for (const i of keyword) {
        const [x, y] = screen[i];
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    for (const i of [this.hover, this.highlight]) {
      if (i < 0) continue;
      const [x, y] = screen[i];
      ctx.strokeStyle = text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    this.drawTopicLabels(screen, muted, surface);

    if (q) this.drawStar(q, accent, surface);
  }

  /** Topic names written on the map, next to the dot nearest each topic's center. */
  private drawTopicLabels(screen: Point[], color: string, surface: string) {
    const ctx = this.ctx;
    ctx.font = "600 12px Inter, 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    const topics = [...new Set(this.docs.map((d) => d.topic))];
    for (const topic of topics) {
      const idx = this.docs.map((d, i) => (d.topic === topic ? i : -1)).filter((i) => i >= 0);
      const cx = idx.reduce((s, i) => s + screen[i][0], 0) / idx.length;
      const cy = idx.reduce((s, i) => s + screen[i][1], 0) / idx.length;
      const anchor = idx.reduce((best, i) =>
        Math.hypot(screen[i][0] - cx, screen[i][1] - cy) < Math.hypot(screen[best][0] - cx, screen[best][1] - cy) ? i : best,
      );
      const [x, y] = screen[anchor];
      const label = this.docs[anchor].topicLabel;
      ctx.lineWidth = 4;
      ctx.strokeStyle = surface;
      ctx.strokeText(label, x, y - 10);
      ctx.fillStyle = color;
      ctx.fillText(label, x, y - 10);
    }
  }

  private drawStar([x, y]: Point, fill: string, ring: string) {
    const ctx = this.ctx;
    const r = 11;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const radius = k % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      ctx.lineTo(x + radius * Math.cos(a), y + radius * Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ring;
    ctx.stroke();
  }
}
