import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  UserPlus,
  UserMinus,
  RotateCcw,
  Search,
  Edit2,
  Key,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  AlertTriangle,
  X,
  Shield,
  Phone,
  Mail,
  MoreVertical,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Calendar
} from 'lucide-react';

function renderWrappableEmail(email) {
  if (!email) return '—';
  const atIndex = email.indexOf('@');
  if (atIndex === -1) return email;
  return (
    <>
      {email.slice(0, atIndex + 1)}
      <wbr />
      {email.slice(atIndex + 1)}
    </>
  );
}

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AdminEmployees() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Past Employees collapsible dropdown state
  const [pastEmployeesOpen, setPastEmployeesOpen] = useState(false);

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [resignModalOpen, setResignModalOpen] = useState(false);

  const [selectedEmp, setSelectedEmp] = useState(null);
  const [empToDelete, setEmpToDelete] = useState(null);
  const [empToResign, setEmpToResign] = useState(null);
  const [resignDate, setResignDate] = useState(getTodayIsoDate());
  const [resignReason, setResignReason] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    full_name: '',
    employee_code: '',
    email: '',
    password: '',
    phone: '',
    department: 'Customs Clearance',
    designation: 'Field Executive',
    employment_type: 'FULL_TIME'
  });

  const [resetPassword, setResetPassword] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Three-dot action menu state (positioned fixed to avoid table overflow clipping)
  const [openMenu, setOpenMenu] = useState(null); // { emp, top, right }
  const [salesToggleLoadingId, setSalesToggleLoadingId] = useState(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleClose = () => setOpenMenu(null);
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('click', handleClose);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('click', handleClose);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openMenu]);

  const handleOpenRowMenu = (e, emp) => {
    e.stopPropagation();
    if (openMenu?.emp?.id === emp.id) {
      setOpenMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuHeight = 160;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow < menuHeight ? Math.max(8, rect.top - menuHeight - 6) : rect.bottom + 6;
    const right = Math.max(12, window.innerWidth - rect.right);
    setOpenMenu({ emp, top, right });
  };

  const handleToggleSalesRole = async (emp) => {
    setOpenMenu(null);
    setSalesToggleLoadingId(emp.id);
    setMsg({ type: '', text: '' });
    try {
      const nextState = !emp.is_sales_person;
      const res = await apiRequest(`/employees/${emp.id}/sales-role`, {
        method: 'PUT',
        body: JSON.stringify({ is_sales_person: nextState })
      });
      if (res.success) {
        setEmployees(prev =>
          prev.map(item =>
            item.id === emp.id ? { ...item, is_sales_person: nextState } : item
          )
        );
        setMsg({
          type: 'success',
          text: res.message || (nextState
            ? `${emp.full_name} marked as Sales Person.`
            : `Sales Person role removed from ${emp.full_name}.`)
        });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Failed to update Sales Person role.' });
    } finally {
      setSalesToggleLoadingId(null);
    }
  };

  const handleOpenResignModal = (emp) => {
    setOpenMenu(null);
    setEmpToResign(emp);
    setResignDate(getTodayIsoDate());
    setResignReason('');
    setResignModalOpen(true);
  };

  const handleResignSubmit = async (e) => {
    e.preventDefault();
    if (!empToResign) return;
    setActionLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const res = await apiRequest(`/employees/${empToResign.id}/resign`, {
        method: 'PUT',
        body: JSON.stringify({
          resigned_date: resignDate || getTodayIsoDate(),
          reason: resignReason.trim()
        })
      });
      if (res.success) {
        setMsg({
          type: 'success',
          text: res.message || `${empToResign.full_name} moved to Past Employees. All records preserved.`
        });
        setResignModalOpen(false);
        setEmpToResign(null);
        setResignReason('');
        setPastEmployeesOpen(true);
        fetchEmployees();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Failed to mark employee as resigned.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReinstateEmployee = async (emp) => {
    setOpenMenu(null);
    setActionLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const res = await apiRequest(`/employees/${emp.id}/reinstate`, {
        method: 'PUT'
      });
      if (res.success) {
        setMsg({
          type: 'success',
          text: res.message || `${emp.full_name} restored to Active Employees.`
        });
        fetchEmployees();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Failed to restore employee.' });
    } finally {
      setActionLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const query = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await apiRequest(`/employees${query}`);
      if (res.success && res.data) {
        const list = res.data.employees || [];
        setEmployees(list);
        if (search && list.some(e => e.is_resigned || e.status === 'INACTIVE')) {
          setPastEmployeesOpen(true);
        }
      }
    } catch (err) {
      console.error("Failed to fetch employees:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const activeEmployees = employees.filter(e => !(e.is_resigned || e.status === 'INACTIVE'));
  const pastEmployees = employees.filter(e => (e.is_resigned || e.status === 'INACTIVE'));

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchEmployees();
  };

  // Add Employee
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const res = await apiRequest('/employees', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      if (res.success) {
        setMsg({ type: 'success', text: res.message || "Employee created successfully." });
        setAddModalOpen(false);
        setFormData({
          full_name: '',
          employee_code: '',
          email: '',
          password: '',
          phone: '',
          department: 'Operations',
          designation: 'Field Executive',
          employment_type: 'FULL_TIME'
        });
        fetchEmployees();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message || "Failed to create employee." });
    } finally {
      setActionLoading(false);
    }
  };

  // Edit Employee
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEmp) return;
    setActionLoading(true);

    try {
      const res = await apiRequest(`/employees/${selectedEmp.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          full_name: selectedEmp.full_name,
          phone: selectedEmp.phone,
          email: selectedEmp.email,
          department: selectedEmp.department,
          designation: selectedEmp.designation
        })
      });
      if (res.success) {
        setMsg({ type: 'success', text: "Employee updated successfully." });
        setEditModalOpen(false);
        fetchEmployees();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message || "Failed to update employee." });
    } finally {
      setActionLoading(false);
    }
  };

  // Reset Password
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEmp || !resetPassword) return;
    setActionLoading(true);

    try {
      const res = await apiRequest(`/employees/${selectedEmp.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ new_password: resetPassword })
      });
      if (res.success) {
        setMsg({ type: 'success', text: res.message || "Password reset successfully." });
        setPasswordModalOpen(false);
        setResetPassword('');
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message || "Failed to reset password." });
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Employee Confirmation
  const handleDeleteSubmit = async () => {
    if (!empToDelete) return;
    setActionLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const res = await apiRequest(`/employees/${empToDelete.id}`, {
        method: 'DELETE'
      });
      if (res.success) {
        setMsg({ type: 'success', text: res.message || `Employee '${empToDelete.full_name}' deleted successfully.` });
        setDeleteModalOpen(false);
        setEmpToDelete(null);
        fetchEmployees();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message || "Failed to delete employee." });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="admin-page-container">
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, color: '#00204a' }}>
            Employees
          </h1>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#4a5568' }}>
            Manage staff profiles, active status, credentials, and records
          </p>
        </div>

        <button
          onClick={() => { setMsg({ type: '', text: '' }); setAddModalOpen(true); }}
          style={{
            background: '#0056b3',
            color: '#ffffff',
            border: 'none',
            borderRadius: '4px',
            padding: '11px 20px',
            fontSize: '0.92rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0, 32, 74, 0.16)'
          }}
        >
          <UserPlus size={18} /> Add Employee
        </button>
      </div>

      {/* Alert Messages */}
      {msg.text && (
        <div style={{
          background: msg.type === 'success' ? '#ecfdf5' : '#fef2f2',
          border: `1px solid ${msg.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          borderRadius: '4px',
          padding: '12px 16px',
          color: msg.type === 'success' ? '#34d399' : '#f87171',
          fontSize: '0.88rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span>{msg.text}</span>
          <button
            onClick={() => setMsg({ type: '', text: '' })}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filter Row */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '4px',
        padding: '16px 20px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px'
      }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '240px' }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '380px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, ID, or email..."
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                borderRadius: '3px',
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                color: '#00204a',
                fontSize: '0.88rem'
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              padding: '9px 16px',
              borderRadius: '3px',
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              color: '#0b1526',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Search
          </button>
        </form>
      </div>

      {/* Active Employees Table */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '4px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px 0 rgba(0, 32, 74, 0.06)'
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
            <colgroup>
              <col style={{ width: '80px' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '98px' }} />
              <col style={{ width: '21%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '240px' }} />
            </colgroup>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '12px 8px 12px 14px', color: '#4a5568', fontWeight: 700 }}>ID</th>
                <th style={{ padding: '12px 8px', color: '#4a5568', fontWeight: 700 }}>Name</th>
                <th style={{ padding: '12px 8px', color: '#4a5568', fontWeight: 700 }}>Phone</th>
                <th style={{ padding: '12px 8px', color: '#4a5568', fontWeight: 700 }}>Email</th>
                <th style={{ padding: '12px 8px', color: '#4a5568', fontWeight: 700 }}>Department</th>
                <th style={{ padding: '12px 8px', color: '#4a5568', fontWeight: 700 }}>Designation</th>
                <th style={{ padding: '12px 14px 12px 8px', color: '#4a5568', fontWeight: 700, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '36px', textAlign: 'center', color: '#4a5568' }}>
                    Loading employee roster...
                  </td>
                </tr>
              ) : activeEmployees.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '36px', textAlign: 'center', color: '#4a5568' }}>
                    No active employees matching criteria.
                  </td>
                </tr>
              ) : (
                activeEmployees.map((emp) => {
                  const isSelf = currentUser && (emp.id === currentUser.employee_id || emp.user_id === currentUser.id);

                  return (
                    <tr
                      key={emp.id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* Employee ID */}
                      <td style={{ padding: '12px 8px 12px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#0056b3', fontSize: '0.79rem', whiteSpace: 'nowrap' }}>
                        {emp.employee_code}
                      </td>

                      {/* Name */}
                      <td style={{ padding: '12px 8px', fontWeight: 600, color: '#00204a', overflowWrap: 'break-word' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                          <span style={{ lineHeight: 1.3 }}>{emp.full_name}</span>
                          {emp.is_sales_person && (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontSize: '0.63rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              padding: '2px 6px',
                              borderRadius: '9999px',
                              background: 'rgba(11, 88, 168, 0.12)',
                              color: '#0056b3',
                              border: '1px solid rgba(11, 88, 168, 0.35)'
                            }}>
                              <Briefcase size={9} /> Sales
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Phone */}
                      <td style={{ padding: '12px 8px', color: '#4a5568', fontSize: '0.78rem', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' }}>
                        {emp.phone || '—'}
                      </td>

                      {/* Email */}
                      <td style={{ padding: '12px 8px', color: '#2d3748', fontSize: '0.78rem', overflowWrap: 'anywhere', lineHeight: 1.35 }}>
                        {renderWrappableEmail(emp.email)}
                      </td>

                      {/* Department */}
                      <td style={{ padding: '12px 8px', color: '#4a5568', fontSize: '0.79rem', overflowWrap: 'break-word', lineHeight: 1.3 }}>
                        {emp.department}
                      </td>

                      {/* Designation */}
                      <td style={{ padding: '12px 8px', color: '#4a5568', fontSize: '0.79rem', overflowWrap: 'break-word', lineHeight: 1.3 }}>
                        {emp.designation}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '12px 14px 12px 6px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '5px', alignItems: 'center', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => { setSelectedEmp(emp); setEditModalOpen(true); }}
                            title="Edit Employee"
                            style={{
                              background: '#f1f5f9',
                              border: '1px solid #cbd5e1',
                              color: '#2d3748',
                              padding: '5px 7px',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.73rem',
                              fontWeight: 600
                            }}
                          >
                            <Edit2 size={12} /> Edit
                          </button>

                          <button
                            onClick={() => { setSelectedEmp(emp); setResetPassword(''); setPasswordModalOpen(true); }}
                            title="Reset Password"
                            style={{
                              background: 'rgba(15, 41, 77, 0.06)',
                              border: '1px solid rgba(15, 41, 77, 0.22)',
                              color: '#0056b3',
                              padding: '5px 7px',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.73rem',
                              fontWeight: 600
                            }}
                          >
                            <Key size={12} /> Password
                          </button>

                          {/* Delete Employee Button */}
                          {isSelf ? (
                            <span style={{ fontSize: '0.7rem', color: '#64748b', fontStyle: 'italic', padding: '0 4px' }}>
                              Admin
                            </span>
                          ) : (
                            <button
                              onClick={() => { setEmpToDelete(emp); setDeleteModalOpen(true); }}
                              title="Delete Employee Permanently"
                              aria-label={`Delete ${emp.full_name}`}
                              style={{
                                background: '#fef2f2',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                color: '#b91c1c',
                                padding: '5px 7px',
                                borderRadius: '3px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.73rem',
                                fontWeight: 700,
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.6)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#fef2f2';
                                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.35)';
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}

                          {/* Three-dot (⋮) Menu for additional options (Sales Person / Resign Employee) */}
                          <button
                            type="button"
                            onClick={(e) => handleOpenRowMenu(e, emp)}
                            disabled={salesToggleLoadingId === emp.id}
                            title="More options"
                            aria-label={`More options for ${emp.full_name}`}
                            style={{
                              background: openMenu?.emp?.id === emp.id ? '#e8f0fe' : '#f1f5f9',
                              border: `1px solid ${openMenu?.emp?.id === emp.id ? '#0056b3' : '#cbd5e1'}`,
                              color: openMenu?.emp?.id === emp.id ? '#0056b3' : '#334155',
                              width: '28px',
                              height: '28px',
                              borderRadius: '3px',
                              cursor: salesToggleLoadingId === emp.id ? 'wait' : 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'all 0.15s ease',
                              flexShrink: 0
                            }}
                          >
                            <MoreVertical size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Past Employees Collapsible Dropdown Section */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderLeft: '4px solid #d97706',
        borderRadius: '4px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px 0 rgba(0, 32, 74, 0.06)'
      }}>
        <button
          type="button"
          onClick={() => setPastEmployeesOpen(prev => !prev)}
          aria-expanded={pastEmployeesOpen}
          style={{
            width: '100%',
            padding: '16px 20px',
            background: pastEmployeesOpen ? '#fffbeb' : '#ffffff',
            border: 'none',
            borderBottom: pastEmployeesOpen ? '1px solid #fde68a' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'background 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '4px',
              background: '#fef3c7',
              border: '1px solid #fde68a',
              color: '#b45309',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <UserMinus size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '1rem', fontWeight: 700, color: '#00204a' }}>
                  Past Employees
                </span>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  background: '#fef3c7',
                  color: '#b45309',
                  border: '1px solid #fde68a',
                  fontSize: '0.72rem',
                  fontWeight: 700
                }}>
                  {pastEmployees.length}
                </span>
              </div>
              <div style={{ fontSize: '0.79rem', color: '#64748b', marginTop: '2px' }}>
                Resigned / former employees — all profiles, attendance, overtime, and sales records are permanently preserved
              </div>
            </div>
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: '#b45309',
            fontSize: '0.8rem',
            fontWeight: 700,
            flexShrink: 0
          }}>
            <span>{pastEmployeesOpen ? 'Hide' : 'View'}</span>
            {pastEmployeesOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </div>
        </button>

        {pastEmployeesOpen && (
          <div style={{ overflowX: 'auto' }}>
            {pastEmployees.length === 0 ? (
              <div style={{ padding: '28px 20px', textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
                No past employees yet. Use the three-dot (⋮) menu on an active employee and choose <strong style={{ color: '#b45309' }}>"Resign Employee"</strong> to archive them here without deleting any data.
              </div>
            ) : (
              <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                <colgroup>
                  <col style={{ width: '80px' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '98px' }} />
                  <col style={{ width: '20%' }} />
                  <col style={{ width: '12%' }} />
                  <col style={{ width: '112px' }} />
                  <col style={{ width: '215px' }} />
                </colgroup>
                <thead>
                  <tr style={{ background: '#fffbeb', borderBottom: '1px solid #fde68a' }}>
                    <th style={{ padding: '11px 8px 11px 14px', color: '#92400e', fontWeight: 700 }}>ID</th>
                    <th style={{ padding: '11px 8px', color: '#92400e', fontWeight: 700 }}>Name</th>
                    <th style={{ padding: '11px 8px', color: '#92400e', fontWeight: 700 }}>Phone</th>
                    <th style={{ padding: '11px 8px', color: '#92400e', fontWeight: 700 }}>Email</th>
                    <th style={{ padding: '11px 8px', color: '#92400e', fontWeight: 700 }}>Dept / Role</th>
                    <th style={{ padding: '11px 8px', color: '#92400e', fontWeight: 700 }}>Left Date</th>
                    <th style={{ padding: '11px 14px 11px 8px', color: '#92400e', fontWeight: 700, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pastEmployees.map((emp) => (
                    <tr
                      key={emp.id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        background: '#ffffff',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#fffdf5'}
                      onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                    >
                      <td style={{ padding: '12px 8px 12px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#64748b', fontSize: '0.79rem', whiteSpace: 'nowrap' }}>
                        {emp.employee_code}
                      </td>

                      <td style={{ padding: '12px 8px', fontWeight: 600, color: '#334155', overflowWrap: 'break-word' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                          <span style={{ lineHeight: 1.3 }}>{emp.full_name}</span>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              fontSize: '0.62rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              padding: '2px 6px',
                              borderRadius: '9999px',
                              background: '#fef3c7',
                              color: '#b45309',
                              border: '1px solid #fde68a'
                            }}>
                              Resigned
                            </span>
                            {emp.is_sales_person && (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                fontSize: '0.62rem',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                                padding: '2px 6px',
                                borderRadius: '9999px',
                                background: 'rgba(11, 88, 168, 0.1)',
                                color: '#0056b3',
                                border: '1px solid rgba(11, 88, 168, 0.25)'
                              }}>
                                <Briefcase size={9} /> Sales
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '12px 8px', color: '#4a5568', fontSize: '0.78rem', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' }}>
                        {emp.phone || '—'}
                      </td>

                      <td style={{ padding: '12px 8px', color: '#475569', fontSize: '0.78rem', overflowWrap: 'anywhere', lineHeight: 1.35 }}>
                        {renderWrappableEmail(emp.email)}
                      </td>

                      <td style={{ padding: '12px 8px', color: '#4a5568', fontSize: '0.77rem', overflowWrap: 'break-word', lineHeight: 1.3 }}>
                        <div style={{ fontWeight: 600, color: '#334155' }}>{emp.department}</div>
                        <div style={{ color: '#64748b', fontSize: '0.73rem' }}>{emp.designation}</div>
                      </td>

                      <td style={{ padding: '12px 8px', fontSize: '0.77rem', color: '#4a5568' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#b45309' }}>
                          {emp.resigned_date || '—'}
                        </div>
                        {emp.resignation_reason && (
                          <div style={{ fontSize: '0.71rem', color: '#64748b', marginTop: '2px', overflowWrap: 'break-word' }} title={emp.resignation_reason}>
                            {emp.resignation_reason}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '12px 14px 12px 6px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '5px', alignItems: 'center', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/attendance?employee_id=${emp.id}`)}
                            title="View Past Attendance Records"
                            style={{
                              background: '#f4f8fe',
                              border: '1px solid #bfdbfe',
                              color: '#0056b3',
                              padding: '5px 7px',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 600
                            }}
                          >
                            <Calendar size={12} /> Records
                          </button>

                          <button
                            type="button"
                            onClick={() => { setSelectedEmp(emp); setEditModalOpen(true); }}
                            title="Edit Details"
                            style={{
                              background: '#f1f5f9',
                              border: '1px solid #cbd5e1',
                              color: '#2d3748',
                              padding: '5px 7px',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 600
                            }}
                          >
                            <Edit2 size={12} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleReinstateEmployee(emp)}
                            disabled={actionLoading}
                            title="Restore to Active Employees"
                            style={{
                              background: '#ecfdf5',
                              border: '1px solid #a7f3d0',
                              color: '#047857',
                              padding: '5px 7px',
                              borderRadius: '3px',
                              cursor: actionLoading ? 'not-allowed' : 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 600
                            }}
                          >
                            <RotateCcw size={12} /> Restore
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* ADD EMPLOYEE MODAL */}
      {addModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(11, 31, 58, 0.52)',
          backdropFilter: 'blur(8px)',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '4px',
            width: '100%',
            maxWidth: '520px',
            overflow: 'hidden',
            boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.16), 0 4px 8px -2px rgba(0, 32, 74, 0.06)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #cbd5e1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#00204a' }}>
                Add New Staff Member
              </h2>
              <button
                onClick={() => setAddModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="Full name"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Employee Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.employee_code}
                    onChange={(e) => setFormData({ ...formData, employee_code: e.target.value })}
                    placeholder="EMP-1006"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Email (Login Username) *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="staff@logistics.com"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Initial Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Minimum 6 chars"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98400 XXXXX"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Department</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="Operations"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Designation</label>
                <input
                  type="text"
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  placeholder="Field Executive"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  style={{ padding: '10px 16px', borderRadius: '3px', background: 'transparent', border: '1px solid #cbd5e1', color: '#4a5568', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{ padding: '10px 20px', borderRadius: '3px', background: '#0056b3', border: 'none', color: '#ffffff', fontWeight: 600, cursor: actionLoading ? 'not-allowed' : 'pointer' }}
                >
                  {actionLoading ? 'Creating...' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT EMPLOYEE MODAL */}
      {editModalOpen && selectedEmp && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(11, 31, 58, 0.52)',
          backdropFilter: 'blur(8px)',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '4px',
            width: '100%',
            maxWidth: '520px',
            overflow: 'hidden',
            boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.16), 0 4px 8px -2px rgba(0, 32, 74, 0.06)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #cbd5e1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#00204a' }}>
                Edit Employee ({selectedEmp.employee_code})
              </h2>
              <button
                onClick={() => setEditModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Full Name</label>
                <input
                  type="text"
                  required
                  value={selectedEmp.full_name}
                  onChange={(e) => setSelectedEmp({ ...selectedEmp, full_name: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Phone</label>
                  <input
                    type="text"
                    value={selectedEmp.phone || ''}
                    onChange={(e) => setSelectedEmp({ ...selectedEmp, phone: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Email</label>
                  <input
                    type="email"
                    required
                    value={selectedEmp.email}
                    onChange={(e) => setSelectedEmp({ ...selectedEmp, email: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Department</label>
                  <input
                    type="text"
                    value={selectedEmp.department}
                    onChange={(e) => setSelectedEmp({ ...selectedEmp, department: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>Designation</label>
                  <input
                    type="text"
                    value={selectedEmp.designation}
                    onChange={(e) => setSelectedEmp({ ...selectedEmp, designation: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginTop: '12px' }}>
                <div>
                  {!(currentUser && (selectedEmp.id === currentUser.employee_id || selectedEmp.user_id === currentUser.id)) &&
                    !(selectedEmp.is_resigned || selectedEmp.status === 'INACTIVE') && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedEmp;
                        setEditModalOpen(false);
                        setEmpToDelete(target);
                        setDeleteModalOpen(true);
                      }}
                      style={{
                        padding: '9px 14px',
                        borderRadius: '3px',
                        background: '#fef2f2',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#b91c1c',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.22)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#fef2f2';
                      }}
                    >
                      <Trash2 size={15} /> Delete Employee
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(false)}
                    style={{ padding: '10px 16px', borderRadius: '3px', background: 'transparent', border: '1px solid #cbd5e1', color: '#4a5568', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    style={{ padding: '10px 20px', borderRadius: '3px', background: '#0056b3', border: 'none', color: '#ffffff', fontWeight: 600, cursor: actionLoading ? 'not-allowed' : 'pointer' }}
                  >
                    {actionLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {passwordModalOpen && selectedEmp && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(11, 31, 58, 0.52)',
          backdropFilter: 'blur(8px)',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '4px',
            width: '100%',
            maxWidth: '440px',
            overflow: 'hidden',
            boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.16), 0 4px 8px -2px rgba(0, 32, 74, 0.06)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #cbd5e1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#00204a' }}>
                Reset Password for {selectedEmp.full_name}
              </h2>
              <button
                onClick={() => setPasswordModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', marginBottom: '6px' }}>New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  style={{ padding: '10px 16px', borderRadius: '3px', background: 'transparent', border: '1px solid #cbd5e1', color: '#4a5568', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{ padding: '10px 20px', borderRadius: '3px', background: '#0056b3', border: 'none', color: '#ffffff', fontWeight: 600, cursor: actionLoading ? 'not-allowed' : 'pointer' }}
                >
                  {actionLoading ? 'Updating...' : 'Set New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE EMPLOYEE CONFIRMATION MODAL */}
      {deleteModalOpen && empToDelete && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(11, 31, 58, 0.55)',
          backdropFilter: 'blur(8px)',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '4px',
            width: '100%',
            maxWidth: '460px',
            overflow: 'hidden',
            boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.16), 0 4px 8px -2px rgba(0, 32, 74, 0.06)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '3px',
                  background: 'rgba(239, 68, 68, 0.2)',
                  color: '#b91c1c',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <AlertTriangle size={20} />
                </div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#00204a' }}>
                  Confirm Employee Deletion
                </h2>
              </div>
              <button
                onClick={() => { setDeleteModalOpen(false); setEmpToDelete(null); }}
                style={{ background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <p style={{ margin: 0, fontSize: '0.92rem', color: '#2d3748', lineHeight: 1.5 }}>
                Are you sure you want to permanently delete <strong style={{ color: '#00204a' }}>{empToDelete.full_name}</strong> (<span style={{ fontFamily: 'var(--font-mono)', color: '#0056b3' }}>{empToDelete.employee_code}</span>)?
              </p>

              <div style={{
                background: '#fef2f2',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: '4px',
                padding: '12px 14px',
                color: '#b91c1c',
                fontSize: '0.82rem',
                lineHeight: 1.4
              }}>
                ⚠️ <strong>Warning:</strong> This will permanently remove the employee's profile, portal login account, and all associated attendance records. This action cannot be undone.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => { setDeleteModalOpen(false); setEmpToDelete(null); }}
                  disabled={actionLoading}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '3px',
                    background: 'transparent',
                    border: '1px solid #cbd5e1',
                    color: '#4a5568',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSubmit}
                  disabled={actionLoading}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '3px',
                    background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: actionLoading ? 'not-allowed' : 'pointer',
                    opacity: actionLoading ? 0.7 : 1,
                    boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)'
                  }}
                >
                  <Trash2 size={16} />
                  <span>{actionLoading ? 'Deleting...' : 'Permanently Delete'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RESIGN EMPLOYEE MODAL (NON-DESTRUCTIVE ARCHIVE) */}
      {resignModalOpen && empToResign && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(11, 31, 58, 0.55)',
          backdropFilter: 'blur(8px)',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #fde68a',
            borderRadius: '4px',
            width: '100%',
            maxWidth: '470px',
            overflow: 'hidden',
            boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.16), 0 4px 8px -2px rgba(0, 32, 74, 0.06)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '3px',
                  background: '#fef3c7',
                  color: '#b45309',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <UserMinus size={20} />
                </div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#00204a' }}>
                  Resign Employee
                </h2>
              </div>
              <button
                onClick={() => { setResignModalOpen(false); setEmpToResign(null); }}
                style={{ background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleResignSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <p style={{ margin: 0, fontSize: '0.92rem', color: '#2d3748', lineHeight: 1.5 }}>
                Mark <strong style={{ color: '#00204a' }}>{empToResign.full_name}</strong> (<span style={{ fontFamily: 'var(--font-mono)', color: '#0056b3' }}>{empToResign.employee_code}</span>) as a resigned / past employee?
              </p>

              <div style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '4px',
                padding: '12px 14px',
                color: '#92400e',
                fontSize: '0.82rem',
                lineHeight: 1.45
              }}>
                <strong>No data will be deleted.</strong> All profile details, attendance records, overtime logs, and sales visits will be safely preserved under <strong>Past Employees</strong> across Employees, Attendance, Sales, and Monthly Reports. Their portal login will be disabled.
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', fontWeight: 600, marginBottom: '6px' }}>
                  Last Working / Resignation Date
                </label>
                <input
                  type="date"
                  value={resignDate}
                  onChange={(e) => setResignDate(e.target.value)}
                  required
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#4a5568', fontWeight: 600, marginBottom: '6px' }}>
                  Reason / Note (Optional)
                </label>
                <input
                  type="text"
                  value={resignReason}
                  onChange={(e) => setResignReason(e.target.value)}
                  placeholder="e.g., Resigned, Relocated, Contract ended"
                  maxLength={255}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '3px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#00204a', fontSize: '0.88rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => { setResignModalOpen(false); setEmpToResign(null); }}
                  disabled={actionLoading}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '3px',
                    background: 'transparent',
                    border: '1px solid #cbd5e1',
                    color: '#4a5568',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '3px',
                    background: '#d97706',
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: actionLoading ? 'not-allowed' : 'pointer',
                    opacity: actionLoading ? 0.7 : 1
                  }}
                >
                  <UserMinus size={16} />
                  <span>{actionLoading ? 'Archiving...' : 'Move to Past Employees'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FIXED THREE-DOT DROPDOWN MENU */}
      {openMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: `${openMenu.top}px`,
            right: `${openMenu.right}px`,
            zIndex: 10000,
            minWidth: '235px',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '4px',
            boxShadow: '0 16px 36px -8px rgba(11, 31, 58, 0.22)',
            padding: '6px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          <div style={{
            padding: '6px 10px',
            fontSize: '0.72rem',
            color: '#64748b',
            fontWeight: 700,
            borderBottom: '1px solid #e2e8f0',
            marginBottom: '2px'
          }}>
            {openMenu.emp.full_name} ({openMenu.emp.employee_code})
          </div>

          <button
            type="button"
            onClick={() => handleToggleSalesRole(openMenu.emp)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '9px 10px',
              borderRadius: '3px',
              background: openMenu.emp.is_sales_person ? '#fef2f2' : '#f4f8fe',
              border: 'none',
              color: openMenu.emp.is_sales_person ? '#b91c1c' : '#0056b3',
              fontSize: '0.83rem',
              fontWeight: 600,
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'background 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = openMenu.emp.is_sales_person
                ? '#fee2e2'
                : '#e8f0fe';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = openMenu.emp.is_sales_person
                ? '#fef2f2'
                : '#f4f8fe';
            }}
          >
            <Briefcase size={15} />
            <span>
              {openMenu.emp.is_sales_person ? 'Remove Sales Person Role' : 'Mark as Sales Person'}
            </span>
          </button>

          {!(currentUser && (openMenu.emp.id === currentUser.employee_id || openMenu.emp.user_id === currentUser.id)) && (
            <button
              type="button"
              onClick={() => handleOpenResignModal(openMenu.emp)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '9px',
                padding: '9px 10px',
                borderRadius: '3px',
                background: '#fffbeb',
                border: 'none',
                color: '#b45309',
                fontSize: '0.83rem',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#fef3c7';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#fffbeb';
              }}
            >
              <UserMinus size={15} />
              <span>Resign Employee</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
