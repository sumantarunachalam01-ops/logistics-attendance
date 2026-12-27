import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Clock, Menu, X, MapPin } from 'lucide-react';

export default function Navbar({ onToggleMobileMenu, isMobileMenuOpen }) {
  const { user, logout } = useAuth();
  const [currentTime, setCurrentTime] = useState('');

  // Live IST Clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setCurrentTime(timeStr);
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="app-navbar">
      {/* Left: Mobile Toggle + Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="mobile-only"
            aria-label="Toggle navigation menu"
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#f8fafc',
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {isMobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        )}

        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '11px',
          background: 'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 6px 18px -4px rgba(59, 130, 246, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
          color: '#ffffff',
          flexShrink: 0
        }}>
          <MapPin size={19} strokeWidth={2.4} />
        </div>
        <div style={{ overflow: 'hidden' }}>
          <span style={{
            display: 'block',
            fontFamily: 'var(--font-heading)',
            fontSize: '1.02rem',
            fontWeight: 800,
            color: '#f8fafc',
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            lineHeight: 1.15
          }}>
            Seven Stars Portal
          </span>
          <span
            className="desktop-only"
            style={{
              display: 'block',
              fontSize: '0.67rem',
              color: '#38bdf8',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              whiteSpace: 'nowrap'
            }}
          >
            Attendance • GPS • Field Sales
          </span>
        </div>
      </div>

      {/* Right Items */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        {/* Live IST Clock */}
        <div
          className="desktop-only"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '9999px',
            padding: '6px 13px',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          <span className="live-indicator" />
          <Clock size={13} style={{ color: '#38bdf8' }} />
          <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{currentTime || '—'}</span>
          <span style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'var(--font-body)', fontWeight: 700 }}>IST</span>
        </div>

        {/* User Badge */}
        {user && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '4px 10px 4px 4px',
            borderRadius: '9999px',
            background: 'rgba(255, 255, 255, 0.035)',
            border: '1px solid rgba(255, 255, 255, 0.07)'
          }}>
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              background: user.role === 'ADMIN'
                ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.4), rgba(59, 130, 246, 0.35))'
                : 'linear-gradient(135deg, rgba(16, 185, 129, 0.4), rgba(6, 182, 212, 0.3))',
              border: `1px solid ${user.role === 'ADMIN' ? 'rgba(129, 140, 248, 0.45)' : 'rgba(52, 211, 153, 0.45)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#f8fafc',
              fontWeight: 700,
              fontSize: '0.8rem',
              flexShrink: 0
            }}>
              {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
            </div>

            <div className="desktop-only" style={{ paddingRight: '4px' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#f8fafc', lineHeight: 1.2, maxWidth: '145px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.full_name || user.email}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>
                <span style={{
                  color: user.role === 'ADMIN' ? '#a5b4fc' : '#34d399',
                  fontWeight: 700
                }}>
                  {user.role}
                </span>
                {user.employee_code && ` • ${user.employee_code}`}
              </div>
            </div>
          </div>
        )}

        {/* Logout Button */}
        <button
          onClick={logout}
          title="Logout"
          style={{
            background: 'rgba(239, 68, 68, 0.09)',
            border: '1px solid rgba(239, 68, 68, 0.24)',
            color: '#fca5a5',
            borderRadius: '10px',
            padding: '8px 12px',
            fontSize: '0.8rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            transition: 'all 0.16s ease',
            flexShrink: 0
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.18)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.45)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.09)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.24)';
          }}
        >
          <LogOut size={15} />
          <span className="desktop-only">Logout</span>
        </button>
      </div>
    </header>
  );
}
