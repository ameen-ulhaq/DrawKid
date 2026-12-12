// Stamp shapes, drawn around (0,0) at radius 1, then scaled.
// Digit keys 1–9 map to SHAPES in this order.

export const SHAPES = ['star', 'heart', 'circle', 'flower', 'sun', 'fish', 'car', 'cloud', 'moon'];

const MOON_INNER = { cx: 0.6, r: Math.hypot(0.6, 1), a0: Math.atan2(1, -0.6), a1: Math.atan2(-1, -0.6) + Math.PI * 2 };

function star(ctx, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 1 : inner;
    const a = (Math.PI / points) * i - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

const PATHS = {
  star(ctx) { star(ctx); },
  heart(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, 0.85);
    ctx.bezierCurveTo(-1.25, 0.05, -0.6, -1.05, 0, -0.4);
    ctx.bezierCurveTo(0.6, -1.05, 1.25, 0.05, 0, 0.85);
    ctx.closePath();
  },
  circle(ctx) { ctx.beginPath(); ctx.arc(0, 0, 0.9, 0, Math.PI * 2); },
  flower(ctx) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      ctx.moveTo(Math.cos(a) * 0.55 + 0.42, Math.sin(a) * 0.55);
      ctx.arc(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.42, 0, Math.PI * 2);
    }
  },
  sun(ctx) {
    ctx.beginPath();
    ctx.arc(0, 0, 0.55, 0, Math.PI * 2);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      const b = 0.16;
      ctx.moveTo(Math.cos(a - b) * 0.68, Math.sin(a - b) * 0.68);
      ctx.lineTo(Math.cos(a) * 1, Math.sin(a) * 1);
      ctx.lineTo(Math.cos(a + b) * 0.68, Math.sin(a + b) * 0.68);
      ctx.closePath();
    }
  },
  fish(ctx) {
    ctx.beginPath();
    ctx.ellipse(-0.15, 0, 0.7, 0.45, 0, 0, Math.PI * 2);
    ctx.moveTo(0.45, 0);
    ctx.lineTo(1, -0.45);
    ctx.lineTo(1, 0.45);
    ctx.closePath();
  },
  car(ctx) {
    ctx.beginPath();
    ctx.roundRect(-1, -0.15, 2, 0.55, 0.15);
    ctx.roundRect(-0.55, -0.6, 1.1, 0.5, 0.18);
    ctx.moveTo(-0.33, 0.45);
    ctx.arc(-0.55, 0.45, 0.22, 0, Math.PI * 2);
    ctx.moveTo(0.77, 0.45);
    ctx.arc(0.55, 0.45, 0.22, 0, Math.PI * 2);
  },
  cloud(ctx) {
    ctx.beginPath();
    ctx.arc(-0.5, 0.12, 0.4, 0, Math.PI * 2);
    ctx.moveTo(0.55, -0.12);
    ctx.arc(0, -0.12, 0.55, 0, Math.PI * 2);
    ctx.moveTo(0.92, 0.12);
    ctx.arc(0.52, 0.12, 0.4, 0, Math.PI * 2);
    ctx.rect(-0.5, 0.12, 1.02, 0.4);
  },
  moon(ctx) {
    ctx.beginPath();
    ctx.arc(0, 0, 1, -Math.PI / 2, Math.PI / 2, true);
    ctx.arc(MOON_INNER.cx, 0, MOON_INNER.r, MOON_INNER.a0, MOON_INNER.a1, false);
    ctx.closePath();
  }
};

/**
 * Draw a shape.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} name one of SHAPES
 * @param {{x:number,y:number,r:number,color:string,rotation?:number,outline?:boolean}} o
 */
export function drawShape(ctx, name, { x, y, r, color, rotation = 0, outline = false }) {
  const path = PATHS[name] || PATHS.star;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(r, r);
  path(ctx);
  if (outline) {
    ctx.lineWidth = Math.max(3, r * 0.12) / r;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill(name === 'flower' || name === 'cloud' || name === 'car' || name === 'sun' ? 'nonzero' : 'evenodd');
    // small details
    if (name === 'flower') {
      ctx.beginPath(); ctx.arc(0, 0, 0.32, 0, Math.PI * 2); ctx.fillStyle = '#FFD43B'; ctx.fill();
    } else if (name === 'fish') {
      ctx.beginPath(); ctx.arc(-0.5, -0.1, 0.09, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    } else if (name === 'car') {
      ctx.fillStyle = '#2B2840';
      ctx.beginPath(); ctx.arc(-0.55, 0.45, 0.13, 0, Math.PI * 2); ctx.arc(0.55, 0.45, 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.roundRect(-0.42, -0.5, 0.36, 0.3, 0.06); ctx.roundRect(0.06, -0.5, 0.36, 0.3, 0.06); ctx.fill();
    }
  }
  ctx.restore();
}

export function randomShape() {
  return SHAPES[Math.floor(Math.random() * SHAPES.length)];
}
