import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Clock, Menu, X, MapPin } from 'lucide-react';

export default function Navbar({ onToggleMobileMenu, isMobileMenuOpen }) {
  const { user, logout } = useAuth();
  const [currentTime, setCurrentTime] = useState('');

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
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              color: '#0b1f3a',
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
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #0b1f3a 0%, #173a6b 100%)',
          border: '1.5px solid #d4a017',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px -4px rgba(11, 31, 58, 0.35)',
          color: '#f0c451',
          flexShrink: 0
        }}>
          <MapPin size={18} strokeWidth={2.4} />
        </div>
        <div style={{ overflow: 'hidden' }}>
          <span style={{
            display: 'block',
            fontFamily: 'var(--font-heading)',
            fontSize: '1.04rem',
            fontWeight: 800,
            color: '#0b1f3a',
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
              color: '#a67611',
              fontWeight: 700,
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
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '9999px',
            padding: '6px 13px',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          <span className="live-indicator" />
          <Clock size={13} style={{ color: '#0f294d' }} />
          <span style={{ fontWeight: 700, color: '#0b1f3a' }}>{currentTime || '—'}</span>
          <span style={{ fontSize: '0.68rem', color: '#a67611', fontFamily: 'var(--font-body)', fontWeight: 700 }}>IST</span>
        </div>

        {/* User Badge */}
        {user && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '4px 10px 4px 4px',
            borderRadius: '9999px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              background: user.role === 'ADMIN'
                ? 'linear-gradient(135deg, #0b1f3a 0%, #173a6b 100%)'
                : 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              border: user.role === 'ADMIN' ? '1.5px solid #d4a017' : '1.5px solid #a7f3d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: user.role === 'ADMIN' ? '#f0c451' : '#ffffff',
              fontWeight: 700,
              fontSize: '0.8rem',
              flexShrink: 0
            }}>
              {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
            </div>

            <div className="desktop-only" style={{ paddingRight: '4px' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2, maxWidth: '145px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.full_name || user.email}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                <span style={{
                  color: user.role === 'ADMIN' ? '#0f294d' : '#047857',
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
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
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
            e.currentTarget.style.background = '#fee2e2';
            e.currentTarget.style.borderColor = '#fca5a5';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#fef2f2';
            e.currentTarget.style.borderColor = '#fecaca';
          }}
        >
          <LogOut size={15} />
          <span className="desktop-only">Logout</span>
        </button>
      </div>
    </header>
  );
}
