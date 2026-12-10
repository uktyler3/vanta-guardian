import { useEffect, useRef, useState } from 'react';
import { VantaEngine } from './engine/VantaEngine';
import { QUALITY, webglAvailable } from './engine/quality';
import { vanta, useVanta } from './vantaStore';

const DOWNGRADE = { high: 'medium', medium: 'low' };

function FallbackGuardian() {
  const [rect, setRect] = useState(null);
  useEffect(() => {
    let raf;
    const tick = () => {
      const el = vanta.get().anchor;
      setRect(el?.isConnected ? el.getBoundingClientRect() : null);
      raf = setTimeout(tick, 250);
    };
    tick();
    return () => clearTimeout(raf);
  }, []);
  if (!rect) return null;
  return (
    <img src="/assets/guardian/head_color.webp" alt="" aria-hidden className="vx-fallback-head"
      style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }} />
  );
}

export const VantaCanvas = () => {
  const ref = useRef(null);
  const { quality, qualityPref } = useVanta();
  const [ok] = useState(webglAvailable);

  useEffect(() => {
    if (!ok) return undefined;
    let engine;
    try {
      engine = new VantaEngine(ref.current, QUALITY[quality], () => {
        if (vanta.get().qualityPref === 'auto' && DOWNGRADE[quality]) vanta.setGraphics({ quality: DOWNGRADE[quality] });
      });
    } catch (e) {
      console.warn('WebGL engine unavailable', e);
    }
    return () => engine?.dispose();
  }, [quality, qualityPref, ok]);

  return (
    <>
      <canvas ref={ref} className="vx-canvas" aria-hidden data-testid="vanta-webgl-canvas" key={quality} />
      {!ok && <div className="vx-canvas vx-canvas-fallback" aria-hidden />}
      {!ok && <FallbackGuardian />}
    </>
  );
};
