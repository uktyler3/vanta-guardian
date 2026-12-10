import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';

export function useSystemStatus() {
  return useQuery({
    queryKey: ['system-status'],
    queryFn: () => api.get('/system/status').then((r) => r.data),
    refetchInterval: 30000,
    retry: 1,
  });
}

export function statusLabel(q, micActive) {
  if (micActive) return { text: 'LISTENING', tone: 'live' };
  if (q.isError) return { text: 'OFFLINE · RECONNECTING', tone: 'down' };
  if (!q.data) return { text: 'CONNECTING', tone: 'wait' };
  const ai = q.data.ai_engine?.state;
  if (ai === 'online') return { text: 'ONLINE · READY TO ASSIST', tone: 'ok' };
  if (ai === 'unreachable') return { text: 'ONLINE · AI ENGINE OFFLINE', tone: 'warn' };
  return { text: 'ONLINE · AI ENGINE NOT CONNECTED', tone: 'warn' };
}
