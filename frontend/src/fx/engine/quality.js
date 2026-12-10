export const QUALITY = {
  low: { name: 'low', dpr: 0.7, particles: 140, seg: [70, 100], octaves: 3, bolts: 3, aa: false },
  medium: { name: 'medium', dpr: 1.25, particles: 380, seg: [120, 176], octaves: 4, bolts: 6, aa: false },
  high: { name: 'high', dpr: 2, particles: 800, seg: [170, 248], octaves: 5, bolts: 10, aa: true },
};

export function detectQuality() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (mem <= 2 || cores <= 2) return 'low';
  if (mobile) return 'medium';
  return cores >= 8 ? 'high' : 'medium';
}

export function resolveQuality(pref) {
  return pref && pref !== 'auto' ? pref : detectQuality();
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
