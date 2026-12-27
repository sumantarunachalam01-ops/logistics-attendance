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
          padding: '2px 10px 16px 10px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          marginBottom: '14px'
        }}>
          {isMobile ? (
            <img
              src="/ssl-logo-white.svg"
              alt="Seven Stars Logistics"
              style={{ height: '30px', width: 'auto', maxWidth: '190px', objectFit: 'contain' }}
            />
          ) : (
            <span style={{
              fontSize: '0.69rem',
              fontWeight: 700,
              color: '#93c5fd',
              textTransform: 'uppercase',
              letterSpacing: '0.12em'
            }}>
              {isAdmin ? 'Administration' : 'Staff Portal'}
            </span>
          )}
          {isMobile && (
            <button
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#ffffff',
                cursor: 'pointer',
                padding: '5px',
                borderRadius: '3px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={isMobile ? onClose : undefined}
                className={({ isActive }) => `sidebar-nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={17} />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card & Logout */}
      <div style={{
        paddingTop: '14px',
        borderTop: '1px solid rgba(255, 255, 255, 0.12)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      }}>
        <div style={{
          padding: '10px 12px',
          borderRadius: '3px',
          background: '#002b5e',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '3px',
            background: '#0056b3',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '0.82rem',
            flexShrink: 0
          }}>
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#ffffff', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
              {user?.full_name || user?.email}
            </div>
            <div style={{ fontSize: '0.68rem', color: '#93c5fd', fontFamily: 'var(--font-mono)' }}>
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
            borderRadius: '3px',
            background: 'transparent',
            border: '1px solid transparent',
            color: '#fca5a5',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(220, 38, 38, 0.18)';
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
            background: 'rgba(0, 21, 46, 0.6)',
            backdropFilter: 'blur(4px)',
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
              background: '#00204a',
              borderRight: '1px solid #00152e',
              boxShadow: '0 12px 32px rgba(0, 21, 46, 0.5)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '20px 16px',
              animation: 'slideInLeft 0.22s ease-out'
            }}
          >
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
