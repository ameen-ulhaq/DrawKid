// Effects layer: cursor preview, confetti, ripples and twinkles.
// Drawn on a second canvas above the paper; nothing here is saved.

import { PALETTE } from './config.js';

export class Fx {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.width = 0;
    this.height = 0;
    this.items = [];
    this.cursor = { x: 0, y: 0, r: 8, color: '#000', visible: false, mirror: false, eraser: false };
    this.raf = 0;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tick = this.tick.bind(this);
  }

  resize(w, h, dpr) {
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.kick();
  }

  setCursor(patch) {
    Object.assign(this.cursor, patch);
    this.kick();
  }

  /** Confetti burst */
  burst(x, y, count = 40, colors = PALETTE.map((p) => p.hex)) {
    if (this.reduced) count = Math.min(count, 12);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 7;
      this.items.push({
        type: 'confetti', x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2,
        life: 1, decay: 0.012 + Math.random() * 0.012,
        size: 5 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        color: colors[i % colors.length]
      });
    }
    this.kick();
  }

  ripple(x, y, color) {
    this.items.push({ type: 'ripple', x, y, r: 6, life: 1, decay: 0.03, color });
    this.kick();
  }

  twinkle(x, y, color) {
    this.items.push({ type: 'twinkle', x, y, life: 1, decay: 0.025 + Math.random() * 0.02, size: 6 + Math.random() * 10, color });
    this.kick();
  }

  /** Random sparkles somewhere on the paper (for "no dead keys") */
  sprinkle(count = 6) {
    const x = 60 + Math.random() * Math.max(1, this.width - 120);
    const y = 60 + Math.random() * Math.max(1, this.height - 120);
    for (let i = 0; i < count; i++) {
      const c = PALETTE[Math.floor(Math.random() * 8)].hex;
      this.twinkle(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 80, c);
    }
    this.ripple(x, y, PALETTE[Math.floor(Math.random() * 8)].hex);
  }

  kick() {
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  tick() {
    this.raf = 0;
    const { ctx, cursor } = this;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= p.decay;
      if (p.life <= 0) { this.items.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      if (p.type === 'confetti') {
        p.vy += 0.18; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else if (p.type === 'ripple') {
        p.r += 4;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.lineWidth = 6 * p.life; ctx.strokeStyle = p.color; ctx.stroke();
      } else if (p.type === 'twinkle') {
        const s = p.size * (1.2 - p.life * 0.4);
        drawSparkle(ctx, p.x, p.y, s, p.color);
      }
    }
    ctx.globalAlpha = 1;

    if (cursor.visible) {
      if (cursor.mirror) {
        ctx.save();
        ctx.setLineDash([6, 10]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(43,40,64,0.18)';
        ctx.beginPath(); ctx.moveTo(this.width / 2, 0); ctx.lineTo(this.width / 2, this.height); ctx.stroke();
        ctx.restore();
        drawCursor(ctx, this.width - cursor.x, cursor.y, cursor.r, cursor.color, cursor.eraser, 0.45);
      }
      drawCursor(ctx, cursor.x, cursor.y, cursor.r, cursor.color, cursor.eraser, 1);
    }

    if (this.items.length) this.raf = requestAnimationFrame(this.tick);
  }
}

function drawCursor(ctx, x, y, r, color, eraser, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(6, r), 0, Math.PI * 2);
  ctx.fillStyle = eraser ? 'rgba(255,255,255,0.9)' : color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = eraser ? 'rgba(43,40,64,0.45)' : '#FFFFFF';
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(43,40,64,0.25)';
  ctx.beginPath();
  ctx.arc(x, y, Math.max(6, r) + 2.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawSparkle(ctx, x, y, s, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fillStyle = color;
  ctx.fill();
}
