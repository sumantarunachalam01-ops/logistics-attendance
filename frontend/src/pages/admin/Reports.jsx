import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  ExternalLink,
  Users,
  UserMinus,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export default function AdminReports() {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const monthOptions = React.useMemo(() => {
    const options = [];
    const now = new Date();
    const minYear = 2026;
    const minMonth = 9; // September 2026 is the absolute earliest month

    let curYear = now.getFullYear();
    let curMonth = now.getMonth() + 1;

    while (curYear > minYear || (curYear === minYear && curMonth >= minMonth)) {
      const d = new Date(curYear, curMonth - 1, 1);
      const val = `${curYear}-${String(curMonth).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      options.push({ value: val, label });

      curMonth--;
      if (curMonth < 1) {
        curMonth = 12;
        curYear--;
      }
    }
    return options;
  }, []);

  const [reportData, setReportData] = useState([]);
  const [pastReportData, setPastReportData] = useState([]);
  const [pastSectionOpen, setPastSectionOpen] = useState(false);
  const [selectedPastEmpId, setSelectedPastEmpId] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchMonthlyReport = async (month) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/reports/monthly?month=${month}`);
      if (res.success && res.data) {
        setReportData(res.data.records || []);
        setPastReportData(res.data.past_records || []);
      }
    } catch (err) {
      console.error("Failed to load monthly company report:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyReport(selectedMonth);
  }, [selectedMonth]);

  const handleExportCsv = (status = 'ACTIVE') => {
    const token = localStorage.getItem('logitrack_token');
    const statusQuery = status === 'INACTIVE' ? '&status=INACTIVE' : '';
    window.open(`/api/reports/monthly?month=${selectedMonth}${statusQuery}&format=csv&token=${token}`, '_blank');
  };

  const getMonthDisplayName = (monthStr) => {
    const [y, m] = monthStr.split('-').map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const displayedPastRows = selectedPastEmpId
    ? pastReportData.filter(r => String(r.employee_id) === String(selectedPastEmpId))
    : pastReportData;

  return (
    <div className="admin-page-container">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, color: '#00204a' }}>
            Monthly Company Attendance Report
          </h1>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#4a5568' }}>
            Consolidated staff attendance totals, working hours, and overtime breakdown
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* Month Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} style={{ color: '#0056b3' }} />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                color: '#00204a',
                padding: '9px 14px',
                borderRadius: '3px',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {monthOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Export CSV Button */}
          <button
            onClick={() => handleExportCsv('ACTIVE')}
            style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              color: '#0b1526',
              borderRadius: '3px',
              padding: '9px 16px',
              fontSize: '0.88rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {/* Active Report Table */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '4px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px 0 rgba(0, 32, 74, 0.06)'
      }}>
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#00204a' }}>
            Company Overview — {getMonthDisplayName(selectedMonth)}
          </h2>
          <span style={{ fontSize: '0.82rem', color: '#4a5568' }}>
            Click an employee row to view complete day-by-day logs
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600 }}>Employee</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'right' }}>Present</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'right' }}>Absent</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'right' }}>Leave</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'right' }}>Total Hours</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'right' }}>Overtime</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'center' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ padding: '36px', textAlign: 'center', color: '#4a5568' }}>
                    Calculating consolidated monthly totals...
                  </td>
                </tr>
              ) : reportData.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '36px', textAlign: 'center', color: '#4a5568' }}>
                    No active employee attendance data found for this month.
                  </td>
                </tr>
              ) : (
                reportData.map((row) => (
                  <tr
                    key={row.employee_id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      transition: 'background 0.15s ease',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    onClick={() => navigate(`/admin/attendance?employee_id=${row.employee_id}&month=${selectedMonth}`)}
                  >
                    {/* Employee */}
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          background: 'rgba(15, 41, 77, 0.08)',
                          color: '#0056b3',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          flexShrink: 0
                        }}>
                          {row.full_name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0b1526' }}>{row.full_name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#4a5568' }}>
                            {row.employee_code} • {row.department}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Present */}
                    <td style={{ padding: '16px 20px', textAlign: 'right', fontWeight: 700, color: '#047857' }}>
                      {row.present_days}
                    </td>

                    {/* Absent */}
                    <td style={{ padding: '16px 20px', textAlign: 'right', fontWeight: 700, color: '#b91c1c' }}>
                      {row.absent_days}
                    </td>

                    {/* Leave */}
                    <td style={{ padding: '16px 20px', textAlign: 'right', fontWeight: 700, color: '#b45309' }}>
                      {row.leave_days}
                    </td>

                    {/* Total Hours */}
                    <td style={{ padding: '16px 20px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#0056b3' }}>
                      {row.total_hours_formatted}
                    </td>

                    {/* Overtime */}
                    <td style={{ padding: '16px 20px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#6d28d9' }}>
                      {row.overtime_formatted}
                    </td>

                    {/* Action */}
                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                      <button
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#0056b3',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.8rem',
                          fontWeight: 600
                        }}
                      >
                        <span>View</span>
                        <ExternalLink size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Separate Past Employees Collapsible Dropdown Section */}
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
          onClick={() => setPastSectionOpen(prev => !prev)}
          aria-expanded={pastSectionOpen}
          style={{
            width: '100%',
            padding: '16px 20px',
            background: pastSectionOpen ? '#fffbeb' : '#ffffff',
            border: 'none',
            borderBottom: pastSectionOpen ? '1px solid #fde68a' : 'none',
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
                  Past Employees Report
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
                  {pastReportData.length}
                </span>
              </div>
              <div style={{ fontSize: '0.79rem', color: '#64748b', marginTop: '2px' }}>
                Monthly report totals for resigned / former employees — all historical records preserved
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
            <span>{pastSectionOpen ? 'Hide' : 'View'}</span>
            {pastSectionOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </div>
        </button>

        {pastSectionOpen && (
          <div>
            {/* Filter Dropdown & Export Bar */}
            <div style={{
              padding: '12px 20px',
              background: '#fffdf5',
              borderBottom: '1px solid #fde68a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <label style={{ fontSize: '0.82rem', color: '#92400e', fontWeight: 700 }}>
                  Select Past Employee:
                </label>
                <select
                  value={selectedPastEmpId}
                  onChange={(e) => setSelectedPastEmpId(e.target.value)}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #fcd34d',
                    color: '#00204a',
                    padding: '7px 12px',
                    borderRadius: '3px',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <option value="">All Past Employees ({pastReportData.length})</option>
                  {pastReportData.map(row => (
                    <option key={row.employee_id} value={String(row.employee_id)}>
                      {row.full_name} ({row.employee_code}){row.resigned_date ? ` — Left ${row.resigned_date}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {pastReportData.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleExportCsv('INACTIVE')}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #fcd34d',
                    color: '#92400e',
                    borderRadius: '3px',
                    padding: '7px 12px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                >
                  <Download size={14} /> Export Past CSV
                </button>
              )}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: '#fffbeb', borderBottom: '1px solid #fde68a' }}>
                    <th style={{ padding: '12px 20px', color: '#92400e', fontWeight: 700 }}>Employee</th>
                    <th style={{ padding: '12px 20px', color: '#92400e', fontWeight: 700, textAlign: 'right' }}>Present</th>
                    <th style={{ padding: '12px 20px', color: '#92400e', fontWeight: 700, textAlign: 'right' }}>Absent</th>
                    <th style={{ padding: '12px 20px', color: '#92400e', fontWeight: 700, textAlign: 'right' }}>Leave</th>
                    <th style={{ padding: '12px 20px', color: '#92400e', fontWeight: 700, textAlign: 'right' }}>Total Hours</th>
                    <th style={{ padding: '12px 20px', color: '#92400e', fontWeight: 700, textAlign: 'right' }}>Overtime</th>
                    <th style={{ padding: '12px 20px', color: '#92400e', fontWeight: 700, textAlign: 'center' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="7" style={{ padding: '28px', textAlign: 'center', color: '#64748b' }}>
                        Loading past employee records...
                      </td>
                    </tr>
                  ) : displayedPastRows.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ padding: '28px', textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
                        No past employees found.
                      </td>
                    </tr>
                  ) : (
                    displayedPastRows.map((row) => (
                      <tr
                        key={row.employee_id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          transition: 'background 0.15s ease',
                          cursor: 'pointer'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#fffdf5'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        onClick={() => navigate(`/admin/attendance?employee_id=${row.employee_id}&month=${selectedMonth}`)}
                      >
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '50%',
                              background: '#fef3c7',
                              color: '#b45309',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.85rem',
                              flexShrink: 0
                            }}>
                              {row.full_name.charAt(0)}
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 600, color: '#0b1526' }}>{row.full_name}</span>
                                <span style={{
                                  fontSize: '0.62rem',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  padding: '1px 6px',
                                  borderRadius: '9999px',
                                  background: '#fef3c7',
                                  color: '#b45309',
                                  border: '1px solid #fde68a'
                                }}>
                                  Resigned
                                </span>
                              </div>
                              <div style={{ fontSize: '0.76rem', color: '#4a5568' }}>
                                {row.employee_code} • {row.department}{row.resigned_date ? ` • Left ${row.resigned_date}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right', fontWeight: 700, color: '#047857' }}>
                          {row.present_days}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right', fontWeight: 700, color: '#b91c1c' }}>
                          {row.absent_days}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right', fontWeight: 700, color: '#b45309' }}>
                          {row.leave_days}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#0056b3' }}>
                          {row.total_hours_formatted}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#6d28d9' }}>
                          {row.overtime_formatted}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                          <button
                            type="button"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#b45309',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.8rem',
                              fontWeight: 600
                            }}
                          >
                            <span>View</span>
                            <ExternalLink size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
