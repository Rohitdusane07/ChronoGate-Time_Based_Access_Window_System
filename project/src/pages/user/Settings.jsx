import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import { useToast } from '@/context/ToastContext';
import { useTheme } from '@/context/ThemeContext';
import { initials } from '@/utils/helpers';
import {
  User, Camera, Sun, Moon, Bell, ShieldCheck, LogOut, RotateCcw, Mail, Smartphone,
} from 'lucide-react';

export default function Settings() {
  const { user, logout } = useAuth();
  const { updateUser } = useAppData();
  const { isDark, toggleTheme, resetTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [displayName, setDisplayName] = useState(user.fullName);
  const [avatar, setAvatar] = useState(user.avatar || null);
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState(() => {
    try { return JSON.parse(localStorage.getItem('chronogate-prefs')) || { expiring: true, grants: true, revoked: true, email: false }; }
    catch { return { expiring: true, grants: true, revoked: true, email: false }; }
  });

  const savePrefs = (next) => {
    setPrefs(next);
    try { localStorage.setItem('chronogate-prefs', JSON.stringify(next)); } catch { /* ignore */ }
  };

  const saveProfile = async () => {
    if (!displayName.trim()) {
      toast('Display name cannot be empty.', 'error');
      return;
    }
    setSaving(true);
    const res = await updateUser(user.id, { fullName: displayName.trim(), avatar });
    setSaving(false);
    if (!res.ok) {
      toast(res.error || 'Failed to update profile.', 'error');
      return;
    }
    toast('Profile updated successfully.', 'success');
  };

  const onPickAvatar = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300 * 1024) {
      toast('Please choose an image under 300 KB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatar(reader.result);
    reader.readAsDataURL(file);
  };

  const Toggle = ({ label, desc, on, onChange }) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '12px 0', borderBottom: '1px dashed var(--border)' }}>
      <div>
        <b style={{ fontSize: 13.5 }}>{label}</b>
        <div className="cell-soft">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!on)}
        aria-pressed={on}
        style={{
          width: 44, height: 24, borderRadius: 999, border: 'none', cursor: 'pointer', flexShrink: 0,
          background: on ? 'var(--primary)' : 'var(--border-strong)', position: 'relative', transition: 'background 0.2s',
        }}
      >
        <span style={{
          position: 'absolute', top: 3, left: on ? 23 : 3, width: 18, height: 18, borderRadius: '50%',
          background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
        }} />
      </button>
    </div>
  );

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="sub">Manage your profile, appearance and notification preferences.</p>
        </div>
      </div>

      <div className="grid grid-half">
        <div>
          <div className="card mb-16">
            <div className="card-head"><div className="card-title"><User size={17} /> Profile</div></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
              {avatar ? (
                <img src={avatar} alt="Profile preview" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <span className="avatar avatar-lg" style={{ background: user.avatarColor }}>{initials(user.fullName)}</span>
              )}
              <div>
                <button className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
                  <Camera size={14} /> Change picture
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPickAvatar} />
                <div className="cell-soft" style={{ marginTop: 6 }}>Saved to your MongoDB profile (under 300 KB).</div>
              </div>
            </div>
            <div className="field">
              <label>Display name</label>
              <input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div className="field">
              <label>Email (read-only)</label>
              <div className="search-box">
                <Mail size={15} />
                <input className="input" value={user.email} readOnly style={{ opacity: 0.7 }} />
              </div>
            </div>
            <button className="btn btn-primary" onClick={saveProfile} disabled={saving}>
              {saving ? 'Saving…' : 'Save profile'}
            </button>
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title"><ShieldCheck size={17} /> Security information</div></div>
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span style={{ color: 'var(--text-soft)' }}>Account role</span><b>{user.role}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span style={{ color: 'var(--text-soft)' }}>Account status</span><b>{user.accountStatus || 'ACTIVE'}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span style={{ color: 'var(--text-soft)' }}>User ID</span><b className="mono">{user.id}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span style={{ color: 'var(--text-soft)' }}>Session type</span><b>JWT HTTP-Only Cookie</b>
              </div>
              <div style={{ background: 'var(--success-soft)', color: 'var(--success)', padding: '10px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 600, display: 'flex', gap: 8, alignItems: 'center' }}>
                <ShieldCheck size={15} /> Authenticated session enforced by Express JWT &amp; MongoDB access policies.
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="card mb-16">
            <div className="card-head"><div className="card-title">{isDark ? <Moon size={17} /> : <Sun size={17} />} Appearance</div></div>
            <Toggle
              label={isDark ? 'Dark cybersecurity theme' : 'Light colorful theme'}
              desc="Switch the entire application between themes."
              on={isDark}
              onChange={toggleTheme}
            />
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <button className={`btn ${isDark ? 'btn-primary' : 'btn-outline'}`} onClick={() => !isDark && toggleTheme()}><Moon size={14} /> Dark</button>
              <button className={`btn ${!isDark ? 'btn-primary' : 'btn-outline'}`} onClick={() => isDark && toggleTheme()}><Sun size={14} /> Light</button>
              <button className="btn btn-ghost" onClick={resetTheme}><RotateCcw size={14} /> Reset</button>
            </div>
          </div>

          <div className="card mb-16">
            <div className="card-head"><div className="card-title"><Bell size={17} /> Notification preferences</div></div>
            <Toggle label="Window expiring soon" desc="Alert me when my access window is about to end." on={prefs.expiring} onChange={(v) => savePrefs({ ...prefs, expiring: v })} />
            <Toggle label="Access granted" desc="Notify me when access to a resource is granted." on={prefs.grants} onChange={(v) => savePrefs({ ...prefs, grants: v })} />
            <Toggle label="Permission revoked" desc="Notify me immediately when a permission is revoked." on={prefs.revoked} onChange={(v) => savePrefs({ ...prefs, revoked: v })} />
            <Toggle label="Display alerts locally" desc="Save UI notification display preferences in browser." on={prefs.email} onChange={(v) => savePrefs({ ...prefs, email: v })} />
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title"><Smartphone size={17} /> Session</div></div>
            <p className="cell-soft" style={{ marginBottom: 14 }}>Sign out of TimeGate on this device.</p>
            <button
              className="btn btn-danger-soft"
              onClick={async () => { await logout(); navigate('/login'); }}
            >
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
