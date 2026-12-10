import { useEffect, useRef } from 'react';
import { QUALITY } from './engine/quality';
import { vanta } from './vantaStore';

function path(x1, y1, x2, y2, disp, detail, out) {
  if (disp < detail) { out.push([x2, y2]); return; }
  const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * disp;
  const my = (y1 + y2) / 2 + (Math.random() - 0.5) * disp;
  path(x1, y1, mx, my, disp / 2, detail, out);
  path(mx, my, x2, y2, disp / 2, detail, out);
}

function bolt(x1, y1, x2, y2, scale) {
  const main = [[x1, y1]];
  const len = Math.hypot(x2 - x1, y2 - y1);
  path(x1, y1, x2, y2, len * 0.35, 3, main);
  const branches = [];
  for (let i = 0; i < 3; i += 1) {
    if (Math.random() < 0.6) {
      const [bx, by] = main[Math.floor(Math.random() * main.length * 0.8)];
      const ang = Math.random() * Math.PI * 2;
      const bl = len * (0.15 + Math.random() * 0.3);
      const b = [[bx, by]];
      path(bx, by, bx + Math.cos(ang) * bl, by + Math.sin(ang) * bl, bl * 0.4, 3, b);
      branches.push(b);
    }
  }
  const max = 0.18 + Math.random() * 0.35;
  return { main, branches, life: max, max, hue: Math.random() < 0.55 ? 'blue' : 'purple', w: scale };
}

const COLORS = { blue: ['rgba(40,120,255,', 'rgba(120,190,255,'], purple: ['rgba(150,60,255,', 'rgba(210,150,255,'] };

function stroke(ctx, pts, width, color) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function spawn(w, h, col, anchor) {
  const r = Math.random();
  if (anchor && r < 0.58) {
    const a = anchor.getBoundingClientRect();
    const cx = a.left + a.width / 2;
    const cy = a.top + a.height * 0.45;
    const ang = Math.random() * Math.PI * 2;
    const r1 = a.height * (0.28 + Math.random() * 0.14);
    const r2 = r1 + a.height * (0.2 + Math.random() * 0.35);
    return bolt(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1, cx + Math.cos(ang + 0.5) * r2, cy + Math.sin(ang + 0.5) * r2, 1.15);
  }
  const left = Math.random() < 0.5;
  const x = left ? col.left + Math.random() * 40 : col.right - Math.random() * 40;
  const y = Math.random() * h;
  const dy = (Math.random() * 0.3 + 0.12) * h * (Math.random() < 0.5 ? -1 : 1);
  return bolt(x, y, x + (left ? 1 : -1) * Math.random() * 90, y + dy, 1.3);
}

export const LightningLayer = () => {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c.getContext('2d');
    let bolts = [];
    let raf;
    let last = performance.now();
    let timer = 0;
    const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (document.hidden) return;
      const s = vanta.get();
      ctx.clearRect(0, 0, c.width, c.height);
      if (s.reducedMotion) return;
      const maxB = Math.round((QUALITY[s.quality]?.bolts || 6) * (1 + s.energy));
      const interval = 0.3 - s.energy * 0.24 - s.level * 0.15;
      timer -= dt;
      const minB = 2 + Math.round(s.energy * 4);
      if ((timer <= 0 && bolts.length < maxB) || bolts.length < minB) {
        const colEl = document.getElementById('vanta-column');
        const col = colEl ? colEl.getBoundingClientRect() : { left: 0, right: c.width };
        bolts.push(spawn(c.width, c.height, col, s.anchor?.isConnected ? s.anchor : null));
        if (Math.random() < 0.25 + s.energy * 0.3) vanta.flash(0.35 + s.energy * 0.4);
        timer = Math.max(0.04, interval) * (0.5 + Math.random());
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      bolts = bolts.filter((b) => (b.life -= dt) > 0);
      for (const b of bolts) {
        const a = (b.life / b.max) * (0.6 + Math.random() * 0.4);
        const [c1, c2] = COLORS[b.hue];
        for (const p of [b.main, ...b.branches]) {
          const k = p === b.main ? 1 : 0.55;
          stroke(ctx, p, 14 * b.w * k, `${c1}${0.1 * a})`);
          stroke(ctx, p, 4.5 * b.w * k, `${c1}${0.6 * a})`);
          stroke(ctx, p, 1.4 * b.w * k, `${c2}${1.0 * a})`);
          stroke(ctx, p, 0.6 * b.w * k, `rgba(255,255,255,${0.9 * a})`);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="vx-lightning" aria-hidden data-testid="vanta-lightning-layer" />;
};
