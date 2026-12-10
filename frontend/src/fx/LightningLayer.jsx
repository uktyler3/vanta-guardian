import { useEffect, useRef } from 'react';
import { QUALITY } from './engine/quality';
import { vanta } from './vantaStore';

function subdivide(x1, y1, x2, y2, disp, detail, out) {
  if (disp < detail) { out.push([x2, y2]); return; }
  const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * disp;
  const my = (y1 + y2) / 2 + (Math.random() - 0.5) * disp;
  subdivide(x1, y1, mx, my, disp / 2, detail, out);
  subdivide(mx, my, x2, y2, disp / 2, detail, out);
}

function makePath(x1, y1, x2, y2, rough) {
  const pts = [[x1, y1]];
  subdivide(x1, y1, x2, y2, Math.hypot(x2 - x1, y2 - y1) * rough, 2.5, pts);
  return pts;
}

function makeBolt(x1, y1, x2, y2, width) {
  const b = { x1, y1, x2, y2, width, max: 0.22 + Math.random() * 0.4, regen: 0, hue: Math.random() < 0.5 ? 0 : 1 };
  b.life = b.max;
  rebuild(b);
  return b;
}

function rebuild(b) {
  b.main = makePath(b.x1, b.y1, b.x2, b.y2, 0.32);
  b.branches = [];
  const len = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
  const count = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i += 1) {
    const idx = Math.floor(Math.random() * b.main.length * 0.85);
    const [bx, by] = b.main[idx];
    const dir = Math.atan2(b.y2 - b.y1, b.x2 - b.x1) + (Math.random() - 0.5) * 1.8;
    const bl = len * (0.12 + Math.random() * 0.32);
    b.branches.push({ pts: makePath(bx, by, bx + Math.cos(dir) * bl, by + Math.sin(dir) * bl, 0.4), start: idx / b.main.length });
  }
}

const HUES = [
  { glow: '90,130,255', mid: '120,175,255', core: '235,245,255' },
  { glow: '160,70,255', mid: '200,140,255', core: '250,238,255' },
];

function drawTapered(ctx, pts, w0, w1, color) {
  const n = pts.length - 1;
  const step = Math.max(1, Math.floor(n / 10));
  for (let i = 0; i < n; i += step) {
    const end = Math.min(n, i + step);
    ctx.beginPath();
    ctx.moveTo(pts[i][0], pts[i][1]);
    for (let j = i + 1; j <= end; j += 1) ctx.lineTo(pts[j][0], pts[j][1]);
    ctx.lineWidth = w0 + (w1 - w0) * (i / n);
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

function spawn(col, anchor, h) {
  if (anchor && Math.random() < 0.6) {
    const a = anchor.getBoundingClientRect();
    const cx = a.left + a.width / 2;
    const cy = a.top + a.height * 0.45;
    const ang = Math.random() * Math.PI * 2;
    const r1 = a.height * (0.4 + Math.random() * 0.1);
    const r2 = r1 + a.height * (0.2 + Math.random() * 0.4);
    const twist = (Math.random() - 0.5) * 0.7;
    return makeBolt(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1, cx + Math.cos(ang + twist) * r2, cy + Math.sin(ang + twist) * r2, 1.1);
  }
  const left = Math.random() < 0.5;
  const x = left ? col.left + Math.random() * 46 : col.right - Math.random() * 46;
  const y = Math.random() * h;
  const dy = (Math.random() * 0.3 + 0.12) * h * (Math.random() < 0.5 ? -1 : 1);
  return makeBolt(x, y, x + (left ? 1 : -1) * Math.random() * 100, y + dy, 1.35);
}

function setup(c, scale) {
  const ctx = c.getContext('2d');
  c.width = Math.round(window.innerWidth * scale);
  c.height = Math.round(window.innerHeight * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return ctx;
}

// Two canvases: a crisp high-DPI core layer and a half-resolution CSS-blurred bloom layer.
export const LightningLayer = () => {
  const coreRef = useRef(null);
  const glowRef = useRef(null);
  useEffect(() => {
    let core;
    let glow;
    const resize = () => {
      core = setup(coreRef.current, Math.min(window.devicePixelRatio || 1, 2));
      glow = setup(glowRef.current, 0.5);
    };
    resize();
    window.addEventListener('resize', resize);
    let bolts = [];
    let raf;
    let last = performance.now();
    let timer = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (document.hidden) return;
      const s = vanta.get();
      const W = window.innerWidth;
      const H = window.innerHeight;
      core.clearRect(0, 0, W, H);
      glow.clearRect(0, 0, W, H);
      if (s.reducedMotion) return;
      const maxB = Math.round((QUALITY[s.quality]?.bolts || 6) * (1 + s.energy));
      const minB = 2 + Math.round(s.energy * 4);
      timer -= dt;
      if ((timer <= 0 && bolts.length < maxB) || bolts.length < minB) {
        const colEl = document.getElementById('vanta-column');
        const col = colEl ? colEl.getBoundingClientRect() : { left: 0, right: W };
        bolts.push(spawn(col, s.anchor?.isConnected ? s.anchor : null, H));
        if (Math.random() < 0.2 + s.energy * 0.3) vanta.flash(0.3 + s.energy * 0.45);
        timer = Math.max(0.04, 0.3 - s.energy * 0.24 - s.level * 0.15) * (0.5 + Math.random());
      }
      core.globalCompositeOperation = 'lighter';
      glow.globalCompositeOperation = 'lighter';
      bolts = bolts.filter((b) => (b.life -= dt) > 0);
      for (const b of bolts) {
        b.regen -= dt;
        if (b.regen <= 0) { rebuild(b); b.regen = 0.05 + Math.random() * 0.07; }
        const life = b.life / b.max;
        const a = Math.min(1, life * 2.2) * (0.55 + Math.random() * 0.45);
        const hue = HUES[b.hue];
        const w = b.width;
        drawTapered(glow, b.main, 16 * w, 6 * w, `rgba(${hue.glow},${0.5 * a})`);
        drawTapered(core, b.main, 4 * w, 1.2 * w, `rgba(${hue.mid},${0.55 * a})`);
        drawTapered(core, b.main, 1.6 * w, 0.5 * w, `rgba(${hue.core},${a})`);
        for (const br of b.branches) {
          const bw = w * (1 - br.start * 0.6) * 0.6;
          drawTapered(glow, br.pts, 9 * bw, 2 * bw, `rgba(${hue.glow},${0.35 * a})`);
          drawTapered(core, br.pts, 2.4 * bw, 0.4 * bw, `rgba(${hue.mid},${0.5 * a})`);
          drawTapered(core, br.pts, 1 * bw, 0.25 * bw, `rgba(${hue.core},${0.85 * a})`);
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return (
    <>
      <canvas ref={glowRef} className="vx-lightning vx-lightning-glow" aria-hidden />
      <canvas ref={coreRef} className="vx-lightning" aria-hidden data-testid="vanta-lightning-layer" />
    </>
  );
};
