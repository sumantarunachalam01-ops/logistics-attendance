import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Home,
  CalendarCheck,
  User,
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  Settings,
  Briefcase
} from 'lucide-react';

export default function BottomNav() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isSalesPerson = Boolean(user?.is_sales_person);

  const staffItems = [
    { to: '/staff/dashboard', icon: Home, label: 'Home' },
    { to: '/staff/attendance', icon: CalendarCheck, label: 'Attendance' },
    ...(isSalesPerson ? [{ to: '/staff/sales', icon: Briefcase, label: 'Sales' }] : []),
    { to: '/staff/profile', icon: User, label: 'Profile' },
  ];

  const adminItems = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Home' },
    { to: '/admin/attendance', icon: CalendarCheck, label: 'Attend.' },
    { to: '/admin/sales', icon: Briefcase, label: 'Sales' },
    { to: '/admin/employees', icon: Users, label: 'Staff' },
    { to: '/admin/reports', icon: FileSpreadsheet, label: 'Reports' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ];

  const navItems = isAdmin ? adminItems : staffItems;

  return (
    <nav className="mobile-bottom-nav">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            style={({ isActive }) => ({
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              color: isActive ? '#38bdf8' : '#94a3b8',
              textDecoration: 'none',
              padding: '6px 6px',
              borderRadius: '12px',
              background: isActive ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.22), rgba(56, 189, 248, 0.14))' : 'transparent',
              border: isActive ? '1px solid rgba(56, 189, 248, 0.28)' : '1px solid transparent',
              fontSize: '0.67rem',
              fontWeight: isActive ? 700 : 500,
              transition: 'all 0.16s ease',
              minWidth: '48px'
            })}
          >
            <Icon size={17} />
            <span style={{ whiteSpace: 'nowrap' }}>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
