// The drawing surface: HiDPI canvas that keeps its picture across resizes,
// plus flood fill and PNG export.

import { PAPER_COLOR } from './config.js';

export class Paper {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { willReadFrequently: false });
    this.dpr = 1;
    this.width = 0; // CSS px
    this.height = 0;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === this.width && h === this.height && dpr === this.dpr) return;

    // keep the old picture
    let snapshot = null;
    if (this.width && this.height) {
      snapshot = document.createElement('canvas');
      snapshot.width = this.canvas.width;
      snapshot.height = this.canvas.height;
      snapshot.getContext('2d').drawImage(this.canvas, 0, 0);
    }

    const oldW = this.width;
    const oldH = this.height;
    this.dpr = dpr;
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.fillStyle = PAPER_COLOR;
    this.ctx.fillRect(0, 0, w, h);

    if (snapshot) {
      // same size as before (no stretching); new space stays white
      this.ctx.drawImage(snapshot, 0, 0, oldW, oldH);
    }
  }

  clear() {
    this.ctx.save();
    this.ctx.globalAlpha = 1;
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = PAPER_COLOR;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.ctx.restore();
  }

  /**
   * Scanline flood fill at CSS point (x, y).
   * @param {number} x
   * @param {number} y
   * @param {string} hex '#RRGGBB'
   */
  floodFill(x, y, hex) {
    const { canvas, ctx } = this;
    const W = canvas.width;
    const H = canvas.height;
    const px = Math.floor(x * this.dpr);
    const py = Math.floor(y * this.dpr);
    if (px < 0 || py < 0 || px >= W || py >= H) return false;

    const img = ctx.getImageData(0, 0, W, H);
    const data = new Uint32Array(img.data.buffer);
    const target = data[py * W + px];
    const fill = hexToUint32(hex);
    if (closeEnough(target, fill, 8)) return false;

    const TOL = 64; // absorbs anti-aliased edges
    const seen = new Uint8Array(W * H);
    const stack = [px, py];

    while (stack.length) {
      const sy = stack.pop();
      let sx = stack.pop();
      let i = sy * W + sx;
      while (sx >= 0 && !seen[i] && closeEnough(data[i], target, TOL)) { sx--; i--; }
      sx++; i++;
      let up = false;
      let down = false;
      while (sx < W && !seen[i] && closeEnough(data[i], target, TOL)) {
        data[i] = fill;
        seen[i] = 1;
        if (sy > 0) {
          const u = i - W;
          const ok = !seen[u] && closeEnough(data[u], target, TOL);
          if (ok && !up) { stack.push(sx, sy - 1); up = true; } else if (!ok) up = false;
        }
        if (sy < H - 1) {
          const d = i + W;
          const ok = !seen[d] && closeEnough(data[d], target, TOL);
          if (ok && !down) { stack.push(sx, sy + 1); down = true; } else if (!ok) down = false;
        }
        sx++; i++;
      }
    }
    ctx.putImageData(img, 0, 0);
    return true;
  }

  /** @returns {Promise<Blob|null>} */
  toBlob() {
    return new Promise((resolve) => this.canvas.toBlob(resolve, 'image/png'));
  }
}

// Little-endian RGBA packed into Uint32 (A B G R)
function hexToUint32(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

function closeEnough(a, b, tol) {
  const dr = (a & 255) - (b & 255);
  const dg = ((a >> 8) & 255) - ((b >> 8) & 255);
  const db = ((a >> 16) & 255) - ((b >> 16) & 255);
  return Math.abs(dr) + Math.abs(dg) + Math.abs(db) <= tol;
}
