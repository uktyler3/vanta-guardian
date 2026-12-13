import { useEffect, useRef } from 'react';
import { vanta } from './vantaStore';

// Audio-reactive bars: uses live mic frequency data when available, otherwise follows VANTA's energy.
export const Waveform = ({ bars = 40, mirror = 'center', className = '', testId }) => {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c.getContext('2d');
    let raf;
    const vals = new Float32Array(bars);
    const resize = () => {
      const r = c.getBoundingClientRect();
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = r.width * pr;
      c.height = r.height * pr;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      const s = vanta.get();
      const t = now / 1000 * (s.reducedMotion ? 0.25 : 1);
      const { width: w, height: h } = c;
      ctx.clearRect(0, 0, w, h);
      const gap = w / bars;
      const bw = Math.max(1, gap * 0.42);
      for (let i = 0; i < bars; i += 1) {
        let pos = i / (bars - 1);
        if (mirror === 'left') pos = 1 - pos;
        const dist = mirror === 'center' ? Math.abs(pos - 0.5) * 2 : pos;
        let v;
        if (s.freq) {
          const idx = Math.floor(dist * (s.freq.length * 0.6));
          v = s.freq[idx] / 255;
        } else {
          const n = Math.sin(t * 3.1 + i * 0.7) * 0.5 + Math.sin(t * 5.3 + i * 1.9) * 0.3 + Math.sin(t * 1.7 + i * 0.3) * 0.2;
          v = (0.42 + s.energy * 0.55) * (0.25 + 0.75 * Math.abs(n)) + s.level * 0.8;
        }
        const env = mirror === 'center' ? 1 - dist * 0.6 : 0.25 + 0.75 * Math.pow(1 - dist, 0.6) * (0.75 + 0.25 * Math.sin(i * 2.3));
        vals[i] += (v * env - vals[i]) * 0.35;
        const bh = Math.max(h * 0.04, vals[i] * h * 0.95);
        const x = i * gap + (gap - bw) / 2;
        const y = (h - bh) / 2;
        const g = ctx.createLinearGradient(0, y, 0, y + bh);
        g.addColorStop(0, 'rgba(90,150,255,0.9)');
        g.addColorStop(0.5, 'rgba(235,215,255,1)');
        g.addColorStop(1, 'rgba(170,70,255,0.9)');
        ctx.fillStyle = 'rgba(150,80,255,0.18)';
        ctx.fillRect(x - bw, y - 2, bw * 3, bh + 4);
        ctx.fillStyle = g;
        ctx.fillRect(x, y, bw, bh);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [bars, mirror]);
  return <canvas ref={ref} className={`vx-wave ${className}`} aria-hidden data-testid={testId} />;
};


