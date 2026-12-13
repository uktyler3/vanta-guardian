import { useCallback, useEffect, useRef, useState } from 'react';
import { vanta } from '../fx/vantaStore';

// Live microphone capture driving the guardian "listening" state and waveforms (no audio leaves the device).
export function useMicrophone() {
  const [active, setActive] = useState(false);
  const [error, setError] = useState(null);
  const r = useRef({});

  const stop = useCallback(() => {
    const { stream, ctx, raf } = r.current;
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach((t) => t.stop());
    ctx?.close().catch(() => {});
    r.current = {};
    vanta.setFreq(null);
    vanta.setLevel(0);
    vanta.setMic(false);
    if (vanta.get().state === 'listening') vanta.setState('idle');
    setActive(false);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i] * data[i];
        vanta.setLevel(Math.min(1, Math.sqrt(sum / data.length) / 110));
        vanta.setFreq(data);
        r.current.raf = requestAnimationFrame(loop);
      };
      r.current = { stream, ctx };
      loop();
      vanta.setMic(true);
      vanta.setState('listening');
      setActive(true);
    } catch (e) {
      setError(e?.name === 'NotAllowedError' ? 'Microphone permission was denied.' : 'Microphone is not available on this device.');
    }
  }, []);

  useEffect(() => stop, [stop]);
  return { active, error, start, stop, toggle: () => (active ? stop() : start()) };
}



