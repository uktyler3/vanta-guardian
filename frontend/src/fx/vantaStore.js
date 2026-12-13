import { useSyncExternalStore } from 'react';

// Shared live state for every visual layer. Per-frame values (level, energy, freq) are read directly, not via React.
const store = {
  state: 'idle',
  energy: 0.22,
  level: 0,
  freq: null,
  flash: 0,
  pointer: { x: 0, y: 0 },
  anchor: null,
  layout: 'home',
  quality: 'medium',
  qualityPref: 'auto',
  reducedMotion: typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  micActive: false,
};
const listeners = new Set();
let snap = { ...store };

function emit() {
  snap = { state: store.state, layout: store.layout, quality: store.quality, qualityPref: store.qualityPref,
    reducedMotion: store.reducedMotion, micActive: store.micActive };
  listeners.forEach((l) => l());
}

export const vanta = {
  get: () => store,
  setState(s) { if (store.state !== s) { store.state = s; store.flash = Math.max(store.flash, 0.6); emit(); } },
  setLevel(l) { store.level = l; },
  setFreq(f) { store.freq = f; },
  setMic(on) { store.micActive = on; emit(); },
  flash(v = 1) { store.flash = Math.max(store.flash, v); },
  setAnchor(el, layout) { store.anchor = el; if (layout) store.layout = layout; emit(); },
  clearAnchor(el) { if (store.anchor === el) { store.anchor = null; emit(); } },
  setGraphics({ quality, qualityPref, reducedMotion }) {
    if (quality) store.quality = quality;
    if (qualityPref) store.qualityPref = qualityPref;
    if (typeof reducedMotion === 'boolean') store.reducedMotion = reducedMotion;
    emit();
  },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

snap = { ...snap };
emit();

export function useVanta() {
  return useSyncExternalStore(vanta.subscribe, () => snap);
}

