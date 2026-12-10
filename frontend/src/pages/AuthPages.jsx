import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Screen } from '../components/vanta/Screen';
import { GuardianAnchor, NeonBox, VantaTitle } from '../components/vanta/NeonBox';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';

const Field = ({ label, id, ...props }) => (
  <label className="vx-field" htmlFor={id}>
    <span>{label}</span>
    <input id={id} className="vx-input" {...props} />
  </label>
);

const Shell = ({ title, children, testId }) => (
  <Screen testId={testId} className="vx-auth">
    <GuardianAnchor layout="compact" className="vx-anchor-auth" />
    <VantaTitle small sub="ONE AI. INFINITE POSSIBILITIES." />
    <NeonBox cut={16} className="vx-panel vx-auth-panel" innerClassName="vx-panel-fill">
      <h2 className="vx-panel-title">{title}</h2>
      {children}
    </NeonBox>
    <footer className="vx-footer">VANTA AI · ALWAYS HERE · ALWAYS EVOLVING</footer>
  </Screen>
);

const Submit = ({ busy, children, testId }) => (
  <NeonBox as="button" type="submit" shape="hex" current className="vx-primary" disabled={busy} data-testid={testId}>
    {busy ? 'Please wait…' : children}
  </NeonBox>
);

export function LoginPage() {
  const { setSession } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post('/auth/login', f);
      setSession(r.data.user);
      nav('/');
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <Shell title="SIGN IN" testId="login-screen">
      <form onSubmit={submit} className="vx-form">
        <Field label="Email" id="email" type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="login-email-input" />
        <Field label="Password" id="password" type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} data-testid="login-password-input" />
        <Submit busy={busy} testId="login-submit-button">ENTER VANTA</Submit>
      </form>
      <div className="vx-auth-links">
        <Link to="/forgot-password" data-testid="login-forgot-link">Forgot password?</Link>
        <Link to="/register" data-testid="login-register-link">Create account</Link>
      </div>
    </Shell>
  );
}

export function RegisterPage() {
  const { setSession } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', account_type: 'personal' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post('/auth/register', f);
      setSession(r.data.user);
      nav('/');
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <Shell title="CREATE ACCOUNT" testId="register-screen">
      <form onSubmit={submit} className="vx-form">
        <Field label="Name" id="name" required maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="register-name-input" />
        <Field label="Email" id="email" type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="register-email-input" />
        <Field label="Password (10+ chars, letters and numbers)" id="password" type="password" autoComplete="new-password" required minLength={10} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} data-testid="register-password-input" />
        <div className="vx-seg" role="radiogroup" aria-label="Account type">
          {['personal', 'business'].map((t) => (
            <button key={t} type="button" role="radio" aria-checked={f.account_type === t} className={f.account_type === t ? 'on' : ''}
              onClick={() => setF({ ...f, account_type: t })} data-testid={`register-type-${t}`}>{t}</button>
          ))}
        </div>
        <Submit busy={busy} testId="register-submit-button">CREATE ACCOUNT</Submit>
      </form>
      <div className="vx-auth-links"><Link to="/login" data-testid="register-login-link">Already have an account? Sign in</Link></div>
    </Shell>
  );
}

export function ForgotPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { setResult((await api.post('/auth/forgot-password', { email })).data); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <Shell title="RESET PASSWORD" testId="forgot-screen">
      {result ? (
        <div className="vx-form" data-testid="forgot-result">
          <p className="vx-rich-text">If an account exists for that email, a reset link has been issued. It is valid for 1 hour.</p>
          {result.delivery === 'not_configured' && (
            <p className="vx-rich-text vx-warn" data-testid="forgot-email-not-configured">Email delivery is not configured on this server yet, so the link was written to the server log for the administrator.</p>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="vx-form">
          <Field label="Email" id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} data-testid="forgot-email-input" />
          <Submit busy={busy} testId="forgot-submit-button">SEND RESET LINK</Submit>
        </form>
      )}
      <div className="vx-auth-links"><Link to="/login" data-testid="forgot-login-link">Back to sign in</Link></div>
    </Shell>
  );
}

export function ResetPage() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { token: params.get('token') || '', password: pw });
      toast.success('Password updated. Please sign in.');
      nav('/login');
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <Shell title="NEW PASSWORD" testId="reset-screen">
      <form onSubmit={submit} className="vx-form">
        <Field label="New password" id="password" type="password" autoComplete="new-password" required minLength={10} value={pw} onChange={(e) => setPw(e.target.value)} data-testid="reset-password-input" />
        <Submit busy={busy} testId="reset-submit-button">UPDATE PASSWORD</Submit>
      </form>
    </Shell>
  );
}
