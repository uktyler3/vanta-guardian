import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { vanta } from './vantaStore';

function boltPoints() {
  const pts = [];
  let x = 10 + Math.random() * 20;
  for (let y = 0; y <= 100; y += 6) {
    pts.push(`${x.toFixed(1)},${y}`);
    x += (Math.random() - 0.35) * 16;
  }
  return pts.join(' ');
}

// Cinematic electrical flash between top-level screens.
export const ElectricTransition = () => {
  const { pathname } = useLocation();
  const [key, setKey] = useState(0);
  const [pts, setPts] = useState('');
  const prev = useRef(pathname);
  useEffect(() => {
    if (prev.current === pathname) return;
    prev.current = pathname;
    setPts(boltPoints());
    setKey((k) => k + 1);
    vanta.flash(1);
  }, [pathname]);
  if (!key) return null;
  return (
    <div key={key} className="vx-transition" aria-hidden data-testid="electric-transition">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points={pts} className="vx-transition-bolt glow" />
        <polyline points={pts} className="vx-transition-bolt" />
      </svg>
    </div>
  );
};
