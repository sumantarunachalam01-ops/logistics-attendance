import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest, getSelfieUrl } from '../../services/api';
import LocationModal from '../../components/common/LocationModal';
import SelfieModal from '../../components/common/SelfieModal';
import {
  Calendar,
  Users,
  MapPin,
  Camera,
  Clock,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  X,
  Eye,
  CheckCircle,
  AlertTriangle,
  Moon
} from 'lucide-react';

export default function AdminAttendance() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlEmpId = searchParams.get('employee_id');
  const urlMonth = searchParams.get('month');

  const [employees, setEmployees] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState(urlEmpId ? parseInt(urlEmpId) : null);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    if (urlMonth && /^\d{4}-\d{2}$/.test(urlMonth)) return urlMonth;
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

  const [attendanceData, setAttendanceData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Selected Day Details Modal
  const [dayDetails, setDayDetails] = useState(null);

  // Map & Selfie Modals
  const [mapModal, setMapModal] = useState({ open: false, lat: null, lng: null, acc: null, title: '', time: '' });
  const [selfieModal, setSelfieModal] = useState({ open: false, filename: null, title: '', time: '', employeeName: '' });

  // Fetch employees for dropdown
  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const res = await apiRequest('/employees');
        if (res.success && res.data) {
          const staffEmps = (res.data.employees || []).filter(e => e.role === 'STAFF' || e.user_active || e.is_resigned || e.status === 'INACTIVE');
          setEmployees(staffEmps);
        }
      } catch (err) {
        console.error("Failed to load employees dropdown:", err);
      }
    };
    loadEmployees();
  }, []);

  // Update selectedEmpId / month when URL param changes
  useEffect(() => {
    if (urlMonth && /^\d{4}-\d{2}$/.test(urlMonth)) {
      setSelectedMonth(urlMonth);
    }
    if (urlEmpId) {
      setSelectedEmpId(parseInt(urlEmpId));
    } else {
      setSelectedEmpId(null);
      setAttendanceData(null);
    }
  }, [urlEmpId, urlMonth]);

  // Fetch Monthly Attendance for selected employee
  const fetchMonthlyAttendance = async (empId, month) => {
    if (!empId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest(`/attendance/employee/${empId}/monthly?month=${month}`);
      if (res.success && res.data) {
        setAttendanceData(res.data);
      }
    } catch (err) {
      console.error("Failed to load monthly attendance:", err);
      setErrorMsg(err.message || "Failed to load monthly attendance.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedEmpId) {
      fetchMonthlyAttendance(selectedEmpId, selectedMonth);
    }
  }, [selectedEmpId, selectedMonth]);

  const handleEmployeeChange = (e) => {
    const val = e.target.value;
    if (!val) {
      setSelectedEmpId(null);
      setAttendanceData(null);
      setSearchParams({});
      return;
    }
    const id = parseInt(val);
    setSelectedEmpId(id);
    setSearchParams({ employee_id: id });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PRESENT':
        return (
          <span style={{
            background: '#ecfdf5',
            color: '#047857',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            padding: '2px 8px',
            borderRadius: '9999px',
            fontSize: '0.78rem',
            fontWeight: 700
          }}>
            PRESENT
          </span>
        );
      case 'ABSENT':
        return (
          <span style={{
            background: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            padding: '2px 8px',
            borderRadius: '9999px',
            fontSize: '0.78rem',
            fontWeight: 700
          }}>
            ABSENT
          </span>
        );
      case 'LEAVE':
        return (
          <span style={{
            background: '#fffbeb',
            color: '#b45309',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            padding: '2px 8px',
            borderRadius: '9999px',
            fontSize: '0.78rem',
            fontWeight: 700
          }}>
            LEAVE
          </span>
        );
      case 'OVERTIME_WORKING':
        return (
          <span style={{
            background: '#f5f3ff',
            color: '#6d28d9',
            border: '1px solid rgba(168, 85, 247, 0.4)',
            padding: '2px 8px',
            borderRadius: '9999px',
            fontSize: '0.78rem',
            fontWeight: 700
          }}>
            OT WORKING
          </span>
        );
      case 'WEEK_OFF':
        return (
          <span style={{
            background: 'rgba(148, 163, 184, 0.15)',
            color: '#4a5568',
            border: '1px solid rgba(148, 163, 184, 0.3)',
            padding: '2px 8px',
            borderRadius: '9999px',
            fontSize: '0.78rem',
            fontWeight: 600
          }}>
            WEEK OFF
          </span>
        );
      default:
        return (
          <span style={{
            background: 'rgba(148, 163, 184, 0.1)',
            color: '#64748b',
            padding: '2px 8px',
            borderRadius: '9999px',
            fontSize: '0.78rem'
          }}>
            {status}
          </span>
        );
    }
  };

  const activeEmployees = employees.filter(e => !(e.is_resigned || e.status === 'INACTIVE'));
  const pastEmployees = employees.filter(e => (e.is_resigned || e.status === 'INACTIVE'));
  const selectedActiveId = activeEmployees.some(e => e.id === selectedEmpId) ? String(selectedEmpId) : '';
  const selectedPastId = pastEmployees.some(e => e.id === selectedEmpId) ? String(selectedEmpId) : '';
  const selectedEmpRecord = attendanceData?.summary?.employee || employees.find(e => e.id === selectedEmpId);
  const selectedEmpName = selectedEmpRecord?.full_name || 'Employee';
  const isSelectedEmpPast = !!(selectedEmpRecord?.is_resigned || selectedEmpRecord?.status === 'INACTIVE');

  return (
    <div className="admin-page-container">
      {/* Top Filter Bar */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '4px',
        padding: '20px 24px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        boxShadow: '0 1px 3px 0 rgba(0, 32, 74, 0.06)'
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#00204a' }}>
            Monthly Attendance Verification
          </h1>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#4a5568' }}>
            Inspect daily clock times, GPS locations, and live selfie photos
          </p>
        </div>

        {/* Selectors */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* Active Employee Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '0.84rem', color: '#4a5568', fontWeight: 600 }}>Employee:</label>
            <select
              value={selectedActiveId}
              onChange={handleEmployeeChange}
              style={{
                background: '#f8fafc',
                border: `1px solid ${selectedActiveId ? '#0056b3' : '#cbd5e1'}`,
                color: '#00204a',
                padding: '9px 12px',
                borderRadius: '3px',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <option value="">Select Employee</option>
              {activeEmployees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.employee_code})
                </option>
              ))}
            </select>
          </div>

          {/* Separate Past Employees Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '0.84rem', color: '#92400e', fontWeight: 700 }}>Past Employees:</label>
            <select
              value={selectedPastId}
              onChange={handleEmployeeChange}
              style={{
                background: selectedPastId ? '#fffbeb' : '#f8fafc',
                border: `1px solid ${selectedPastId ? '#d97706' : '#fcd34d'}`,
                color: selectedPastId ? '#92400e' : '#4a5568',
                padding: '9px 12px',
                borderRadius: '3px',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <option value="">
                {pastEmployees.length > 0 ? `Select Past Employee (${pastEmployees.length})` : 'No Past Employees'}
              </option>
              {pastEmployees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.employee_code}){emp.resigned_date ? ` — Left ${emp.resigned_date}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Month Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '0.84rem', color: '#4a5568', fontWeight: 600 }}>Month:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                color: '#00204a',
                padding: '9px 12px',
                borderRadius: '3px',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {monthOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Empty Prompt when no employee is selected yet */}
      {!selectedEmpId ? (
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderTop: '3px solid #0056b3',
          borderRadius: '4px',
          padding: '56px 24px',
          textAlign: 'center',
          boxShadow: '0 1px 3px 0 rgba(0, 32, 74, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '4px',
            background: '#f4f8fe',
            border: '1px solid #cbd5e1',
            color: '#0056b3',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '4px'
          }}>
            <Users size={24} />
          </div>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#00204a' }}>
            Select an employee to view attendance
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#4a5568', maxWidth: '460px' }}>
            Choose an active employee or a past employee from the dropdowns above to inspect their monthly attendance summary, GPS locations, and selfies for{' '}
            <strong style={{ color: '#00204a' }}>
              {monthOptions.find(o => o.value === selectedMonth)?.label || selectedMonth}
            </strong>.
          </p>
        </div>
      ) : (
        <>
          {/* Header Banner */}
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: '#00204a' }}>
          {selectedEmpName} — {attendanceData?.summary?.month_formatted || monthOptions.find(o => o.value === selectedMonth)?.label || 'Current Month'}
        </h2>
        {isSelectedEmpPast && (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.72rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            padding: '4px 10px',
            borderRadius: '9999px',
            background: '#fef3c7',
            color: '#b45309',
            border: '1px solid #fde68a'
          }}>
            Past Employee{selectedEmpRecord?.resigned_date ? ` • Left ${selectedEmpRecord.resigned_date}` : ''}
          </span>
        )}
        {attendanceData?.summary?.employee?.department && (
          <span style={{ fontSize: '0.9rem', color: '#0056b3', fontWeight: 600 }}>
            {attendanceData.summary.employee.department} • {attendanceData.summary.employee.designation}
          </span>
        )}
      </div>

      {/* Summary Cards */}
      {attendanceData?.summary && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '14px'
        }}>
          {/* Present Days */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            padding: '16px',
            borderLeft: '4px solid #10b981'
          }}>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', textTransform: 'uppercase', fontWeight: 600 }}>Present Days</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#047857', marginTop: '2px' }}>
              {attendanceData.summary.present_days}
            </div>
          </div>

          {/* Absent Days */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            padding: '16px',
            borderLeft: '4px solid #ef4444'
          }}>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', textTransform: 'uppercase', fontWeight: 600 }}>Absent Days</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b91c1c', marginTop: '2px' }}>
              {attendanceData.summary.absent_days}
            </div>
          </div>

          {/* Leave Days */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            padding: '16px',
            borderLeft: '4px solid #f59e0b'
          }}>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', textTransform: 'uppercase', fontWeight: 600 }}>Leave Days</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b45309', marginTop: '2px' }}>
              {attendanceData.summary.leave_days}
            </div>
          </div>

          {/* Total Hours */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            padding: '16px',
            borderLeft: '4px solid #38bdf8'
          }}>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', textTransform: 'uppercase', fontWeight: 600 }}>Total Hours</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0056b3', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
              {attendanceData.summary.total_hours_formatted}
            </div>
          </div>

          {/* Average Hours/Day */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            padding: '16px',
            borderLeft: '4px solid #818cf8'
          }}>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', textTransform: 'uppercase', fontWeight: 600 }}>Average Hours/Day</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0066cc', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
              {attendanceData.summary.average_hours_formatted}
            </div>
          </div>

          {/* Total Overtime */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            padding: '16px',
            borderLeft: '4px solid #a855f7'
          }}>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', textTransform: 'uppercase', fontWeight: 600 }}>Total Overtime</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#6d28d9', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
              {attendanceData.summary.total_overtime_formatted}
            </div>
          </div>
        </div>
      )}

      {/* Daily Breakdown Table */}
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
          justifyContent: 'space-between'
        }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#00204a' }}>
            Daily Attendance Log
          </h3>
          <span style={{ fontSize: '0.82rem', color: '#4a5568' }}>
            Click any row to open the complete Verification view with GPS map and full-resolution selfies
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600 }}>Date</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600 }}>In Time</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600 }}>Out Time</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600 }}>Hours</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'center' }}>In Location</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'center' }}>Out Location</th>
                <th style={{ padding: '14px 20px', color: '#4a5568', fontWeight: 600, textAlign: 'center' }}>Selfies</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ padding: '36px', textAlign: 'center', color: '#4a5568' }}>
                    Loading monthly attendance log...
                  </td>
                </tr>
              ) : attendanceData?.days?.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ padding: '36px', textAlign: 'center', color: '#4a5568' }}>
                    No records found for this month.
                  </td>
                </tr>
              ) : (
                attendanceData?.days?.map((day) => {
                  const hasRecord = !!day.id;
                  const isPresent = day.status === 'PRESENT';

                  return (
                    <tr
                      key={day.date}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        cursor: hasRecord ? 'pointer' : 'default',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => hasRecord && (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={(e) => hasRecord && (e.currentTarget.style.background = 'transparent')}
                      onClick={() => hasRecord && setDayDetails(day)}
                    >
                      {/* Date */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ fontWeight: 600, color: '#00204a' }}>{day.date_short}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{day.day_name}</div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 20px' }}>
                        {getStatusBadge(day.status)}
                      </td>

                      {/* In Time */}
                      <td style={{ padding: '14px 20px', color: '#0b1526', fontFamily: 'var(--font-mono)' }}>
                        <div>{day.check_in_time}</div>
                        {day.ot_check_in_time && day.ot_check_in_time !== '—' && (
                          <div style={{ fontSize: '0.73rem', color: '#6d28d9', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Moon size={11} /> OT: {day.ot_check_in_time}
                          </div>
                        )}
                      </td>

                      {/* Out Time */}
                      <td style={{ padding: '14px 20px', color: '#0b1526', fontFamily: 'var(--font-mono)' }}>
                        <div>{day.check_out_time}</div>
                        {day.ot_check_out_time && day.ot_check_out_time !== '—' && (
                          <div style={{ fontSize: '0.73rem', color: '#6d28d9', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Moon size={11} /> OT: {day.ot_check_out_time}
                          </div>
                        )}
                      </td>

                      {/* Hours */}
                      <td style={{ padding: '14px 20px', fontFamily: 'var(--font-mono)', fontWeight: 600, color: isPresent ? '#38bdf8' : '#94a3b8' }}>
                        <div>{day.duration_formatted}</div>
                        {day.ot_work_minutes > 0 && (
                          <div style={{ fontSize: '0.73rem', color: '#b45309', marginTop: '3px' }}>
                            +OT: {day.ot_duration_formatted}
                          </div>
                        )}
                      </td>

                      {/* In Location */}
                      <td style={{ padding: '14px 20px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                          {day.check_in_latitude ? (
                            <button
                              onClick={() => setMapModal({
                                open: true,
                                lat: day.check_in_latitude,
                                lng: day.check_in_longitude,
                                acc: day.check_in_accuracy,
                                title: `${selectedEmpName} — Check-In (${day.date_short})`,
                                time: day.check_in_time
                              })}
                              style={{
                                background: 'rgba(15, 41, 77, 0.07)',
                                border: '1px solid rgba(15, 41, 77, 0.26)',
                                color: '#0056b3',
                                padding: '4px 8px',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <MapPin size={12} /> View
                            </button>
                          ) : null}

                          {day.ot_check_in_latitude && (
                            <button
                              onClick={() => setMapModal({
                                open: true,
                                lat: day.ot_check_in_latitude,
                                lng: day.ot_check_in_longitude,
                                acc: day.ot_check_in_accuracy,
                                title: `${selectedEmpName} — OT Check-In (${day.date_short})`,
                                time: day.ot_check_in_time
                              })}
                              style={{
                                background: '#f5f3ff',
                                border: '1px solid rgba(168, 85, 247, 0.3)',
                                color: '#6d28d9',
                                padding: '3px 6px',
                                borderRadius: '6px',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px'
                              }}
                            >
                              <Moon size={10} /> OT In
                            </button>
                          )}

                          {!day.check_in_latitude && !day.ot_check_in_latitude && (
                            <span style={{ color: '#64748b' }}>—</span>
                          )}
                        </div>
                      </td>

                      {/* Out Location */}
                      <td style={{ padding: '14px 20px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                          {day.check_out_latitude ? (
                            <button
                              onClick={() => setMapModal({
                                open: true,
                                lat: day.check_out_latitude,
                                lng: day.check_out_longitude,
                                acc: day.check_out_accuracy,
                                title: `${selectedEmpName} — Check-Out (${day.date_short})`,
                                time: day.check_out_time
                              })}
                              style={{
                                background: 'rgba(168, 85, 247, 0.12)',
                                border: '1px solid rgba(168, 85, 247, 0.3)',
                                color: '#6d28d9',
                                padding: '4px 8px',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <MapPin size={12} /> View
                            </button>
                          ) : null}

                          {day.ot_check_out_latitude && (
                            <button
                              onClick={() => setMapModal({
                                open: true,
                                lat: day.ot_check_out_latitude,
                                lng: day.ot_check_out_longitude,
                                acc: day.ot_check_out_accuracy,
                                title: `${selectedEmpName} — OT Check-Out (${day.date_short})`,
                                time: day.ot_check_out_time
                              })}
                              style={{
                                background: '#f5f3ff',
                                border: '1px solid rgba(168, 85, 247, 0.3)',
                                color: '#6d28d9',
                                padding: '3px 6px',
                                borderRadius: '6px',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px'
                              }}
                            >
                              <Moon size={10} /> OT Out
                            </button>
                          )}

                          {!day.check_out_latitude && !day.ot_check_out_latitude && (
                            <span style={{ color: '#64748b' }}>—</span>
                          )}
                        </div>
                      </td>

                      {/* Selfies */}
                      <td style={{ padding: '14px 20px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            {day.check_in_selfie && (
                              <button
                                onClick={() => setSelfieModal({
                                  open: true,
                                  filename: day.check_in_selfie,
                                  title: `Check-In Selfie (${day.date_short})`,
                                  time: day.check_in_time,
                                  employeeName: selectedEmpName
                                })}
                                title="Check-In Selfie"
                                style={{
                                  background: '#ecfdf5',
                                  border: '1px solid rgba(16, 185, 129, 0.3)',
                                  color: '#047857',
                                  padding: '4px 6px',
                                  borderRadius: '6px',
                                  fontSize: '0.74rem',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                📷 In
                              </button>
                            )}
                            {day.check_out_selfie && (
                              <button
                                onClick={() => setSelfieModal({
                                  open: true,
                                  filename: day.check_out_selfie,
                                  title: `Check-Out Selfie (${day.date_short})`,
                                  time: day.check_out_time,
                                  employeeName: selectedEmpName
                                })}
                                title="Check-Out Selfie"
                                style={{
                                  background: 'rgba(168, 85, 247, 0.12)',
                                  border: '1px solid rgba(168, 85, 247, 0.3)',
                                  color: '#6d28d9',
                                  padding: '4px 6px',
                                  borderRadius: '6px',
                                  fontSize: '0.74rem',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                📷 Out
                              </button>
                            )}
                          </div>

                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            {day.ot_check_in_selfie && (
                              <button
                                onClick={() => setSelfieModal({
                                  open: true,
                                  filename: day.ot_check_in_selfie,
                                  title: `OT Check-In Selfie (${day.date_short})`,
                                  time: day.ot_check_in_time,
                                  employeeName: selectedEmpName
                                })}
                                title="OT Check-In Selfie"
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
                            {day.ot_check_out_selfie && (
                              <button
                                onClick={() => setSelfieModal({
                                  open: true,
                                  filename: day.ot_check_out_selfie,
                                  title: `OT Check-Out Selfie (${day.date_short})`,
                                  time: day.ot_check_out_time,
                                  employeeName: selectedEmpName
                                })}
                                title="OT Check-Out Selfie"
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
                          </div>

                          {!day.check_in_selfie && !day.check_out_selfie && !day.ot_check_in_selfie && !day.ot_check_out_selfie && (
                            <span style={{ color: '#64748b' }}>—</span>
                          )}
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
        </>
      )}

      {/* DETAILED ATTENDANCE VIEW MODAL (Section 12 Specification) */}
      {dayDetails && (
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
            border: '1px solid #cbd5e1',
            borderRadius: '22px',
            width: '100%',
            maxWidth: '680px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.16), 0 4px 8px -2px rgba(0, 32, 74, 0.06)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #cbd5e1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              background: '#ffffff',
              zIndex: 10
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#00204a' }}>
                  {selectedEmpName} — {dayDetails.date_display}
                </h2>
                <span style={{ fontSize: '0.82rem', color: '#4a5568' }}>
                  Attendance Verification Record
                </span>
              </div>
              <button
                onClick={() => setDayDetails(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#4a5568',
                  cursor: 'pointer',
                  padding: '6px'
                }}
              >
                <X size={22} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* Overall Attendance Summary Box */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '4px',
                padding: '18px 22px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '14px'
              }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#4a5568' }}>Status</div>
                  <div style={{ marginTop: '4px' }}>{getStatusBadge(dayDetails.status)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#4a5568' }}>Check In</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0b1526', fontFamily: 'var(--font-mono)' }}>
                    {dayDetails.check_in_exact || dayDetails.check_in_time}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#4a5568' }}>Check Out</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0b1526', fontFamily: 'var(--font-mono)' }}>
                    {dayDetails.check_out_exact || dayDetails.check_out_time}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#4a5568' }}>Total Worked</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0056b3', fontFamily: 'var(--font-mono)' }}>
                    {dayDetails.duration_formatted}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#4a5568' }}>Overtime</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#b45309', fontFamily: 'var(--font-mono)' }}>
                    {dayDetails.overtime_formatted}
                  </div>
                </div>
              </div>

              {/* Check-In Verification Section */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '4px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#047857', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={18} /> Check-In Verification
                  </h3>
                  <span style={{ fontSize: '0.85rem', color: '#4a5568', fontFamily: 'var(--font-mono)' }}>
                    {dayDetails.check_in_exact || dayDetails.check_in_time}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  {/* Location column */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '0.82rem', color: '#4a5568', fontWeight: 600 }}>GPS Location</div>
                    {dayDetails.check_in_latitude ? (
                      <>
                        <div style={{ fontSize: '0.88rem', color: '#0b1526', fontFamily: 'var(--font-mono)' }}>
                          Latitude: {Number(dayDetails.check_in_latitude).toFixed(6)}<br />
                          Longitude: {Number(dayDetails.check_in_longitude).toFixed(6)}<br />
                          Accuracy: {Number(dayDetails.check_in_accuracy).toFixed(0)} meters
                        </div>

                        <button
                          onClick={() => setMapModal({
                            open: true,
                            lat: dayDetails.check_in_latitude,
                            lng: dayDetails.check_in_longitude,
                            acc: dayDetails.check_in_accuracy,
                            title: `Check-In Location (${dayDetails.date_short})`,
                            time: dayDetails.check_in_time
                          })}
                          style={{
                            alignSelf: 'flex-start',
                            background: '#0056b3',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '3px',
                            padding: '8px 14px',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer',
                            marginTop: '6px'
                          }}
                        >
                          <MapPin size={14} /> VIEW CHECK-IN LOCATION
                        </button>
                      </>
                    ) : (
                      <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No location recorded.</span>
                    )}
                  </div>

                  {/* Selfie column */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '0.82rem', color: '#4a5568', fontWeight: 600 }}>Check-in Selfie</div>
                    {dayDetails.check_in_selfie ? (
                      <div
                        onClick={() => setSelfieModal({
                          open: true,
                          filename: dayDetails.check_in_selfie,
                          title: `Check-In Selfie (${dayDetails.date_short})`,
                          time: dayDetails.check_in_time,
                          employeeName: selectedEmpName
                        })}
                        style={{
                          width: '120px',
                          height: '120px',
                          borderRadius: '4px',
                          overflow: 'hidden',
                          border: '2px solid rgba(16, 185, 129, 0.4)',
                          cursor: 'pointer',
                          position: 'relative'
                        }}
                      >
                        <img
                          src={getSelfieUrl(dayDetails.check_in_selfie)}
                          alt="Check-in selfie"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            if (e.currentTarget.nextSibling) {
                              e.currentTarget.parentElement.style.display = 'flex';
                              e.currentTarget.parentElement.style.alignItems = 'center';
                              e.currentTarget.parentElement.style.justifyContent = 'center';
                              e.currentTarget.parentElement.style.background = '#f1f5f9';
                            }
                          }}
                        />
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: '#f1f5f9',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#ffffff',
                          opacity: 0,
                          transition: 'opacity 0.2s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                        onMouseLeave={(e) => e.currentTarget.style.opacity = '0'}
                        >
                          <Eye size={20} />
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No selfie recorded.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Check-Out Verification Section */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '4px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#6d28d9', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={18} /> Check-Out Verification
                  </h3>
                  <span style={{ fontSize: '0.85rem', color: '#4a5568', fontFamily: 'var(--font-mono)' }}>
                    {dayDetails.check_out_exact || dayDetails.check_out_time}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  {/* Location column */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '0.82rem', color: '#4a5568', fontWeight: 600 }}>GPS Location</div>
                    {dayDetails.check_out_latitude ? (
                      <>
                        <div style={{ fontSize: '0.88rem', color: '#0b1526', fontFamily: 'var(--font-mono)' }}>
                          Latitude: {Number(dayDetails.check_out_latitude).toFixed(6)}<br />
                          Longitude: {Number(dayDetails.check_out_longitude).toFixed(6)}<br />
                          Accuracy: {Number(dayDetails.check_out_accuracy).toFixed(0)} meters
                        </div>

                        <button
                          onClick={() => setMapModal({
                            open: true,
                            lat: dayDetails.check_out_latitude,
                            lng: dayDetails.check_out_longitude,
                            acc: dayDetails.check_out_accuracy,
                            title: `Check-Out Location (${dayDetails.date_short})`,
                            time: dayDetails.check_out_time
                          })}
                          style={{
                            alignSelf: 'flex-start',
                            background: '#7c3aed',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '3px',
                            padding: '8px 14px',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer',
                            marginTop: '6px'
                          }}
                        >
                          <MapPin size={14} /> VIEW CHECK-OUT LOCATION
                        </button>
                      </>
                    ) : (
                      <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No checkout location recorded.</span>
                    )}
                  </div>

                  {/* Selfie column */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '0.82rem', color: '#4a5568', fontWeight: 600 }}>Check-out Selfie</div>
                    {dayDetails.check_out_selfie ? (
                      <div
                        onClick={() => setSelfieModal({
                          open: true,
                          filename: dayDetails.check_out_selfie,
                          title: `Check-Out Selfie (${dayDetails.date_short})`,
                          time: dayDetails.check_out_time,
                          employeeName: selectedEmpName
                        })}
                        style={{
                          width: '120px',
                          height: '120px',
                          borderRadius: '4px',
                          overflow: 'hidden',
                          border: '2px solid rgba(168, 85, 247, 0.4)',
                          cursor: 'pointer',
                          position: 'relative'
                        }}
                      >
                        <img
                          src={getSelfieUrl(dayDetails.check_out_selfie)}
                          alt="Check-out selfie"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            if (e.currentTarget.nextSibling) {
                              e.currentTarget.parentElement.style.display = 'flex';
                              e.currentTarget.parentElement.style.alignItems = 'center';
                              e.currentTarget.parentElement.style.justifyContent = 'center';
                              e.currentTarget.parentElement.style.background = '#f1f5f9';
                            }
                          }}
                        />
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: '#f1f5f9',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#ffffff',
                          opacity: 0,
                          transition: 'opacity 0.2s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                        onMouseLeave={(e) => e.currentTarget.style.opacity = '0'}
                        >
                          <Eye size={20} />
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No checkout selfie recorded.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Overtime / Night Shift Verification Section */}
              {(dayDetails.ot_check_in_time !== '—' || dayDetails.ot_work_minutes > 0 || dayDetails.ot_status === 'ACTIVE') && (
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid rgba(168, 85, 247, 0.3)',
                  borderRadius: '4px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#6d28d9', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Moon size={18} /> Overtime / Night Shift Verification
                    </h3>
                    <span style={{
                      background: '#f5f3ff',
                      border: '1px solid rgba(168, 85, 247, 0.3)',
                      color: '#6d28d9',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      fontSize: '0.78rem',
                      fontWeight: 700
                    }}>
                      {dayDetails.ot_status === 'ACTIVE' ? 'IN PROGRESS' : `${dayDetails.ot_duration_formatted || `${dayDetails.ot_work_minutes}m`} WORKED`}
                    </span>
                  </div>

                  {/* Overtime Check-In */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '0.82rem', color: '#4a5568', fontWeight: 600 }}>
                        OT Check-In ({dayDetails.ot_check_in_exact || dayDetails.ot_check_in_time})
                      </div>
                      {dayDetails.ot_check_in_latitude ? (
                        <>
                          <div style={{ fontSize: '0.85rem', color: '#0b1526', fontFamily: 'var(--font-mono)' }}>
                            Latitude: {Number(dayDetails.ot_check_in_latitude).toFixed(6)}<br />
                            Longitude: {Number(dayDetails.ot_check_in_longitude).toFixed(6)}<br />
                            Accuracy: {Number(dayDetails.ot_check_in_accuracy).toFixed(0)} meters
                          </div>
                          <button
                            onClick={() => setMapModal({
                              open: true,
                              lat: dayDetails.ot_check_in_latitude,
                              lng: dayDetails.ot_check_in_longitude,
                              acc: dayDetails.ot_check_in_accuracy,
                              title: `${selectedEmpName} — OT Check-In (${dayDetails.date_short})`,
                              time: dayDetails.ot_check_in_time
                            })}
                            style={{
                              alignSelf: 'flex-start',
                              background: '#0056b3',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '3px',
                              padding: '8px 14px',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: 'pointer',
                              marginTop: '6px'
                            }}
                          >
                            <MapPin size={14} /> VIEW OT IN LOCATION
                          </button>
                        </>
                      ) : (
                        <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No OT check-in location recorded.</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '0.82rem', color: '#4a5568', fontWeight: 600 }}>OT Check-In Selfie</div>
                      {dayDetails.ot_check_in_selfie ? (
                        <div
                          onClick={() => setSelfieModal({
                            open: true,
                            filename: dayDetails.ot_check_in_selfie,
                            title: `OT Check-In Selfie (${dayDetails.date_short})`,
                            time: dayDetails.ot_check_in_time,
                            employeeName: selectedEmpName
                          })}
                          style={{
                            width: '120px',
                            height: '120px',
                            borderRadius: '4px',
                            overflow: 'hidden',
                            border: '2px solid rgba(168, 85, 247, 0.4)',
                            cursor: 'pointer',
                            position: 'relative'
                          }}
                        >
                          <img
                            src={getSelfieUrl(dayDetails.ot_check_in_selfie)}
                            alt="OT Check-in selfie"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextSibling) {
                                e.currentTarget.parentElement.style.display = 'flex';
                                e.currentTarget.parentElement.style.alignItems = 'center';
                                e.currentTarget.parentElement.style.justifyContent = 'center';
                                e.currentTarget.parentElement.style.background = '#f1f5f9';
                              }
                            }}
                          />
                          <div style={{
                            position: 'absolute',
                            inset: 0,
                            background: '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                            opacity: 0,
                            transition: 'opacity 0.2s ease'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                          onMouseLeave={(e) => e.currentTarget.style.opacity = '0'}
                          >
                            <Eye size={20} />
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No OT check-in selfie recorded.</span>
                      )}
                    </div>
                  </div>

                  {/* Overtime Check-Out */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '0.82rem', color: '#4a5568', fontWeight: 600 }}>
                        OT Check-Out ({dayDetails.ot_check_out_exact || dayDetails.ot_check_out_time})
                      </div>
                      {dayDetails.ot_check_out_latitude ? (
                        <>
                          <div style={{ fontSize: '0.85rem', color: '#0b1526', fontFamily: 'var(--font-mono)' }}>
                            Latitude: {Number(dayDetails.ot_check_out_latitude).toFixed(6)}<br />
                            Longitude: {Number(dayDetails.ot_check_out_longitude).toFixed(6)}<br />
                            Accuracy: {Number(dayDetails.ot_check_out_accuracy).toFixed(0)} meters
                          </div>
                          <button
                            onClick={() => setMapModal({
                              open: true,
                              lat: dayDetails.ot_check_out_latitude,
                              lng: dayDetails.ot_check_out_longitude,
                              acc: dayDetails.ot_check_out_accuracy,
                              title: `${selectedEmpName} — OT Check-Out (${dayDetails.date_short})`,
                              time: dayDetails.ot_check_out_time
                            })}
                            style={{
                              alignSelf: 'flex-start',
                              background: '#7c3aed',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '3px',
                              padding: '8px 14px',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: 'pointer',
                              marginTop: '6px'
                            }}
                          >
                            <MapPin size={14} /> VIEW OT OUT LOCATION
                          </button>
                        </>
                      ) : (
                        <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No OT check-out location recorded.</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '0.82rem', color: '#4a5568', fontWeight: 600 }}>OT Check-Out Selfie</div>
                      {dayDetails.ot_check_out_selfie ? (
                        <div
                          onClick={() => setSelfieModal({
                            open: true,
                            filename: dayDetails.ot_check_out_selfie,
                            title: `OT Check-Out Selfie (${dayDetails.date_short})`,
                            time: dayDetails.ot_check_out_time,
                            employeeName: selectedEmpName
                          })}
                          style={{
                            width: '120px',
                            height: '120px',
                            borderRadius: '4px',
                            overflow: 'hidden',
                            border: '2px solid rgba(168, 85, 247, 0.4)',
                            cursor: 'pointer',
                            position: 'relative'
                          }}
                        >
                          <img
                            src={getSelfieUrl(dayDetails.ot_check_out_selfie)}
                            alt="OT Check-out selfie"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextSibling) {
                                e.currentTarget.parentElement.style.display = 'flex';
                                e.currentTarget.parentElement.style.alignItems = 'center';
                                e.currentTarget.parentElement.style.justifyContent = 'center';
                                e.currentTarget.parentElement.style.background = '#f1f5f9';
                              }
                            }}
                          />
                          <div style={{
                            position: 'absolute',
                            inset: 0,
                            background: '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                            opacity: 0,
                            transition: 'opacity 0.2s ease'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                          onMouseLeave={(e) => e.currentTarget.style.opacity = '0'}
                          >
                            <Eye size={20} />
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: '#64748b', fontSize: '0.85rem' }}>No OT check-out selfie recorded.</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Map Modal */}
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
