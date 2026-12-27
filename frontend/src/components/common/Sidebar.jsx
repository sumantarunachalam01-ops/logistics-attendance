import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  FileSpreadsheet,
  Settings,
  Home,
  User,
  LogOut,
  X,
  Briefcase
} from 'lucide-react';

export default function Sidebar({ isMobileOpen = false, onClose = () => {} }) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isSalesPerson = Boolean(user?.is_sales_person);

  const adminLinks = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/employees', icon: Users, label: 'Employees' },
    { to: '/admin/attendance', icon: CalendarCheck, label: 'Attendance' },
    { to: '/admin/sales', icon: Briefcase, label: 'Sales' },
    { to: '/admin/reports', icon: FileSpreadsheet, label: 'Monthly Reports' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ];

  const staffLinks = [
    { to: '/staff/dashboard', icon: Home, label: 'Home' },
    { to: '/staff/attendance', icon: CalendarCheck, label: 'My Attendance' },
    ...(isSalesPerson ? [{ to: '/staff/sales', icon: Briefcase, label: 'Sales' }] : []),
    { to: '/staff/profile', icon: User, label: 'Profile' },
  ];

  const links = isAdmin ? adminLinks : staffLinks;

  const renderNavContent = (isMobile = false) => (
    <>
      <div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 12px 14px 12px'
        }}>
          <span style={{
            fontSize: '0.68rem',
            fontWeight: 700,
            color: '#f0c451',
            textTransform: 'uppercase',
            letterSpacing: '0.1em'
          }}>
            {isAdmin ? 'Administration' : 'Staff Portal'}
          </span>
          {isMobile && (
            <button
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                color: '#e2e8f0',
                cursor: 'pointer',
                padding: '5px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={isMobile ? onClose : undefined}
                className={({ isActive }) => `sidebar-nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={18} />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card & Logout */}
      <div style={{
        paddingTop: '14px',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      }}>
        <div style={{
          padding: '10px 12px',
          borderRadius: '12px',
          background: 'rgba(255, 255, 255, 0.06)',
          border: '1px solid rgba(212, 160, 23, 0.22)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <div style={{
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            background: isAdmin
              ? 'linear-gradient(135deg, #e5b73b 0%, #b48312 100%)'
              : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isAdmin ? '#0b1f3a' : '#ffffff',
            fontWeight: 800,
            fontSize: '0.84rem',
            flexShrink: 0
          }}>
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#ffffff', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
              {user?.full_name || user?.email}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#f0c451', fontFamily: 'var(--font-mono)' }}>
              {user?.employee_code || user?.role}
            </div>
          </div>
        </div>

        <button
          onClick={() => { if (isMobile) onClose(); logout(); }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'transparent',
            border: '1px solid transparent',
            color: '#fca5a5',
            fontSize: '0.86rem',
            fontWeight: 600,
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.16)';
            e.currentTarget.style.borderColor = 'rgba(248, 113, 113, 0.35)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = 'transparent';
          }}
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="desktop-sidebar app-sidebar">
        {renderNavContent(false)}
      </aside>

      {isMobileOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(11, 31, 58, 0.55)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            animation: 'fadeIn 0.15s ease'
          }}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '280px',
              maxWidth: '85vw',
              height: '100%',
              background: 'linear-gradient(180deg, #0b1f3a 0%, #0f294d 100%)',
              borderRight: '2px solid rgba(212, 160, 23, 0.35)',
              boxShadow: '0 25px 60px -12px rgba(11, 31, 58, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '22px 16px',
              animation: 'slideInLeft 0.24s cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
