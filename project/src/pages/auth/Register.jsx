import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, User, Eye, EyeOff, ArrowRight, Clock, Zap, BarChart3 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import CyberShieldVisual from '@/components/auth/CyberShieldVisual';
import DeveloperFooter from '@/components/common/DeveloperFooter';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '', terms: false });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.password) {
      setError('All fields are required.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.terms) {
      setError('Please accept the terms and conditions.');
      return;
    }

    setSubmitting(true);
    setError('');
    const res = await register({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      password: form.password,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      toast(res.error, 'error');
      return;
    }
    toast(`Account created for ${res.user.fullName}. You can sign in now.`, 'success');
    navigate('/login');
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
          <h2>Create your <span className="auth-headline-accent">ChronoGate</span> account.</h2>
          <p className="lead">
            Register an account to view assigned access windows, monitor active time remaining, and
            access protected resources on schedule.
          </p>
          <div className="auth-points">
            <div className="auth-point">
              <div className="auth-point-icon"><Clock size={18} /></div>
              <div><b>Scheduled windows</b><span>Access automatically activates on your assigned schedule.</span></div>
            </div>
            <div className="auth-point">
              <div className="auth-point-icon"><Zap size={18} /></div>
              <div><b>Real-time updates</b><span>Instant countdowns and live revocation enforcement.</span></div>
            </div>
            <div className="auth-point">
              <div className="auth-point-icon"><BarChart3 size={18} /></div>
              <div><b>Personal audit trail</b><span>Track every access grant, check, and history change.</span></div>
            </div>
          </div>
        </div>

        <p className="auth-footer-note">
          <ShieldCheck size={14} style={{ color: 'var(--secondary)', flexShrink: 0 }} />
          <span>Accounts are stored securely in MongoDB with bcrypt password hashing.</span>
        </p>
      </aside>

      <CyberShieldVisual />

      <main className="auth-main">
        <div className="card auth-card fade-in">
          <div className="auth-card-slashes" aria-hidden="true">
            <span /><span /><span />
          </div>
          <h1>Create account</h1>
          <p className="auth-sub">Register for a ChronoGate user account.</p>

          {error && (
            <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '10px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, marginBottom: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={submit}>
            <div className="field">
              <label>Full name</label>
              <div className="search-box">
                <User size={15} />
                <input className="input" placeholder="Jane Cooper" value={form.fullName} onChange={set('fullName')} disabled={submitting} />
              </div>
            </div>
            <div className="field">
              <label>Email address</label>
              <div className="search-box">
                <Mail size={15} />
                <input className="input" type="email" placeholder="you@company.com" value={form.email} onChange={set('email')} disabled={submitting} />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>Password</label>
                <div className="password-wrap">
                  <input className="input" type={show ? 'text' : 'password'} placeholder="••••••••" value={form.password} onChange={set('password')} disabled={submitting} />
                  <button type="button" className="password-toggle" onClick={() => setShow((s) => !s)} aria-label="Toggle password visibility">
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="field">
                <label>Confirm password</label>
                <input className="input" type={show ? 'text' : 'password'} placeholder="••••••••" value={form.confirm} onChange={set('confirm')} disabled={submitting} />
              </div>
            </div>
            <div className="field">
              <label>Account role</label>
              <input className="input" value="USER (assigned by default — no admin signup)" readOnly style={{ opacity: 0.75 }} />
            </div>

            <label className="checkbox-row" style={{ marginBottom: 16 }}>
              <input type="checkbox" checked={form.terms} onChange={set('terms')} disabled={submitting} />
              I agree to the terms and conditions
            </label>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create account'} <ArrowRight size={16} />
            </button>
          </form>

          <p className="auth-alt">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
        <DeveloperFooter compact />
      </main>
    </div>
  );
}
