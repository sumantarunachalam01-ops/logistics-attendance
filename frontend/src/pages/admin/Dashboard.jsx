import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import LocationModal from '../../components/common/LocationModal';
import SelfieModal from '../../components/common/SelfieModal';
import {
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  CheckCheck,
  MapPin,
  Camera,
  RefreshCw,
  Eye,
  Calendar,
  ExternalLink,
  Moon
} from 'lucide-react';

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modals
  const [mapModal, setMapModal] = useState({ open: false, lat: null, lng: null, acc: null, title: '', time: '' });
  const [selfieModal, setSelfieModal] = useState({ open: false, filename: null, title: '', time: '', employeeName: '' });

  const fetchDashboardData = async () => {
    try {
      const res = await apiRequest('/dashboard/today');
      if (res.success && res.data) {
        setStats(res.data.stats);
        setRoster(res.data.roster || []);
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Auto refresh every 30 seconds for live roster updates
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'WORKING':
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#ecfdf5',
            color: '#047857',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '0.8rem',
            fontWeight: 700
          }}>
            🟢 Working
          </span>
        );
      case 'COMPLETED':
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(59, 130, 246, 0.15)',
            color: '#1d4ed8',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '0.8rem',
            fontWeight: 700
          }}>
            🔵 Completed
          </span>
        );
      case 'LEAVE':
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#fffbeb',
            color: '#b45309',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '0.8rem',
            fontWeight: 700
          }}>
            🟡 Leave
          </span>
        );
      case 'OVERTIME_WORKING':
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#f5f3ff',
            color: '#6d28d9',
            border: '1px solid rgba(168, 85, 247, 0.4)',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '0.8rem',
            fontWeight: 700
          }}>
            <Moon size={12} /> OT Working
          </span>
        );
      default:
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '0.8rem',
            fontWeight: 700
          }}>
            🔴 Absent
          </span>
        );
    }
  };

  return (
    <div className="admin-page-container">
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, color: '#0b2239', letterSpacing: '-0.02em' }}>
            Today's Attendance
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#475569', fontSize: '0.9rem', marginTop: '4px' }}>
            <Calendar size={15} style={{ color: '#0b58a8' }} />
            <span>{stats?.today_formatted || new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
            <span>•</span>
            <span>Live IST Roster</span>
          </div>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            color: '#0f172a',
            padding: '9px 16px',
            borderRadius: '10px',
            fontSize: '0.88rem',
            fontWeight: 600,
            cursor: refreshing ? 'not-allowed' : 'pointer'
          }}
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh Live Status'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '16px'
      }}>
        {/* Total Staff */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          boxShadow: '0 10px 28px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 #f1f5f9'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(15, 41, 77, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#0e7ac4'
          }}>
            <Users size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase' }}>Total Staff</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0b2239', lineHeight: 1.1 }}>
              {stats?.total_staff ?? '—'}
            </div>
          </div>
        </div>

        {/* Present */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          boxShadow: '0 10px 28px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 #f1f5f9'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: '#ecfdf5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#047857'
          }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase' }}>Present</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#047857', lineHeight: 1.1 }}>
              {stats?.present ?? '—'}
            </div>
          </div>
        </div>

        {/* Absent */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          boxShadow: '0 10px 28px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 #f1f5f9'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: '#fef2f2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#b91c1c'
          }}>
            <XCircle size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase' }}>Absent</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#b91c1c', lineHeight: 1.1 }}>
              {stats?.absent ?? '—'}
            </div>
          </div>
        </div>

        {/* Currently Working */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          boxShadow: '0 10px 28px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 #f1f5f9'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(15, 41, 77, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#0b58a8'
          }}>
            <Clock size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase' }}>Currently Working</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0b58a8', lineHeight: 1.1 }}>
              {stats?.currently_working ?? '—'}
            </div>
          </div>
        </div>

        {/* Completed Attendance */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          boxShadow: '0 10px 28px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 #f1f5f9'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: '#f5f3ff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#6d28d9'
          }}>
            <CheckCheck size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase' }}>Completed</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#6d28d9', lineHeight: 1.1 }}>
              {stats?.completed ?? '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Today's Roster Table */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '20px',
        overflow: 'hidden',
        boxShadow: '0 14px 36px -14px rgba(0, 0, 0, 0.72), inset 0 1px 0 #f1f5f9'
      }}>
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0b2239' }}>
            Staff Today's Roster
          </h2>
          <span style={{ fontSize: '0.85rem', color: '#475569' }}>
            Click an employee to open their monthly attendance record
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '14px 20px', color: '#475569', fontWeight: 600 }}>Employee</th>
                <th style={{ padding: '14px 20px', color: '#475569', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '14px 20px', color: '#475569', fontWeight: 600 }}>Check In</th>
                <th style={{ padding: '14px 20px', color: '#475569', fontWeight: 600 }}>Check Out</th>
                <th style={{ padding: '14px 20px', color: '#475569', fontWeight: 600 }}>Hours</th>
                <th style={{ padding: '14px 20px', color: '#475569', fontWeight: 600, textAlign: 'center' }}>Location</th>
                <th style={{ padding: '14px 20px', color: '#475569', fontWeight: 600, textAlign: 'center' }}>Selfie</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '36px', textAlign: 'center', color: '#475569' }}>
                    Loading today's attendance roster...
                  </td>
                </tr>
              ) : roster.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '36px', textAlign: 'center', color: '#475569' }}>
                    No staff members found.
                  </td>
                </tr>
              ) : (
                roster.map((row) => (
                  <tr
                    key={row.employee_id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      transition: 'background 0.15s ease',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    onClick={() => navigate(`/admin/attendance?employee_id=${row.employee_id}`)}
                  >
                    {/* Employee */}
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          background: 'rgba(15, 41, 77, 0.08)',
                          color: '#0b58a8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.85rem'
                        }}>
                          {row.full_name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{row.full_name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                            {row.employee_code} • {row.department}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td style={{ padding: '16px 20px' }}>
                      {getStatusBadge(row.status)}
                    </td>

                    {/* Check In */}
                    <td style={{ padding: '16px 20px', color: '#0f172a', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      <div>{row.check_in_formatted}</div>
                      {row.ot_check_in_formatted && row.ot_check_in_formatted !== '—' && (
                        <div style={{ fontSize: '0.73rem', color: '#6d28d9', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                          <Moon size={10} /> OT: {row.ot_check_in_formatted}
                        </div>
                      )}
                    </td>

                    {/* Check Out */}
                    <td style={{ padding: '16px 20px', color: '#0f172a', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      <div>{row.check_out_formatted}</div>
                      {row.ot_check_out_formatted && row.ot_check_out_formatted !== '—' && (
                        <div style={{ fontSize: '0.73rem', color: '#6d28d9', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                          <Moon size={10} /> OT: {row.ot_check_out_formatted}
                        </div>
                      )}
                    </td>

                    {/* Hours */}
                    <td style={{ padding: '16px 20px' }}>
                      <span style={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        color: row.status === 'WORKING' ? '#34d399' : row.status === 'OVERTIME_WORKING' ? '#c084fc' : row.status === 'COMPLETED' ? '#38bdf8' : '#94a3b8'
                      }}>
                        {row.hours_formatted}
                      </span>
                    </td>

                    {/* Location Pin Trigger */}
                    <td style={{ padding: '16px 20px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
                        {row.check_in_latitude && (
                          <button
                            onClick={() => setMapModal({
                              open: true,
                              lat: row.check_in_latitude,
                              lng: row.check_in_longitude,
                              acc: row.check_in_accuracy,
                              title: `${row.full_name} — Check-In Location`,
                              time: row.check_in_formatted
                            })}
                            title="View Check-In Coordinates on Map"
                            style={{
                              background: 'rgba(15, 41, 77, 0.07)',
                              border: '1px solid rgba(15, 41, 77, 0.26)',
                              color: '#0b58a8',
                              padding: '4px 7px',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              cursor: 'pointer'
                            }}
                          >
                            <MapPin size={12} /> In
                          </button>
                        )}
                        {row.check_out_latitude && (
                          <button
                            onClick={() => setMapModal({
                              open: true,
                              lat: row.check_out_latitude,
                              lng: row.check_out_longitude,
                              acc: row.check_out_accuracy,
                              title: `${row.full_name} — Check-Out Location`,
                              time: row.check_out_formatted
                            })}
                            title="View Check-Out Coordinates on Map"
                            style={{
                              background: 'rgba(168, 85, 247, 0.12)',
                              border: '1px solid rgba(168, 85, 247, 0.3)',
                              color: '#6d28d9',
                              padding: '4px 7px',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              cursor: 'pointer'
                            }}
                          >
                            <MapPin size={12} /> Out
                          </button>
                        )}
                        {row.ot_check_in_latitude && (
                          <button
                            onClick={() => setMapModal({
                              open: true,
                              lat: row.ot_check_in_latitude,
                              lng: row.ot_check_in_longitude,
                              acc: row.ot_check_in_accuracy,
                              title: `${row.full_name} — OT Check-In Location`,
                              time: row.ot_check_in_formatted
                            })}
                            title="View Overtime Check-In Coordinates"
                            style={{
                              background: 'rgba(168, 85, 247, 0.18)',
                              border: '1px solid rgba(168, 85, 247, 0.35)',
                              color: '#d8b4fe',
                              padding: '4px 7px',
                              borderRadius: '6px',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              cursor: 'pointer'
                            }}
                          >
                            <Moon size={10} /> OT In
                          </button>
                        )}
                        {row.ot_check_out_latitude && (
                          <button
                            onClick={() => setMapModal({
                              open: true,
                              lat: row.ot_check_out_latitude,
                              lng: row.ot_check_out_longitude,
                              acc: row.ot_check_out_accuracy,
                              title: `${row.full_name} — OT Check-Out Location`,
                              time: row.ot_check_out_formatted
                            })}
                            title="View Overtime Check-Out Coordinates"
                            style={{
                              background: 'rgba(168, 85, 247, 0.18)',
                              border: '1px solid rgba(168, 85, 247, 0.35)',
                              color: '#d8b4fe',
                              padding: '4px 7px',
                              borderRadius: '6px',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              cursor: 'pointer'
                            }}
                          >
                            <Moon size={10} /> OT Out
                          </button>
                        )}
                        {!row.check_in_latitude && !row.check_out_latitude && !row.ot_check_in_latitude && !row.ot_check_out_latitude && (
                          <span style={{ color: '#64748b' }}>—</span>
                        )}
                      </div>
                    </td>

                    {/* Selfie Trigger */}
                    <td style={{ padding: '16px 20px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
                        {row.check_in_selfie && (
                          <button
                            onClick={() => setSelfieModal({
                              open: true,
                              filename: row.check_in_selfie,
                              title: `${row.full_name} — Check-In Selfie`,
                              time: row.check_in_formatted,
                              employeeName: row.full_name
                            })}
                            title="View Verified Check-In Selfie"
                            style={{
                              background: '#ecfdf5',
                              border: '1px solid rgba(16, 185, 129, 0.3)',
                              color: '#047857',
                              padding: '4px 6px',
                              borderRadius: '6px',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              cursor: 'pointer'
                            }}
                          >
                            <Camera size={11} /> In
                          </button>
                        )}
                        {row.check_out_selfie && (
                          <button
                            onClick={() => setSelfieModal({
                              open: true,
                              filename: row.check_out_selfie,
                              title: `${row.full_name} — Check-Out Selfie`,
                              time: row.check_out_formatted,
                              employeeName: row.full_name
                            })}
                            title="View Verified Check-Out Selfie"
                            style={{
                              background: 'rgba(168, 85, 247, 0.12)',
                              border: '1px solid rgba(168, 85, 247, 0.3)',
                              color: '#6d28d9',
                              padding: '4px 6px',
                              borderRadius: '6px',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              cursor: 'pointer'
                            }}
                          >
                            <Camera size={11} /> Out
                          </button>
                        )}
                        {row.ot_check_in_selfie && (
                          <button
                            onClick={() => setSelfieModal({
                              open: true,
                              filename: row.ot_check_in_selfie,
                              title: `${row.full_name} — OT Check-In Selfie`,
                              time: row.ot_check_in_formatted,
                              employeeName: row.full_name
                            })}
                            title="View Overtime Check-In Selfie"
                            style={{
                              background: 'rgba(168, 85, 247, 0.18)',
                              border: '1px solid rgba(168, 85, 247, 0.35)',
                              color: '#d8b4fe',
                              padding: '3px 6px',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            🌙 OT In
                          </button>
                        )}
                        {row.ot_check_out_selfie && (
                          <button
                            onClick={() => setSelfieModal({
                              open: true,
                              filename: row.ot_check_out_selfie,
                              title: `${row.full_name} — OT Check-Out Selfie`,
                              time: row.ot_check_out_formatted,
                              employeeName: row.full_name
                            })}
                            title="View Overtime Check-Out Selfie"
                            style={{
                              background: 'rgba(168, 85, 247, 0.18)',
                              border: '1px solid rgba(168, 85, 247, 0.35)',
                              color: '#d8b4fe',
                              padding: '3px 6px',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            🌙 OT Out
                          </button>
                        )}
                        {!row.check_in_selfie && !row.check_out_selfie && !row.ot_check_in_selfie && !row.ot_check_out_selfie && (
                          <span style={{ color: '#64748b' }}>—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Location Modal */}
      <LocationModal
        isOpen={mapModal.open}
        onClose={() => setMapModal(prev => ({ ...prev, open: false }))}
        latitude={mapModal.lat}
        longitude={mapModal.lng}
        accuracy={mapModal.acc}
        title={mapModal.title}
        time={mapModal.time}
      />

      {/* Selfie Modal */}
      <SelfieModal
        isOpen={selfieModal.open}
        onClose={() => setSelfieModal(prev => ({ ...prev, open: false }))}
        filename={selfieModal.filename}
        title={selfieModal.title}
        time={selfieModal.time}
        employeeName={selfieModal.employeeName}
      />
    </div>
  );
}
