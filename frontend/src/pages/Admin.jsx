import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Screen } from '../components/vanta/Screen';
import { NeonBox } from '../components/vanta/NeonBox';
import { PageHeader } from '../components/vanta/PageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';

const Panel = ({ children, testId }) => (
  <NeonBox cut={16} className="vx-panel" innerClassName="vx-panel-fill" data-testid={testId}>{children}</NeonBox>
);

const Overview = () => {
  const q = useQuery({ queryKey: ['admin-overview'], queryFn: () => api.get('/admin/overview').then((r) => r.data), refetchInterval: 30000 });
  const d = q.data;
  if (!d) return <p className="vx-muted">{q.isError ? errorMessage(q.error) : 'Loading…'}</p>;
  return (
    <Panel testId="admin-overview">
      <div className="vx-stat-grid">
        {Object.entries(d.counts).map(([k, v]) => <div key={k} className="vx-stat" data-testid={`admin-count-${k}`}><b>{v}</b><span>{k}</span></div>)}
      </div>
      <div className="vx-kv-list">
        <div className="vx-kv"><span>Database</span><b>{d.database.state} {d.database.latency_ms != null && `· ${d.database.latency_ms} ms`}</b></div>
        <div className="vx-kv"><span>AI engine</span><b data-testid="admin-ai-state">{d.ai_engine.state}</b></div>
        <div className="vx-kv"><span>AI endpoint</span><b>{d.ai_config.endpoint || 'not set'}</b></div>
        <div className="vx-kv"><span>AI model</span><b>{d.ai_config.model || 'not set'}</b></div>
        <div className="vx-kv"><span>Email (SMTP)</span><b>{d.email.state}</b></div>
        <div className="vx-kv"><span>Version / uptime</span><b>{d.version} · {Math.floor(d.uptime_seconds / 60)} min</b></div>
      </div>
      <p className="vx-muted">AI endpoints are configured on the server (AI_PROVIDER_BASE_URL, AI_DEFAULT_MODEL). Credentials are never sent to the browser.</p>
    </Panel>
  );
};

const Users = () => {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin-users'], queryFn: () => api.get('/admin/users').then((r) => r.data) });
  const update = async (id, patch) => {
    try { await api.patch(`/admin/users/${id}`, patch); qc.invalidateQueries({ queryKey: ['admin-users'] }); toast.success('User updated'); } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <Panel testId="admin-users">
      <p className="vx-muted">{q.data?.total ?? '…'} accounts</p>
      <div className="vx-user-list">
        {q.data?.users.map((u) => (
          <div key={u.id} className="vx-user-row" data-testid={`admin-user-${u.email}`}>
            <div><b>{u.name}</b><small>{u.email} · {u.account_type}</small></div>
            <div className="vx-user-actions">
              <button type="button" className={`vx-chip-btn ${u.role === 'admin' ? 'on' : ''}`} disabled={u.id === me.id}
                onClick={() => update(u.id, { role: u.role === 'admin' ? 'user' : 'admin' })} data-testid={`admin-role-toggle-${u.email}`}>{u.role}</button>
              <button type="button" className={`vx-chip-btn ${u.status === 'disabled' ? 'warn' : ''}`} disabled={u.id === me.id}
                onClick={() => update(u.id, { status: u.status === 'active' ? 'disabled' : 'active' })} data-testid={`admin-status-toggle-${u.email}`}>{u.status}</button>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
};

const Audit = () => {
  const q = useQuery({ queryKey: ['admin-audit'], queryFn: () => api.get('/admin/audit').then((r) => r.data.events) });
  return (
    <Panel testId="admin-audit">
      <ul className="vx-events">
        {q.data?.map((e) => <li key={e.id}><span>{e.action}</span><small>{new Date(e.created_at).toLocaleString()} · {e.ip || '-'} · {e.user_id?.slice(0, 8) || 'system'}</small></li>)}
      </ul>
    </Panel>
  );
};

export default function Admin() {
  return (
    <Screen testId="admin-screen" className="vx-page" wide>
      <PageHeader title="ADMINISTRATION" />
      <div className="vx-page-body">
        <Tabs defaultValue="overview" className="vx-tabs">
          <TabsList className="vx-tabs-list">
            <TabsTrigger value="overview" data-testid="admin-tab-overview">System</TabsTrigger>
            <TabsTrigger value="users" data-testid="admin-tab-users">Users</TabsTrigger>
            <TabsTrigger value="audit" data-testid="admin-tab-audit">Security log</TabsTrigger>
          </TabsList>
          <TabsContent value="overview"><Overview /></TabsContent>
          <TabsContent value="users"><Users /></TabsContent>
          <TabsContent value="audit"><Audit /></TabsContent>
        </Tabs>
      </div>
    </Screen>
  );
}

