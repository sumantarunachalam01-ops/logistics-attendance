import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../services/api';
import LocationModal from '../../components/common/LocationModal';
import SelfieModal from '../../components/common/SelfieModal';
import {
  Calendar,
  Clock,
  MapPin,
  Camera,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  Moon
} from 'lucide-react';

export default function StaffAttendance() {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  // Modals
  const [mapModal, setMapModal] = useState({ open: false, lat: null, lng: null, acc: null, title: '', time: '' });
  const [selfieModal, setSelfieModal] = useState({ open: false, filename: null, title: '', time: '' });

  const fetchAttendance = async (month) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest(`/attendance/my?month=${month}`);
      if (res.success && res.data) {
        setSummary(res.data.summary);
        setRecords(res.data.records || []);
      }
    } catch (err) {
      console.error("Failed to fetch my attendance:", err);
      setErrorMsg(err.message || "Failed to load attendance records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance(currentMonth);
  }, [currentMonth]);

  const isEarliestMonth = currentMonth <= '2026-09';
  const now = new Date();
  const maxMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const isLatestMonth = currentMonth >= maxMonth;

  const handlePrevMonth = () => {
    if (isEarliestMonth) return;
    const [y, m] = currentMonth.split('-').map(Number);
    const prevDate = new Date(y, m - 2, 1);
    const newMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    if (newMonth < '2026-09') return;
    setCurrentMonth(newMonth);
  };

  const handleNextMonth = () => {
    if (isLatestMonth) return;
    const [y, m] = currentMonth.split('-').map(Number);
    const nextDate = new Date(y, m, 1);
    const newMonth = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
    if (newMonth > maxMonth) return;
    setCurrentMonth(newMonth);
  };

  const getMonthDisplayName = (monthStr) => {
    const [y, m] = monthStr.split('-').map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  return (
    <div style={{
      maxWidth: '560px',
      margin: '0 auto',
      padding: '24px 16px 80px 16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '20px'
    }}>
      {/* Page Title & Month Selector */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#f8fafc' }}>
            My Attendance
          </h1>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
            Personal monthly attendance & GPS logs
          </p>
        </div>

        {/* Month Navigation */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(20, 30, 52, 0.86)',
          border: '1px solid rgba(148, 163, 184, 0.12)',
          borderRadius: '12px',
          padding: '4px 8px'
        }}>
          <button
            onClick={handlePrevMonth}
            disabled={isEarliestMonth}
            style={{
              background: 'transparent',
              border: 'none',
              color: isEarliestMonth ? '#475569' : '#94a3b8',
              cursor: isEarliestMonth ? 'not-allowed' : 'pointer',
              opacity: isEarliestMonth ? 0.35 : 1,
              padding: '6px'
            }}
            title={isEarliestMonth ? "September 2026 is the earliest available month" : "Previous Month"}
          >
            <ChevronLeft size={18} />
          </button>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f1f5f9', minWidth: '130px', textAlign: 'center' }}>
            {getMonthDisplayName(currentMonth)}
          </span>
          <button
            onClick={handleNextMonth}
            disabled={isLatestMonth}
            style={{
              background: 'transparent',
              border: 'none',
              color: isLatestMonth ? '#475569' : '#94a3b8',
              cursor: isLatestMonth ? 'not-allowed' : 'pointer',
              opacity: isLatestMonth ? 0.35 : 1,
              padding: '6px'
            }}
            title={isLatestMonth ? "You are on the current month" : "Next Month"}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Summary Card */}
      {summary && (
        <div style={{
          background: 'linear-gradient(145deg, rgba(22, 34, 62, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
          border: '1px solid rgba(148, 163, 184, 0.16)',
          borderRadius: '18px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          boxShadow: '0 14px 36px -14px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.05)'
        }}>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
              Total Worked ({getMonthDisplayName(currentMonth)})
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              {summary.total_work_formatted}
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            paddingTop: '12px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <div style={{
              background: 'rgba(16, 185, 129, 0.1)',
              borderRadius: '10px',
              padding: '8px 10px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Present</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#34d399' }}>{summary.present_days}</div>
            </div>
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              borderRadius: '10px',
              padding: '8px 10px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Absent</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f87171' }}>{summary.absent_days}</div>
            </div>
            <div style={{
              background: 'rgba(245, 158, 11, 0.1)',
              borderRadius: '10px',
              padding: '8px 10px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Overtime</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#fbbf24' }}>{summary.total_overtime_formatted}</div>
            </div>
          </div>
        </div>
      )}

      {/* Daily Records List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>
          Daily Records
        </h2>

        {loading ? (
          <div style={{ padding: '30px', textAlign: 'center', color: '#94a3b8' }}>
            Loading attendance records...
          </div>
        ) : errorMsg ? (
          <div style={{ padding: '20px', color: '#fca5a5', background: 'rgba(239, 68, 68, 0.15)', borderRadius: '12px' }}>
            {errorMsg}
          </div>
        ) : records.length === 0 ? (
          <div style={{
            padding: '36px 20px',
            textAlign: 'center',
            color: '#94a3b8',
            background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.06)'
          }}>
            No attendance records found for {getMonthDisplayName(currentMonth)}.
          </div>
        ) : (
          records.map((rec) => {
            const isPresent = rec.status === 'PRESENT';
            const isAbsent = rec.status === 'ABSENT';
            const isLeave = rec.status === 'LEAVE';

            return (
              <div
                key={rec.id}
                style={{
                  background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
                  border: '1px solid rgba(148, 163, 184, 0.12)',
                  borderRadius: '16px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)'
                }}
              >
                {/* Card Top: Date & Status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <span style={{ fontSize: '0.98rem', fontWeight: 700, color: '#f8fafc' }}>
                      {rec.date_short}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8', marginLeft: '6px' }}>
                      ({rec.day_name})
                    </span>
                  </div>

                  <span style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    background: isPresent ? 'rgba(16, 185, 129, 0.15)' : isLeave ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    color: isPresent ? '#34d399' : isLeave ? '#fbbf24' : '#f87171',
                    border: `1px solid ${isPresent ? 'rgba(16, 185, 129, 0.3)' : isLeave ? 'rgba(245, 158, 11, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                  }}>
                    {rec.status}
                  </span>
                </div>

                {/* Card Body: Time Range & Duration */}
                {isPresent && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    fontSize: '0.88rem'
                  }}>
                    <div style={{ color: '#cbd5e1' }}>
                      <span>{rec.check_in_formatted}</span>
                      <span style={{ margin: '0 6px', color: '#64748b' }}>→</span>
                      <span>{rec.check_out_formatted || 'Working'}</span>
                    </div>
                    <div style={{ fontWeight: 700, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                      {rec.duration_formatted}
                    </div>
                  </div>
                )}

                {/* Card Actions: Location & Selfie Buttons */}
                {isPresent && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
                    {rec.check_in_latitude && (
                      <button
                        onClick={() => setMapModal({
                          open: true,
                          lat: rec.check_in_latitude,
                          lng: rec.check_in_longitude,
                          acc: rec.check_in_accuracy,
                          title: `Check-In Location - ${rec.date_short}`,
                          time: rec.check_in_formatted
                        })}
                        style={{
                          background: 'rgba(56, 189, 248, 0.1)',
                          border: '1px solid rgba(56, 189, 248, 0.25)',
                          color: '#38bdf8',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          cursor: 'pointer'
                        }}
                      >
                        <MapPin size={13} /> In Map
                      </button>
                    )}

                    {rec.check_out_latitude && (
                      <button
                        onClick={() => setMapModal({
                          open: true,
                          lat: rec.check_out_latitude,
                          lng: rec.check_out_longitude,
                          acc: rec.check_out_accuracy,
                          title: `Check-Out Location - ${rec.date_short}`,
                          time: rec.check_out_formatted
                        })}
                        style={{
                          background: 'rgba(168, 85, 247, 0.1)',
                          border: '1px solid rgba(168, 85, 247, 0.25)',
                          color: '#c084fc',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          cursor: 'pointer'
                        }}
                      >
                        <MapPin size={13} /> Out Map
                      </button>
                    )}

                    {rec.check_in_selfie && (
                      <button
                        onClick={() => setSelfieModal({
                          open: true,
                          filename: rec.check_in_selfie,
                          title: `Check-In Selfie - ${rec.date_short}`,
                          time: rec.check_in_formatted
                        })}
                        style={{
                          background: 'rgba(16, 185, 129, 0.1)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          color: '#34d399',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          cursor: 'pointer'
                        }}
                      >
                        <Camera size={13} /> In Selfie
                      </button>
                    )}

                    {rec.check_out_selfie && (
                      <button
                        onClick={() => setSelfieModal({
                          open: true,
                          filename: rec.check_out_selfie,
                          title: `Check-Out Selfie - ${rec.date_short}`,
                          time: rec.check_out_formatted
                        })}
                        style={{
                          background: 'rgba(168, 85, 247, 0.1)',
                          border: '1px solid rgba(168, 85, 247, 0.25)',
                          color: '#c084fc',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          cursor: 'pointer'
                        }}
                      >
                        <Camera size={13} /> Out Selfie
                      </button>
                    )}
                  </div>
                )}

                {/* Overtime / Night Shift Session */}
                {(rec.ot_check_in_time || rec.ot_work_minutes > 0 || rec.ot_status === 'ACTIVE') && (
                  <div style={{
                    marginTop: '4px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'rgba(168, 85, 247, 0.08)',
                    border: '1px solid rgba(168, 85, 247, 0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#c084fc', fontSize: '0.85rem', fontWeight: 600 }}>
                        <Moon size={14} />
                        <span>OT: {rec.ot_check_in_formatted} → {rec.ot_check_out_formatted || (rec.ot_status === 'ACTIVE' ? 'Working OT' : '—')}</span>
                      </div>
                      <div style={{ fontWeight: 700, color: '#e879f9', fontFamily: 'var(--font-mono)', fontSize: '0.88rem' }}>
                        {rec.ot_duration_formatted || (rec.ot_work_minutes ? `${rec.ot_work_minutes}m` : 'Active')}
                      </div>
                    </div>

                    {/* OT Location & Selfie Verification Buttons */}
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {rec.ot_check_in_latitude && (
                        <button
                          onClick={() => setMapModal({
                            open: true,
                            lat: rec.ot_check_in_latitude,
                            lng: rec.ot_check_in_longitude,
                            acc: rec.ot_check_in_accuracy,
                            title: `OT Check-In Location - ${rec.date_short}`,
                            time: rec.ot_check_in_formatted
                          })}
                          style={{
                            background: 'rgba(56, 189, 248, 0.1)',
                            border: '1px solid rgba(56, 189, 248, 0.25)',
                            color: '#38bdf8',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          <MapPin size={11} /> OT In Map
                        </button>
                      )}
                      {rec.ot_check_out_latitude && (
                        <button
                          onClick={() => setMapModal({
                            open: true,
                            lat: rec.ot_check_out_latitude,
                            lng: rec.ot_check_out_longitude,
                            acc: rec.ot_check_out_accuracy,
                            title: `OT Check-Out Location - ${rec.date_short}`,
                            time: rec.ot_check_out_formatted
                          })}
                          style={{
                            background: 'rgba(168, 85, 247, 0.1)',
                            border: '1px solid rgba(168, 85, 247, 0.25)',
                            color: '#c084fc',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          <MapPin size={11} /> OT Out Map
                        </button>
                      )}
                      {rec.ot_check_in_selfie && (
                        <button
                          onClick={() => setSelfieModal({
                            open: true,
                            filename: rec.ot_check_in_selfie,
                            title: `OT Check-In Selfie - ${rec.date_short}`,
                            time: rec.ot_check_in_formatted
                          })}
                          style={{
                            background: 'rgba(16, 185, 129, 0.1)',
                            border: '1px solid rgba(16, 185, 129, 0.25)',
                            color: '#34d399',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          <Camera size={11} /> OT In Selfie
                        </button>
                      )}
                      {rec.ot_check_out_selfie && (
                        <button
                          onClick={() => setSelfieModal({
                            open: true,
                            filename: rec.ot_check_out_selfie,
                            title: `OT Check-Out Selfie - ${rec.date_short}`,
                            time: rec.ot_check_out_formatted
                          })}
                          style={{
                            background: 'rgba(168, 85, 247, 0.1)',
                            border: '1px solid rgba(168, 85, 247, 0.25)',
                            color: '#c084fc',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          <Camera size={11} /> OT Out Selfie
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modals */}
      <LocationModal
        isOpen={mapModal.open}
        onClose={() => setMapModal(prev => ({ ...prev, open: false }))}
        latitude={mapModal.lat}
        longitude={mapModal.lng}
        accuracy={mapModal.acc}
        title={mapModal.title}
        time={mapModal.time}
      />

      <SelfieModal
        isOpen={selfieModal.open}
        onClose={() => setSelfieModal(prev => ({ ...prev, open: false }))}
        filename={selfieModal.filename}
        title={selfieModal.title}
        time={selfieModal.time}
      />
    </div>
  );
}
