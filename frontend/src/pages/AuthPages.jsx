import { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Field } from '../components/ui.jsx';

function HangTag() {
  return (
    <svg className="auth-tag" viewBox="0 0 200 270" role="img" aria-label="A lost-property hang tag">
      <path d="M100 0 C100 30 70 40 100 62" fill="none" stroke="#17242A" strokeWidth="3" strokeLinecap="round" />
      <path d="M44 74 Q44 62 56 62 L144 62 Q156 62 156 74 L156 250 Q156 262 144 262 L56 262 Q44 262 44 250 Z" fill="#65C8C3" stroke="#17242A" strokeWidth="4" />
      <circle cx="100" cy="86" r="9" fill="#F0B85D" stroke="#17242A" strokeWidth="4" />
      <line x1="60" y1="118" x2="140" y2="118" stroke="#17242A" strokeWidth="3" strokeDasharray="6 6" />
      <text x="100" y="168" textAnchor="middle" fontFamily="Manrope, sans-serif" fontWeight="700" fontSize="25" fill="#17242A">Yours?</text>
      <rect x="64" y="190" width="72" height="8" rx="4" fill="#17242A" opacity=".85" />
      <rect x="74" y="208" width="52" height="8" rx="4" fill="#17242A" opacity=".45" />
    </svg>
  );
}

function AuthShell({ title, children, footer }) {
  return (
    <div className="auth">
      <section className="auth-art">
        <HangTag />
        <h1>Lost something on campus?</h1>
        <p>Someone may have just handed it in. Search the reports, claim what is yours, and get it back.</p>
      </section>
      <section className="auth-form">
        <div>
          <div className="brand"><span className="brand-mark" aria-hidden="true" />FindIt</div>
          <h2 style={{ fontSize: '1.7rem' }}>{title}</h2>
          {children}
          <p className="muted" style={{ marginTop: 18 }}>{footer}</p>
        </div>
      </section>
    </div>
  );
}

export function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { await login(form); nav(loc.state?.from || '/', { replace: true }); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Welcome back" footer={<>New here? <Link to="/register">Create an account</Link></>}>
      <form onSubmit={submit} noValidate>
        {error && <div className="alert" role="alert">{error}</div>}
        <Field label="Email" id="email"><input id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Password" id="password"><input id="password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <button className="btn btn-primary btn-lg" disabled={busy} style={{ width: '100%' }}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', studentId: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setError(''); setErrors({}); setBusy(true);
    try { await register(form); nav('/', { replace: true }); }
    catch (err) { setError(err.message); setErrors(err.details || {}); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Create your account" footer={<>Already registered? <Link to="/login">Sign in</Link></>}>
      <form onSubmit={submit} noValidate>
        {error && <div className="alert" role="alert">{error}</div>}
        <Field label="Full name" id="fullName" error={errors.fullName}><input id="fullName" autoComplete="name" value={form.fullName} onChange={set('fullName')} /></Field>
        <Field label="University email" id="email" error={errors.email}><input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Student ID" id="studentId" error={errors.studentId}><input id="studentId" value={form.studentId} onChange={set('studentId')} /></Field>
        <Field label="Password" id="password" error={errors.password} hint="At least 8 characters with a letter and a number."><input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></Field>
        <button className="btn btn-primary btn-lg" disabled={busy} style={{ width: '100%' }}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
