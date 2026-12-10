import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

function framePath(w, h, i, c) {
  const p = [
    [i + c, i], [w * 0.28, i], [w * 0.32, i + 7], [w * 0.68, i + 7], [w * 0.72, i], [w - i - c, i], [w - i, i + c],
    [w - i, h * 0.38], [w - i - 5, h * 0.41], [w - i - 5, h * 0.59], [w - i, h * 0.62],
    [w - i, h - i - c], [w - i - c, h - i], [w * 0.72, h - i], [w * 0.68, h - i - 7], [w * 0.32, h - i - 7],
    [w * 0.28, h - i], [i + c, h - i], [i, h - i - c],
    [i, h * 0.62], [i + 5, h * 0.59], [i + 5, h * 0.41], [i, h * 0.38],
  ];
  return `M${p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')} Z`;
}

const NeonFrame = () => {
  const ref = useRef(null);
  const [size, setSize] = useState(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const d = size ? framePath(size.w, size.h, 3, 22) : '';
  const d2 = size ? framePath(size.w, size.h, 9, 18) : '';
  return (
    <div ref={ref} className="vx-frame" aria-hidden>
      {size && (
        <svg width={size.w} height={size.h}>
          <defs>
            <linearGradient id="vxFrameGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#b26bff" />
              <stop offset="45%" stopColor="#4d8dff" />
              <stop offset="100%" stopColor="#c86bff" />
            </linearGradient>
          </defs>
          <path d={d} className="vx-frame-glow" />
          <path d={d} className="vx-frame-line" />
          <path d={d2} className="vx-frame-inner" />
          <path d={d} pathLength="1000" className="vx-frame-current" />
          <path d={d} pathLength="1000" className="vx-frame-current b" />
        </svg>
      )}
    </div>
  );
};

export const Screen = ({ children, className = '', testId, wide = false }) => (
  <motion.main
    id="vanta-column"
    data-testid={testId}
    className={`vx-screen ${wide ? 'vx-screen-wide' : ''} ${className}`}
    initial={{ opacity: 0, scale: 0.985 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
  >
    <NeonFrame />
    {children}
  </motion.main>
);
