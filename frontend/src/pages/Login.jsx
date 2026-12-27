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
  Loader2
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

  const features = [
    {
      icon: MapPin,
      color: '#f0c451',
      bg: 'rgba(212, 160, 23, 0.16)',
      border: 'rgba(212, 160, 23, 0.35)',
      title: 'Live GPS Verification',
      desc: 'Accurate check-in coordinates captured directly from employee devices.'
    },
    {
      icon: Camera,
      color: '#6ee7b7',
      bg: 'rgba(16, 185, 129, 0.16)',
      border: 'rgba(16, 185, 129, 0.35)',
      title: 'Photo & Overtime Tracking',
      desc: 'Verified live captures and real-time shift & overtime monitoring.'
    },
    {
      icon: Briefcase,
      color: '#93c5fd',
      bg: 'rgba(59, 130, 246, 0.16)',
      border: 'rgba(59, 130, 246, 0.35)',
      title: 'Field Sales Visits',
      desc: 'Dedicated client check-in tracking, photos, and map history for sales staff.'
    }
  ];

  return (
    <div className="login-shell">
      {/* Left Executive Navy Brand Hero (Desktop) */}
      <section
        className="login-hero-panel"
        style={{
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '48px 56px',
          background: 'linear-gradient(155deg, #081529 0%, #0b1f3a 52%, #12315c 100%)',
          borderRight: '3px solid #d4a017'
        }}
      >
        <div className="login-grid-bg" />

        {/* Subtle Gold Ambient Glow */}
        <div style={{
          position: 'absolute',
          bottom: '-120px',
          right: '-100px',
          width: '380px',
          height: '380px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(212, 160, 23, 0.22) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        {/* Top Wordmark */}
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '13px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '13px',
            background: 'linear-gradient(135deg, #e5b73b 0%, #b48312 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#0b1f3a',
            boxShadow: '0 8px 24px -6px rgba(212, 160, 23, 0.55)'
          }}>
            <MapPin size={22} strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.16rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
              Seven Stars Logistics
            </div>
            <div style={{ fontSize: '0.72rem', color: '#f0c451', fontWeight: 600, letterSpacing: '0.09em', textTransform: 'uppercase' }}>
              Workforce Operations Platform
            </div>
          </div>
        </div>

        {/* Middle Hero Copy */}
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: '9999px',
              background: 'rgba(212, 160, 23, 0.14)',
              border: '1px solid rgba(240, 196, 81, 0.35)',
              color: '#f7d97e',
              fontSize: '0.76rem',
              fontWeight: 600,
              marginBottom: '18px'
            }}>
              <span className="live-indicator" />
              Live IST Workforce Tracking
            </div>
            <h1 style={{
              fontSize: 'clamp(2.1rem, 3.6vw, 3.1rem)',
              fontWeight: 800,
              lineHeight: 1.08,
              color: '#ffffff',
              letterSpacing: '-0.035em',
              margin: 0
            }}>
              Reliable attendance &amp;{' '}
              <span style={{ color: '#f0c451' }}>
                field tracking
              </span>{' '}
              built for logistics.
            </h1>
            <p style={{ marginTop: '14px', fontSize: '0.98rem', color: '#cbd5e1', lineHeight: 1.6 }}>
              Unified corporate portal for GPS-verified staff attendance, overtime shifts, monthly reports, and field sales check-ins.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px',
                    padding: '14px 16px',
                    borderRadius: '14px',
                    background: 'rgba(255, 255, 255, 0.055)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(8px)'
                  }}
                >
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '11px',
                    background: item.bg,
                    border: `1px solid ${item.border}`,
                    color: item.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Icon size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#ffffff' }}>{item.title}</div>
                    <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: '2px', lineHeight: 1.45 }}>{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Legal Line */}
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#94a3b8' }}>
          <ShieldCheck size={15} style={{ color: '#f0c451' }} />
          <span>Seven Stars Logistics Private Limited • Asia/Kolkata (IST)</span>
        </div>
      </section>

      {/* Right Clean White Sign-In Panel */}
      <section style={{
        position: 'relative',
        zIndex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
        background: 'radial-gradient(ellipse at top right, rgba(212, 160, 23, 0.09), transparent 55%), #f4f6fb'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '430px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderTop: '4px solid #0b1f3a',
          borderRadius: '20px',
          padding: '36px 32px',
          boxShadow: '0 20px 50px -18px rgba(11, 31, 58, 0.16), 0 2px 6px rgba(15, 23, 42, 0.04)',
          animation: 'fadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1)'
        }}>
          {/* Branding */}
          <div style={{ textAlign: 'center', marginBottom: '26px' }}>
            <div style={{
              width: '54px',
              height: '54px',
              borderRadius: '15px',
              background: 'linear-gradient(135deg, #0b1f3a 0%, #173a6b 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#f0c451',
              boxShadow: '0 10px 24px -6px rgba(11, 31, 58, 0.38)',
              border: '2px solid rgba(212, 160, 23, 0.5)',
              marginBottom: '14px'
            }}>
              <MapPin size={25} strokeWidth={2.4} />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#0b1f3a', margin: 0 }}>
              Welcome back
            </h2>
            <p style={{ fontSize: '0.86rem', color: '#64748b', marginTop: '6px' }}>
              Sign in to the Seven Stars Attendance Portal
            </p>
          </div>

          {error && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '11px 14px',
              borderRadius: '12px',
              fontSize: '0.84rem',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '18px'
            }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '7px' }}>
                Email or Employee Code
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
                <input
                  type="text"
                  placeholder="e.g. arun@logistics.com or EMP-1001"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  disabled={submitting}
                  autoComplete="username"
                  className="form-input"
                  style={{ paddingLeft: '40px', height: '46px' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '7px' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  autoComplete="current-password"
                  className="form-input"
                  style={{ paddingLeft: '40px', paddingRight: '42px', height: '46px' }}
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
                    color: '#64748b',
                    cursor: 'pointer',
                    padding: '6px',
                    display: 'flex',
                    borderRadius: '8px'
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
                height: '48px',
                width: '100%',
                fontSize: '0.96rem',
                fontWeight: 700,
                borderRadius: '12px',
                opacity: submitting ? 0.72 : 1
              }}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Portal</span>
                  <ArrowRight size={18} style={{ color: '#f0c451' }} />
                </>
              )}
            </button>
          </form>

          {/* Security Footer */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            textAlign: 'center',
            marginTop: '24px',
            paddingTop: '18px',
            borderTop: '1px solid #f1f5f9',
            fontSize: '0.76rem',
            color: '#64748b'
          }}>
            <ShieldCheck size={14} style={{ color: '#059669', flexShrink: 0 }} />
            <span>Authorized Personnel Only • IST (UTC+05:30)</span>
          </div>
        </div>
      </section>
    </div>
  );
}
