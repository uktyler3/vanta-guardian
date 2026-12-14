import { Navigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, CircleDot } from 'lucide-react';
import { Screen } from '../components/vanta/Screen';
import { NeonBox } from '../components/vanta/NeonBox';
import { PageHeader } from '../components/vanta/PageHeader';
import { ALL_SECTIONS } from '../components/vanta/navItems';
import { useSystemStatus } from '../components/vanta/status';
import { api } from '../lib/api';

const STATUS = { available: 'Available', needs_configuration: 'Needs configuration', planned: 'Not built yet' };
const STATE_TEXT = { online: 'Online', offline: 'Offline', not_configured: 'Not configured', unreachable: 'Unreachable', configured: 'Configured' };

const Row = ({ label, value, tone, testId }) => (
  <div className="vx-kv" data-testid={testId}><span>{label}</span><b className={`t-${tone}`}>{value}</b></div>
);

export const SystemPanel = () => {
  const q = useSystemStatus();
  const d = q.data;
  if (!d) return <p className="vx-muted">{q.isError ? 'API unreachable.' : 'Checking systems…'}</p>;
  const tone = (s) => (s === 'online' || s === 'configured' ? 'ok' : 'warn');
  return (
    <div className="vx-kv-list" data-testid="system-panel">
      <Row label="API" value="Online" tone="ok" testId="system-api" />
      <Row label="Database" value={`${STATE_TEXT[d.database.state]}${d.database.latency_ms != null ? ` · ${d.database.latency_ms} ms` : ''}`} tone={tone(d.database.state)} testId="system-database" />
      <Row label="AI engine" value={STATE_TEXT[d.ai_engine.state]} tone={tone(d.ai_engine.state)} testId="system-ai-engine" />
      {d.ai_engine.detail && <p className="vx-muted">{d.ai_engine.detail}</p>}
      <Row label="Email delivery" value={STATE_TEXT[d.email.state]} tone={tone(d.email.state)} testId="system-email" />
      <Row label="Version" value={d.version} tone="ok" testId="system-version" />
      <Row label="Uptime" value={`${Math.floor(d.uptime_seconds / 60)} min`} tone="ok" testId="system-uptime" />
    </div>
  );
};

const SecurityPanel = () => {
  const q = useQuery({ queryKey: ['activity'], queryFn: () => api.get('/account/activity').then((r) => r.data) });
  if (!q.data) return <p className="vx-muted">Loading activity…</p>;
  return (
    <div data-testid="security-panel">
      <Row label="Active sessions" value={q.data.active_sessions} tone="ok" testId="security-sessions" />
      <ul className="vx-events">
        {q.data.events.map((e) => (
          <li key={e.id}><Activity size={13} /><span>{e.action}</span><small>{new Date(e.created_at).toLocaleString()} · {e.ip}</small></li>
        ))}
      </ul>
    </div>
  );
};

export default function Section() {
  const { id } = useParams();
  const item = ALL_SECTIONS.find((s) => s.id === id);
  const q = useQuery({ queryKey: ['module', id], queryFn: () => api.get(`/system/modules/${id}`).then((r) => r.data.module), enabled: !!item });
  if (!item) return <Navigate to="/" replace />;
  if (id === 'chat') return <Navigate to="/chat" replace />;
  const m = q.data;
  const Icon = item.icon;
  return (
    <Screen testId={`section-${id}`} className="vx-page">
      <PageHeader title={item.label.toUpperCase()} />
      <div className="vx-page-body">
        <NeonBox cut={16} className="vx-panel" innerClassName="vx-panel-fill">
          <div className="vx-section-head">
            <span className="vx-section-icon"><Icon size={22} /></span>
            <div>
              <h3>{item.label}</h3>
              {m && <span className={`vx-chip s-${m.status}`} data-testid="section-status">{STATUS[m.status]}{m.status === 'planned' ? ` · Phase ${m.phase}` : ''}</span>}
            </div>
          </div>
          {m && <p className="vx-rich-text">{m.summary}</p>}
          {m?.requires?.length > 0 && (
            <>
              <h4 className="vx-h4">What it needs</h4>
              <ul className="vx-needs" data-testid="section-requirements">
                {m.requires.map((r) => <li key={r}><CircleDot size={12} /> {r}</li>)}
              </ul>
            </>
          )}
          {m?.status === 'planned' && <p className="vx-muted" data-testid="section-honesty-note">This section has not been built yet. VANTA will not pretend it works; it will be enabled in its development phase.</p>}
        </NeonBox>
        {id === 'system' && <NeonBox cut={16} className="vx-panel" innerClassName="vx-panel-fill"><h4 className="vx-h4">Live status</h4><SystemPanel /></NeonBox>}
        {id === 'security' && <NeonBox cut={16} className="vx-panel" innerClassName="vx-panel-fill"><h4 className="vx-h4">Recent account activity</h4><SecurityPanel /></NeonBox>}
      </div>
    </Screen>
  );
}

