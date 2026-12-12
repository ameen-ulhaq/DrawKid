// The 12 drawing tools and the brush engine that paints them.

import { PAPER_COLOR, PALETTE } from './config.js';
import { drawShape, randomShape } from './shapes.js';
import { drawSparkle } from './fx.js';

const svg = (inner, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${inner}</svg>`;

export const TOOLS = [
  { id: 'pencil', name: 'Pencil', icon: svg('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>') },
  { id: 'crayon', name: 'Crayon', icon: svg('<path d="M7 21l-4-4 11-11 4 4z"/><path d="M14 6l3-3 4 4-3 3"/><path d="M6 14l4 4"/>') },
  { id: 'marker', name: 'Marker', icon: svg('<rect x="8" y="2" width="8" height="12" rx="2"/><path d="M9 14l1 6h4l1-6"/>') },
  { id: 'brush', name: 'Paintbrush', icon: svg('<path d="M18 3l3 3-9 9-3-3z"/><path d="M9 12c-3 0-5 2-5 5 0 2-1 3-2 3 3 1 8 1 9-3"/>') },
  { id: 'spray', name: 'Spray', icon: svg('<rect x="5" y="9" width="9" height="12" rx="2"/><path d="M7.5 9V6h4v3"/><path d="M17 5h.01M20 7h.01M18 10h.01M21 11h.01"/>') },
  { id: 'rainbow', name: 'Rainbow brush', icon: svg('<path d="M2 19a10 10 0 0 1 20 0"/><path d="M6 19a6 6 0 0 1 12 0"/><path d="M10 19a2 2 0 0 1 4 0"/>') },
  { id: 'sparkle', name: 'Sparkle brush', icon: svg('<path d="M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>') },
  { id: 'stamp', name: 'Stamps', icon: svg('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5l-5.3 2.9 1.2-6-4.5-4.1 6-.7z"/>') },
  { id: 'shapes', name: 'Shapes', icon: svg('<circle cx="7.5" cy="7.5" r="4.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M17 3l4 7h-8z"/><path d="M3 21l4-7 4 7z"/>') },
  { id: 'fill', name: 'Fill bucket', icon: svg('<path d="M4 11l7-7 7 7-7 7z"/><path d="M4 11h14"/><path d="M20 14c0 1.8 1.2 2.8 1.2 4a1.2 1.2 0 0 1-2.4 0c0-1.2 1.2-2.2 1.2-4z"/>') },
  { id: 'mirror', name: 'Mirror drawing', icon: svg('<path d="M12 2v20" stroke-dasharray="2 3"/><path d="M9 6C4 7 3 16 9 18"/><path d="M15 6c5 1 6 10 0 12"/>') },
  { id: 'eraser', name: 'Eraser', icon: svg('<path d="M3 16l9-9 6 6-5 5H6z"/><path d="M14 19h7"/>') }
];

export const TOOL_IDS = TOOLS.map((t) => t.id);

/** Width of the line a tool draws for a given brush size */
export function toolWidth(tool, size) {
  switch (tool) {
    case 'pencil': return Math.max(2.5, size * 0.4);
    case 'marker': return size * 1.5;
    case 'rainbow': return size * 1.2;
    case 'eraser': return size * 2.6;
    case 'spray': return size * 4.4;
    case 'sparkle': return size * 0.6;
    default: return size;
  }
}

export class Brush {
  /**
   * @param {import('./paper.js').Paper} paper
   * @param {import('./fx.js').Fx} fx
   * @param {() => {tool:string,color:string,size:number}} getState
   */
  constructor(paper, fx, getState) {
    this.paper = paper;
    this.fx = fx;
    this.getState = getState;
    this.hue = Math.random() * 360;
    this.travel = 0; // distance since last stamp / sparkle
    this.lastWidth = 0;
  }

  get ctx() { return this.paper.ctx; }

  reset() {
    this.travel = 0;
    this.lastWidth = 0;
  }

  /** Paint a segment. from may be null (first point). */
  move(from, to) {
    const { tool, color, size } = this.getState();
    if (!from) return;
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    if (dist < 0.5) return;
    const ctx = this.ctx;

    switch (tool) {
      case 'pencil':
        line(ctx, from, to, toolWidth(tool, size), color);
        break;

      case 'crayon':
        this.crayon(from, to, size, color);
        break;

      case 'marker':
        ctx.save();
        ctx.globalAlpha = 0.55;
        line(ctx, from, to, toolWidth(tool, size), color, 'butt');
        ctx.restore();
        break;

      case 'brush': {
        // slower = fatter, like a real brush
        const target = size * (1.8 - Math.min(dist / 28, 1.2));
        const w = this.lastWidth ? this.lastWidth + (target - this.lastWidth) * 0.3 : target;
        this.lastWidth = w;
        line(ctx, from, to, Math.max(2, w), color);
        break;
      }

      case 'spray':
        this.spray(to, size, color, Math.ceil(size * 1.6));
        break;

      case 'rainbow': {
        const steps = Math.max(1, Math.ceil(dist / 4));
        for (let i = 0; i < steps; i++) {
          const a = lerp(from, to, i / steps);
          const b = lerp(from, to, (i + 1) / steps);
          this.hue = (this.hue + 2.2) % 360;
          line(ctx, a, b, toolWidth(tool, size), `hsl(${this.hue} 90% 62%)`);
        }
        break;
      }

      case 'sparkle':
        line(ctx, from, to, toolWidth(tool, size), color);
        this.travel += dist;
        while (this.travel > 22) {
          this.travel -= 22;
          const c = PALETTE[Math.floor(Math.random() * 8)].hex;
          const jitter = size * 1.5;
          drawSparkle(ctx, to.x + (Math.random() - 0.5) * jitter * 2, to.y + (Math.random() - 0.5) * jitter * 2, size * 0.5 + Math.random() * size * 0.7, c);
          this.fx.twinkle(to.x, to.y, c);
        }
        break;

      case 'stamp':
        this.travel += dist;
        if (this.travel > size * 3 + 44) { this.travel = 0; this.stampAt(to); }
        break;

      case 'shapes':
        this.travel += dist;
        if (this.travel > size * 3 + 60) { this.travel = 0; this.shapeAt(to); }
        break;

      case 'fill':
        break; // fill only on click / tap

      case 'mirror': {
        const W = this.paper.width;
        line(ctx, from, to, size, color);
        line(ctx, { x: W - from.x, y: from.y }, { x: W - to.x, y: to.y }, size, color);
        break;
      }

      case 'eraser':
        line(ctx, from, to, toolWidth(tool, size), PAPER_COLOR);
        break;
    }
  }

  /** Click / tap */
  tap(p) {
    const { tool, color, size } = this.getState();
    const ctx = this.ctx;
    switch (tool) {
      case 'stamp': this.stampAt(p); break;
      case 'shapes': this.shapeAt(p); break;
      case 'fill':
        if (this.paper.floodFill(p.x, p.y, color)) this.fx.ripple(p.x, p.y, color);
        break;
      case 'spray': this.spray(p, size, color, size * 6); break;
      case 'sparkle':
        for (let i = 0; i < 6; i++) {
          const c = PALETTE[Math.floor(Math.random() * 8)].hex;
          drawSparkle(ctx, p.x + (Math.random() - 0.5) * size * 4, p.y + (Math.random() - 0.5) * size * 4, size * 0.6 + Math.random() * size, c);
        }
        this.fx.burst(p.x, p.y, 14);
        break;
      case 'mirror':
        dot(ctx, p, size / 2, color);
        dot(ctx, { x: this.paper.width - p.x, y: p.y }, size / 2, color);
        break;
      case 'rainbow':
        this.hue = (this.hue + 40) % 360;
        dot(ctx, p, toolWidth(tool, size) / 2, `hsl(${this.hue} 90% 62%)`);
        break;
      case 'eraser':
        dot(ctx, p, toolWidth(tool, size) / 2, PAPER_COLOR);
        break;
      case 'marker':
        ctx.save(); ctx.globalAlpha = 0.55; dot(ctx, p, toolWidth(tool, size) / 2, color); ctx.restore();
        break;
      case 'crayon':
        this.crayon(p, { x: p.x + 1, y: p.y + 1 }, size * 1.4, color);
        break;
      default:
        dot(ctx, p, toolWidth(tool, size) / 2, color);
    }
    if (tool !== 'fill') this.fx.ripple(p.x, p.y, tool === 'eraser' ? '#C9C4DD' : color);
  }

  stampAt(p, shape = randomShape(), r) {
    const { color, size } = this.getState();
    drawShape(this.ctx, shape, { x: p.x, y: p.y, r: r ?? size * 1.4 + 16, color, rotation: (Math.random() - 0.5) * 0.5 });
  }

  shapeAt(p) {
    const { color, size } = this.getState();
    drawShape(this.ctx, randomShape(), { x: p.x, y: p.y, r: size * 1.5 + 20, color, rotation: (Math.random() - 0.5) * 0.8, outline: true });
  }

  /** Enter key: rainbow rays painted on the paper */
  rainbowBurst(p) {
    const ctx = this.ctx;
    const rays = 14;
    const len = 70 + Math.random() * 60;
    for (let i = 0; i < rays; i++) {
      const a = (Math.PI * 2 * i) / rays + Math.random() * 0.2;
      const hue = (this.hue + i * (360 / rays)) % 360;
      line(ctx,
        { x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14 },
        { x: p.x + Math.cos(a) * len, y: p.y + Math.sin(a) * len },
        6, `hsl(${hue} 90% 62%)`);
    }
    this.hue = (this.hue + 50) % 360;
  }

  crayon(from, to, size, color) {
    const ctx = this.ctx;
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(dist / 2));
    const r = size * 0.6;
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < steps; i++) {
      const c = lerp(from, to, i / steps);
      for (let k = 0; k < 7; k++) {
        ctx.globalAlpha = 0.35 + Math.random() * 0.5;
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * r;
        ctx.fillRect(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, 1.2 + Math.random() * 1.6, 1.2 + Math.random() * 1.6);
      }
    }
    ctx.restore();
  }

  spray(p, size, color, count) {
    const ctx = this.ctx;
    const radius = toolWidth('spray', size) / 2;
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * radius;
      ctx.globalAlpha = 0.5 + Math.random() * 0.5;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0.8 + Math.random() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function line(ctx, a, b, width, color, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.stroke();
}

function dot(ctx, p, r, color) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, Math.max(1.5, r), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function lerp(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
