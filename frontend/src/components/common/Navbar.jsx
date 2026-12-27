import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Clock, Menu, X } from 'lucide-react';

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
      {/* Left: Mobile Toggle + Authentic Seven Stars Logistics Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="mobile-only"
            aria-label="Toggle navigation menu"
            style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              color: '#00204a',
              width: '36px',
              height: '36px',
              borderRadius: '3px',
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

        <img
          src="/ssl-logo.svg"
          alt="Seven Stars Logistics Private Limited"
          className="ssl-navbar-logo"
        />

        <span
          className="desktop-only"
          style={{
            width: '1px',
            height: '30px',
            background: '#cbd5e1',
            marginLeft: '4px',
            marginRight: '2px',
            flexShrink: 0
          }}
        />
        <span className="desktop-only ssl-portal-tag">
          Attendance &amp; Field Sales Portal
        </span>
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
            background: '#ffffff',
            border: '1px solid #bfdbfe',
            borderRadius: '3px',
            padding: '6px 12px',
            fontSize: '0.78rem',
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums',
            boxShadow: '0 1px 2px rgba(0, 32, 74, 0.06)'
          }}
        >
          <span className="live-indicator" />
          <Clock size={13} style={{ color: '#0056b3' }} />
          <span style={{ fontWeight: 700, color: '#00204a' }}>{currentTime || '—'}</span>
          <span style={{ fontSize: '0.68rem', color: '#0056b3', fontFamily: 'var(--font-body)', fontWeight: 700 }}>IST</span>
        </div>

        {/* User Info */}
        {user && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '4px 10px 4px 4px',
            borderRadius: '3px',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            boxShadow: '0 1px 2px rgba(0, 32, 74, 0.06)'
          }}>
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: '3px',
              background: user.role === 'ADMIN' ? '#00204a' : '#0056b3',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.8rem',
              flexShrink: 0
            }}>
              {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
            </div>

            <div className="desktop-only" style={{ paddingRight: '2px' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0b1526', lineHeight: 1.2, maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.full_name || user.email}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#4a5568' }}>
                <span style={{ color: '#0056b3', fontWeight: 700 }}>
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
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            color: '#b91c1c',
            borderRadius: '3px',
            padding: '8px 12px',
            fontSize: '0.8rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            flexShrink: 0
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#fef2f2';
            e.currentTarget.style.borderColor = '#fecaca';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#ffffff';
            e.currentTarget.style.borderColor = '#cbd5e1';
          }}
        >
          <LogOut size={15} />
          <span className="desktop-only">Logout</span>
        </button>
      </div>
    </header>
  );
}
