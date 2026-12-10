import { useCallback, useEffect, useState } from 'react';

// Shared gradients/filters for every chrome frame (rendered once in App).
export const ChromeDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
    <defs>
      <linearGradient id="vxChrome" x1="0" y1="0" x2="0.15" y2="1">
        <stop offset="0" stopColor="#4b3f86" /><stop offset=".16" stopColor="#e4deff" /><stop offset=".3" stopColor="#7b6cd0" />
        <stop offset=".5" stopColor="#140d30" /><stop offset=".66" stopColor="#8f82ea" /><stop offset=".84" stopColor="#f6f2ff" />
        <stop offset="1" stopColor="#3f3388" />
      </linearGradient>
      <linearGradient id="vxNeon" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#c27bff" /><stop offset=".5" stopColor="#3f86ff" /><stop offset="1" stopColor="#b25cff" />
      </linearGradient>
      <linearGradient id="vxGlass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#24104f" stopOpacity=".94" /><stop offset=".5" stopColor="#0a0420" stopOpacity=".95" />
        <stop offset="1" stopColor="#140a3a" stopOpacity=".96" />
      </linearGradient>
      <filter id="vxBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" /></filter>
    </defs>
  </svg>
);

export function shapePath(shape, w, h, i, c) {
  const s = c * 0.4;
  let p;
  if (shape === 'hex') {
    const e = Math.min(c * 1.6, h / 2);
    p = [[i + e, i], [w - i - e, i], [w - i, h / 2], [w - i - e, h - i], [i + e, h - i], [i, h / 2]];
  } else if (shape === 'tailR' || shape === 'tailL') {
    const b = h - 9;
    p = [[i + c, i], [w - i - s, i], [w - i, i + s], [w - i, b - i - c], [w - i - c, b - i], [i + s, b - i], [i, b - i - s], [i, i + c]];
    if (shape === 'tailR') p.splice(5, 0, [w - i - c - 6, b - i], [w - i - c - 2, h - i], [w - i - c - 16, b - i]);
    else p.splice(5, 0, [i + 30, b - i], [i + 14, h - i], [i + 20, b - i]);
  } else {
    p = [[i + c, i], [w - i - s, i], [w - i, i + s], [w - i, h - i - c], [w - i - c, h - i], [i + s, h - i], [i, h - i - s], [i, i + c]];
  }
  return `M${p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')} Z`;
}

export const ChromeSvg = ({ w, h, shape = 'cut', cut = 10, weight = 1, current = false }) => {
  const outer = shapePath(shape, w, h, 2 * weight, cut);
  const inner = shapePath(shape, w, h, 4.6 * weight, Math.max(2, cut - 2));
  return (
    <svg className="vx-chrome" width={w} height={h} aria-hidden>
      <path d={outer} className="vx-c-glow" style={{ strokeWidth: 4 * weight }} />
      <path d={inner} className="vx-c-fill" />
      <path d={outer} className="vx-c-metal" style={{ strokeWidth: 2.6 * weight }} />
      <path d={inner} className="vx-c-neon" />
      {current && <path d={outer} pathLength="1000" className="vx-c-run" />}
    </svg>
  );
};

export function useSize() {
  const [node, setNode] = useState(null);
  const [size, setSize] = useState(null);
  useEffect(() => {
    if (!node) return undefined;
    const ro = new ResizeObserver(() => setSize({ w: node.offsetWidth, h: node.offsetHeight }));
    ro.observe(node);
    return () => ro.disconnect();
  }, [node]);
  const ref = useCallback((n) => setNode(n), []);
  return [ref, size];
}
