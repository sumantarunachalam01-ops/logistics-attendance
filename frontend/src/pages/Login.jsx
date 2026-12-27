import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  AlertCircle,
  ArrowRight,
  MapPin,
  ShieldCheck,
  Briefcase,
  Camera,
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
      {/* Top White Corporate Bar (matches sevenstarslogistics.com header) */}
      <header className="ssl-login-topbar">
        <div style={{ maxWidth: '1260px', width: '100%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
          <img
            src="/ssl-logo.svg"
            alt="Seven Stars Logistics Private Limited"
            style={{ height: '42px', width: 'auto', maxWidth: '300px', objectFit: 'contain' }}
          />
          <div className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 600, color: '#00204a' }}>
            <Clock size={14} style={{ color: '#0056b3' }} />
            <span>Official Timezone: Asia/Kolkata (IST)</span>
          </div>
        </div>
      </header>

      {/* Maritime Freight Hero Banner (exact visual language of sevenstarslogistics.com) */}
      <section className="ssl-login-hero">
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.72rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.14em',
          color: '#ffffff',
          background: 'rgba(255, 255, 255, 0.14)',
          borderLeft: '3px solid #df9400',
          padding: '5px 12px',
          marginBottom: '16px'
        }}>
          Internal Workforce Portal
        </div>
        <h1 style={{
          color: '#ffffff',
          fontSize: 'clamp(1.9rem, 3.8vw, 2.85rem)',
          fontWeight: 800,
          letterSpacing: '-0.025em',
          lineHeight: 1.15,
          maxWidth: '720px',
          margin: 0
        }}>
          Attendance &amp; Field Sales Portal
        </h1>
        <p style={{
          color: '#e2e8f0',
          fontSize: '1rem',
          maxWidth: '620px',
          marginTop: '12px',
          marginBottom: 0,
          lineHeight: 1.6
        }}>
          GPS-verified staff attendance, live selfie capture, overtime monitoring, and field sales check-ins for Seven Stars Logistics Private Limited.
        </p>
      </section>

      {/* Overlapping Two-Column Corporate Card (exact pattern from website screenshot) */}
      <main className="ssl-login-card-wrap">
        <div className="ssl-login-card">
          {/* Left Assistance / Capabilities Column */}
          <div
            className="ssl-login-info"
            style={{
              padding: '34px 32px',
              background: '#ffffff',
              borderRight: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '24px'
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#00204a', marginBottom: '8px' }}>
                Workforce Operations
              </h2>
              <p style={{ fontSize: '0.88rem', color: '#4a5568', marginBottom: '22px', lineHeight: 1.6 }}>
                Sign in with your assigned employee credentials to mark daily attendance or track field sales visits.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {[
                  { icon: MapPin, title: 'GPS Location Capture', desc: 'Verified coordinates logged at every check-in.' },
                  { icon: Camera, title: 'Photo Verification', desc: 'Live camera selfie & site visit photo storage.' },
                  { icon: Briefcase, title: 'Sales Visit Tracking', desc: 'Dedicated map history & visit log for sales staff.' }
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '3px',
                      background: '#f4f8fe',
                      border: '1px solid #cbd5e1',
                      color: '#0056b3',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Icon size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#001b3d' }}>{title}</div>
                      <div style={{ fontSize: '0.8rem', color: '#4a5568' }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{
              paddingTop: '16px',
              borderTop: '1px solid #e2e8f0',
              fontSize: '0.78rem',
              color: '#4a5568',
              display: 'flex',
              alignItems: 'center',
              gap: '7px'
            }}>
              <ShieldCheck size={15} style={{ color: '#059669', flexShrink: 0 }} />
              <span>Authorized Personnel Only • IST (UTC+05:30)</span>
            </div>
          </div>

          {/* Right Sign-In Form Column */}
          <div style={{ padding: '34px 36px', background: '#ffffff' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#00204a', margin: 0 }}>
                Sign in to portal
              </h2>
              <span style={{ fontSize: '0.78rem', color: '#718096' }}>Employee &amp; Admin Access</span>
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
                  fontSize: '0.74rem',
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
                  fontSize: '0.74rem',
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
          </div>
        </div>
      </main>

      {/* Subtle Corporate Footer */}
      <footer style={{
        marginTop: 'auto',
        background: '#00204a',
        color: '#cbd5e1',
        padding: '16px 24px',
        textAlign: 'center',
        fontSize: '0.78rem'
      }}>
        © {new Date().getFullYear()} Seven Stars Logistics Private Limited • Complete Freight Solutions
      </footer>
    </div>
  );
}
