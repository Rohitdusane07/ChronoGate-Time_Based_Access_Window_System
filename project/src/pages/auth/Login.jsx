import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Mail, Lock, Eye, EyeOff, LogIn, UserCog, Clock,
  Zap, BarChart3, ArrowRight, User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import CyberShieldVisual from '@/components/auth/CyberShieldVisual';
import DeveloperFooter from '@/components/common/DeveloperFooter';

export default function Login() {
  const { login, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState('USER');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setPassword('');
    setIdentifier(nextMode === 'ADMIN' ? 'Admin' : '');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError(mode === 'ADMIN' ? 'Please enter administrator username and password.' : 'Please enter both email/username and password.');
      return;
    }
    setSubmitting(true);
    setError('');
    const res = await login(identifier.trim(), password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      toast(res.error, 'error');
      return;
    }

    if (mode === 'ADMIN' && res.user.role !== 'ADMIN') {
      await logout();
      const msg = 'This account does not have administrator privileges.';
      setError(msg);
      toast(msg, 'error');
      return;
    }

    toast(`Welcome back, ${res.user.fullName.split(' ')[0]}!`, 'success');
    navigate('/');
  };

  return (
    <div className="auth-shell">
      <div className="auth-tech-slashes auth-slashes-tr" aria-hidden="true">
        <span /><span /><span /><span /><span />
      </div>
      <div className="auth-tech-slashes auth-slashes-br" aria-hidden="true">
        <span /><span /><span /><span /><span />
      </div>

      <aside className="auth-aside">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="logo-mark"><ShieldCheck size={21} /></div>
          <div className="logo-text">
            <b style={{ fontSize: 20 }}>ChronoGate</b>
            <span>Time-Based Access Control</span>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2>
            Access that <span className="auth-headline-accent">only</span> opens when it should.
          </h2>
          <p className="lead">
            ChronoGate lets administrators grant precise time-windowed access to protected resources —
            automatically active, expiring and revoking on schedule.
          </p>
          <div className="auth-points">
            <div className="auth-point">
              <div className="auth-point-icon"><Clock size={18} /></div>
              <div><b>Scheduled windows</b><span>Grant access for exact start and end times.</span></div>
            </div>
            <div className="auth-point">
              <div className="auth-point-icon"><Zap size={18} /></div>
              <div><b>Automatic expiry</b><span>Windows close themselves — nothing left open by accident.</span></div>
            </div>
            <div className="auth-point">
              <div className="auth-point-icon"><BarChart3 size={18} /></div>
              <div><b>Full audit trail</b><span>Every grant, denial and revocation is logged.</span></div>
            </div>
          </div>
        </div>

        <p className="auth-footer-note">
          <ShieldCheck size={14} style={{ color: 'var(--secondary)', flexShrink: 0 }} />
          <span>Protected by server-side JWT authentication, bcrypt hashing, and MongoDB persistence.</span>
        </p>
      </aside>

      <CyberShieldVisual />

      <main className="auth-main">
        <div className="card auth-card fade-in">
          <div className="auth-card-slashes" aria-hidden="true">
            <span /><span /><span />
          </div>
          <h1>{mode === 'ADMIN' ? 'Admin Sign in' : 'Welcome back'}</h1>
          <p className="auth-sub">
            {mode === 'ADMIN'
              ? 'Sign in with your administrator username and password.'
              : 'Sign in to your ChronoGate account to manage access windows.'}
          </p>

          <div className="segment mb-16" style={{ width: '100%', display: 'flex' }}>
            <button
              type="button"
              className={`segment-btn ${mode === 'USER' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => switchMode('USER')}
              disabled={submitting}
            >
              <LogIn size={14} /> User Login
            </button>
            <button
              type="button"
              className={`segment-btn ${mode === 'ADMIN' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => switchMode('ADMIN')}
              disabled={submitting}
            >
              <UserCog size={14} /> Admin Login
            </button>
          </div>

          {error && (
            <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '10px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, marginBottom: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={submit}>
            <div className="field">
              <label>{mode === 'ADMIN' ? 'Admin Username' : 'Email or Username'}</label>
              <div className="search-box">
                {mode === 'ADMIN' ? <User size={15} /> : <Mail size={15} />}
                <input
                  className="input"
                  type="text"
                  autoComplete="username"
                  placeholder={mode === 'ADMIN' ? 'Admin' : 'you@company.com'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>
            <div className="field">
              <label>Password</label>
              <div className="password-wrap">
                <Lock size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="input" type={show ? 'text' : 'password'} placeholder="••••••••"
                  value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingLeft: 34 }}
                  disabled={submitting}
                />
                <button type="button" className="password-toggle" onClick={() => setShow((s) => !s)} aria-label="Toggle password visibility">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <label className="checkbox-row">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Remember me
              </label>
              <span className="link" style={{ fontSize: 13, cursor: 'pointer' }} onClick={() => toast('Contact your ChronoGate administrator to reset your password.', 'info')}>
                Forgot password?
              </span>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {mode === 'ADMIN' ? <UserCog size={17} /> : <LogIn size={17} />}
              {submitting ? 'Signing in…' : mode === 'ADMIN' ? 'Sign in as Admin' : 'Sign in'}
            </button>
          </form>

          {mode === 'USER' ? (
            <p className="auth-alt">
              Don&apos;t have an account? <Link to="/register">Create one <ArrowRight size={12} style={{ display: 'inline' }} /></Link>
            </p>
          ) : (
            <p className="auth-alt" style={{ color: 'var(--text-faint)' }}>
              Administrator access only — no admin registration or signup.
            </p>
          )}
        </div>
        <DeveloperFooter compact />
      </main>
    </div>
  );
}
