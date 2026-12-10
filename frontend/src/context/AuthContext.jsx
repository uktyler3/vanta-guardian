import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { vanta } from '../fx/vantaStore';
import { resolveQuality } from '../fx/engine/quality';

const AuthContext = createContext(null);
const systemReduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function applyPreferences(p) {
  if (!p) return;
  vanta.setGraphics({
    qualityPref: p.graphics_quality,
    quality: resolveQuality(p.graphics_quality),
    reducedMotion: !!p.reduced_motion || systemReduced(),
  });
  document.documentElement.classList.toggle('vx-lowfx', p.graphics_quality === 'low' || !!p.reduced_motion);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const setSession = useCallback((u) => {
    setUser(u);
    if (u) applyPreferences(u.preferences);
  }, []);

  useEffect(() => {
    api.get('/auth/me')
      .then((r) => setSession(r.data.user))
      .catch(() => setUser(null))
      .finally(() => {
        setReady(true);
        document.getElementById('vanta-splash')?.classList.add('hide');
      });
  }, [setSession]);

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    setUser(null);
    localStorage.removeItem('vanta.conversation');
  }, []);

  return <AuthContext.Provider value={{ user, ready, setSession, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
