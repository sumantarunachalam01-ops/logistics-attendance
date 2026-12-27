import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Loader2,
  Clock
} from 'lucide-react';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!identifier.trim() || !password) {
      setError('Please enter your email or employee code and password.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await login(identifier.trim(), password);
      if (res.success && res.user) {
        if (res.user.role === 'ADMIN') {
          navigate('/admin/dashboard');
        } else {
          navigate('/staff/dashboard');
        }
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ssl-login-page">
      {/* Highlighted White Corporate Top Bar */}
      <header className="ssl-login-topbar">
        <div style={{
          maxWidth: '1260px',
          width: '100%',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}>
          <img
            src="/ssl-logo.svg"
            alt="Seven Stars Logistics Private Limited"
            className="ssl-login-logo"
          />
          <div className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: '#00204a' }}>
            <Clock size={14} style={{ color: '#0056b3' }} />
            <span>Official Timezone: Asia/Kolkata (IST)</span>
          </div>
        </div>
      </header>

      {/* Centered Sign-In Card */}
      <main className="ssl-login-main">
        <div className="ssl-login-card-single">
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div className="ssl-eyebrow" style={{ marginBottom: '12px' }}>
              Attendance &amp; Sales Portal
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#00204a', margin: 0, letterSpacing: '-0.02em' }}>
              Sign in to portal
            </h1>
            <p style={{ fontSize: '0.85rem', color: '#4a5568', marginTop: '6px', marginBottom: 0 }}>
              Employee &amp; Admin Access
            </p>
          </div>

          {error && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderLeft: '3px solid #dc2626',
              color: '#b91c1c',
              padding: '10px 13px',
              borderRadius: '3px',
              fontSize: '0.84rem',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              marginBottom: '18px'
            }}>
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.73rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#00204a',
                marginBottom: '7px'
              }}>
                Email or Employee Code
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#718096', pointerEvents: 'none' }} />
                <input
                  type="text"
                  placeholder="e.g. arun@logistics.com or EMP-1001"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  disabled={submitting}
                  autoComplete="username"
                  className="form-input"
                  style={{ paddingLeft: '38px', height: '44px' }}
                />
              </div>
            </div>

            <div>
              <label style={{
                display: 'block',
                fontSize: '0.73rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#00204a',
                marginBottom: '7px'
              }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#718096', pointerEvents: 'none' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  autoComplete="current-password"
                  className="form-input"
                  style={{ paddingLeft: '38px', paddingRight: '42px', height: '44px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: '#718096',
                    cursor: 'pointer',
                    padding: '6px',
                    display: 'flex'
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{
                marginTop: '6px',
                height: '44px',
                width: '100%',
                fontSize: '0.92rem',
                fontWeight: 700,
                opacity: submitting ? 0.72 : 1
              }}
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Continue to Portal</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div style={{
            marginTop: '22px',
            paddingTop: '16px',
            borderTop: '1px solid #e2e8f0',
            fontSize: '0.76rem',
            color: '#4a5568',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            textAlign: 'center'
          }}>
            <ShieldCheck size={14} style={{ color: '#059669', flexShrink: 0 }} />
            <span>Authorized Personnel Only • IST (UTC+05:30)</span>
          </div>
        </div>
      </main>

      {/* Subtle Corporate Footer */}
      <footer style={{
        background: '#00204a',
        color: '#cbd5e1',
        padding: '14px 20px',
        textAlign: 'center',
        fontSize: '0.76rem'
      }}>
        © {new Date().getFullYear()} Seven Stars Logistics Private Limited • Complete Freight Solutions
      </footer>
    </div>
  );
}
