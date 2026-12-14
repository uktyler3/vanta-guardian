import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Screen } from '../components/vanta/Screen';
import { NeonBox } from '../components/vanta/NeonBox';
import { PageHeader } from '../components/vanta/PageHeader';
import { Switch } from '../components/ui/switch';
import { applyPreferences, useAuth } from '../context/AuthContext';
import { vanta, useVanta } from '../fx/vantaStore';
import { api, downloadFile, errorMessage } from '../lib/api';

const QUALITIES = ['auto', 'low', 'medium', 'high'];
const STATES = ['idle', 'listening', 'thinking', 'speaking', 'executing'];

const Panel = ({ title, children, testId }) => (
  <NeonBox cut={16} className="vx-panel" innerClassName="vx-panel-fill" data-testid={testId}>
    <h4 className="vx-h4">{title}</h4>
    {children}
  </NeonBox>
);

const Profile = () => {
  const { user, setSession } = useAuth();
  const [name, setName] = useState(user.name);
  const save = async (patch) => {
    try { setSession((await api.patch('/account/profile', patch)).data.user); toast.success('Profile saved'); } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <Panel title="PROFILE" testId="settings-profile">
      <p className="vx-muted" data-testid="settings-email">{user.email} · {user.role}</p>
      <div className="vx-inline">
        <input className="vx-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} data-testid="settings-name-input" aria-label="Name" />
        <button type="button" className="vx-ghost" onClick={() => save({ name })} data-testid="settings-name-save">Save</button>
      </div>
      <div className="vx-seg">
        {['personal', 'business'].map((t) => (
          <button key={t} type="button" className={user.account_type === t ? 'on' : ''} onClick={() => save({ account_type: t })} data-testid={`settings-type-${t}`}>{t}</button>
        ))}
      </div>
    </Panel>
  );
};

const Graphics = () => {
  const { user, setSession } = useAuth();
  const p = user.preferences;
  const update = async (patch) => {
    const next = { ...p, ...patch };
    applyPreferences(next);
    try { await api.put('/account/preferences', next); setSession({ ...user, preferences: next }); } catch (e) { toast.error(errorMessage(e)); }
  };
  const { quality } = useVanta();
  return (
    <Panel title="GRAPHICS & MOTION" testId="settings-graphics">
      <p className="vx-muted">Rendering now at <b data-testid="settings-active-quality">{quality}</b> quality. Auto lowers quality if the frame rate drops.</p>
      <div className="vx-seg four">
        {QUALITIES.map((q) => (
          <button key={q} type="button" className={p.graphics_quality === q ? 'on' : ''} onClick={() => update({ graphics_quality: q })} data-testid={`settings-quality-${q}`}>{q}</button>
        ))}
      </div>
      <label className="vx-switch-row">
        <span>Reduced motion</span>
        <Switch checked={p.reduced_motion} onCheckedChange={(v) => update({ reduced_motion: v })} data-testid="settings-reduced-motion-switch" />
      </label>
    </Panel>
  );
};

const StatePreview = () => {
  const { state } = useVanta();
  return (
    <Panel title="GUARDIAN STATES (PREVIEW)" testId="settings-state-preview">
      <p className="vx-muted">Preview each animation state. In normal use these follow real activity.</p>
      <div className="vx-seg five">
        {STATES.map((s) => (
          <button key={s} type="button" className={state === s ? 'on' : ''} onClick={() => vanta.setState(s)} data-testid={`settings-state-${s}`}>{s}</button>
        ))}
      </div>
    </Panel>
  );
};

const DataPrivacy = () => {
  const { logout } = useAuth();
  const nav = useNavigate();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState(false);
  const exportData = async () => {
    try {
      const r = await api.get('/account/export');
      downloadFile(`vanta-export-${Date.now()}.json`, JSON.stringify(r.data, null, 2), 'application/json');
    } catch (e) { toast.error(errorMessage(e)); }
  };
  const del = async () => {
    try { await api.delete('/account', { data: { password: pw } }); toast.success('Account deleted'); await logout(); nav('/login'); } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <Panel title="DATA & PRIVACY" testId="settings-data">
      <button type="button" className="vx-ghost" onClick={exportData} data-testid="settings-export-button">Export my data (JSON)</button>
      {!confirm ? (
        <button type="button" className="vx-ghost danger" onClick={() => setConfirm(true)} data-testid="settings-delete-button">Delete my account</button>
      ) : (
        <div className="vx-inline">
          <input type="password" className="vx-input" placeholder="Confirm with password" value={pw} onChange={(e) => setPw(e.target.value)} data-testid="settings-delete-password" />
          <button type="button" className="vx-ghost danger" onClick={del} data-testid="settings-delete-confirm">Delete</button>
        </div>
      )}
    </Panel>
  );
};

export default function Settings() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <Screen testId="settings-screen" className="vx-page">
      <PageHeader title="SETTINGS" />
      <div className="vx-page-body">
        <Profile />
        <Graphics />
        <StatePreview />
        <DataPrivacy />
        <Panel title="SESSION" testId="settings-session">
          <Link to="/preview" className="vx-ghost" data-testid="settings-preview-link">Open visual sample preview</Link>
          {user.role === 'admin' && <Link to="/admin" className="vx-ghost" data-testid="settings-admin-link">Open administration portal</Link>}
          <button type="button" className="vx-ghost" onClick={async () => { await logout(); nav('/login'); }} data-testid="settings-logout-button">Sign out</button>
        </Panel>
      </div>
    </Screen>
  );
}

