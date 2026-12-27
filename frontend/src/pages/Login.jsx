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
      color: '#38bdf8',
      bg: 'rgba(56, 189, 248, 0.12)',
      border: 'rgba(56, 189, 248, 0.25)',
      title: 'Live GPS Verification',
      desc: 'Accurate check-in coordinates captured directly from employee devices.'
    },
    {
      icon: Camera,
      color: '#34d399',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.25)',
      title: 'Photo & Overtime Tracking',
      desc: 'Verified live captures and real-time shift & overtime monitoring.'
    },
    {
      icon: Briefcase,
      color: '#a78bfa',
      bg: 'rgba(139, 92, 246, 0.12)',
      border: 'rgba(139, 92, 246, 0.25)',
      title: 'Field Sales Visits',
      desc: 'Dedicated client check-in tracking, photos, and map history for sales staff.'
    }
  ];

  return (
    <div className="login-shell">
      <div className="login-grid-bg" />

      {/* Ambient Glow Orbs */}
      <div style={{
        position: 'fixed',
        top: '-120px',
        left: '-80px',
        width: '460px',
        height: '460px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.22) 0%, transparent 70%)',
        filter: 'blur(30px)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'fixed',
        bottom: '-140px',
        right: '-60px',
        width: '420px',
        height: '420px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(34, 211, 238, 0.16) 0%, transparent 70%)',
        filter: 'blur(30px)',
        pointerEvents: 'none'
      }} />

      {/* Left Brand Hero (Desktop) */}
      <section
        className="login-hero-panel"
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '48px 56px',
          borderRight: '1px solid rgba(255, 255, 255, 0.06)',
          background: 'linear-gradient(155deg, rgba(13, 20, 36, 0.55) 0%, rgba(7, 11, 20, 0.25) 100%)'
        }}
      >
        {/* Top Wordmark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '13px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            boxShadow: '0 8px 24px -6px rgba(59, 130, 246, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.35)'
          }}>
            <MapPin size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.12rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
              Seven Stars Logistics
            </div>
            <div style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Workforce Operations Platform
            </div>
          </div>
        </div>

        {/* Middle Hero Copy */}
        <div style={{ maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 13px',
              borderRadius: '9999px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.28)',
              color: '#34d399',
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
              color: '#f8fafc',
              letterSpacing: '-0.035em',
              margin: 0
            }}>
              Smarter attendance &amp;{' '}
              <span style={{
                background: 'linear-gradient(90deg, #60a5fa 0%, #22d3ee 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>
                field tracking
              </span>{' '}
              for modern teams.
            </h1>
            <p style={{ marginTop: '14px', fontSize: '1rem', color: '#94a3b8', lineHeight: 1.6 }}>
              Unified portal for GPS-verified staff attendance, overtime shifts, monthly reports, and field sales check-ins.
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
                    background: 'rgba(15, 23, 42, 0.55)',
                    border: '1px solid rgba(255, 255, 255, 0.065)',
                    backdropFilter: 'blur(12px)'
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
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f1f5f9' }}>{item.title}</div>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px', lineHeight: 1.45 }}>{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Legal Line */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#64748b' }}>
          <ShieldCheck size={15} style={{ color: '#38bdf8' }} />
          <span>Seven Stars Logistics Private Limited • Asia/Kolkata (IST)</span>
        </div>
      </section>

      {/* Right Sign-In Form */}
      <section style={{
        position: 'relative',
        zIndex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '430px',
          background: 'rgba(13, 20, 36, 0.8)',
          backdropFilter: 'blur(24px) saturate(150%)',
          WebkitBackdropFilter: 'blur(24px) saturate(150%)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '24px',
          padding: '36px 32px',
          boxShadow: '0 24px 60px -18px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
          animation: 'fadeUp 0.4s cubic-bezier(0.22, 1, 0.36, 1)'
        }}>
          {/* Branding */}
          <div style={{ textAlign: 'center', marginBottom: '26px' }}>
            <div style={{
              width: '54px',
              height: '54px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 10px 28px -6px rgba(59, 130, 246, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
              marginBottom: '14px'
            }}>
              <MapPin size={26} strokeWidth={2.4} />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#f8fafc', margin: 0 }}>
              Welcome back
            </h2>
            <p style={{ fontSize: '0.86rem', color: '#94a3b8', marginTop: '6px' }}>
              Sign in to the Seven Stars Attendance Portal
            </p>
          </div>

          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#fca5a5',
              padding: '11px 14px',
              borderRadius: '12px',
              fontSize: '0.84rem',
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
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#cbd5e1', marginBottom: '7px' }}>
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
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#cbd5e1', marginBottom: '7px' }}>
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
                borderRadius: '13px',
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
                  <ArrowRight size={18} />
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
            borderTop: '1px solid rgba(255, 255, 255, 0.07)',
            fontSize: '0.76rem',
            color: '#64748b'
          }}>
            <ShieldCheck size={14} style={{ color: '#34d399', flexShrink: 0 }} />
            <span>Authorized Personnel Only • IST (UTC+05:30)</span>
          </div>
        </div>
      </section>
    </div>
  );
}
