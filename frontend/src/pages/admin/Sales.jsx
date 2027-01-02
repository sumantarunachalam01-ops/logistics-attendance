import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiRequest, getSalesPhotoUrl } from '../../services/api';
import LocationModal from '../../components/common/LocationModal';
import SelfieModal from '../../components/common/SelfieModal';
import {
  Briefcase,
  Users,
  MapPin,
  Camera,
  Calendar,
  Clock,
  RefreshCw,
  Eye,
  X,
  ExternalLink,
  Trash2,
  AlertTriangle
} from 'lucide-react';

function MiniVisitMap({ latitude, longitude, accuracy, outLatitude, outLongitude, outAccuracy }) {
  const ref = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(ref.current, { center: [lat, lng], zoom: 16, zoomControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);

    const bounds = [[lat, lng]];

    const inIcon = L.divIcon({
      className: 'mini-sales-pin-in',
      html: `<div style="width:28px;height:28px;border-radius:50%;background:#0056b3;border:3px solid #fff;color:#fff;font-size:9px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);">IN</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    L.marker([lat, lng], { icon: inIcon }).bindPopup('<strong>Check-In Location</strong>').addTo(map);
    if (accuracy && Number(accuracy) > 0) {
      L.circle([lat, lng], {
        radius: Number(accuracy),
        color: '#0056b3',
        fillColor: '#0056b3',
        fillOpacity: 0.12,
        weight: 1.5
      }).addTo(map);
    }

    const oLat = Number(outLatitude);
    const oLng = Number(outLongitude);
    if (outLatitude !== null && outLatitude !== undefined && !Number.isNaN(oLat) && !Number.isNaN(oLng)) {
      bounds.push([oLat, oLng]);
      const outIcon = L.divIcon({
        className: 'mini-sales-pin-out',
        html: `<div style="width:28px;height:28px;border-radius:50%;background:#059669;border:3px solid #fff;color:#fff;font-size:8px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);">OUT</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      L.marker([oLat, oLng], { icon: outIcon }).bindPopup('<strong>Check-Out Location</strong>').addTo(map);
      if (outAccuracy && Number(outAccuracy) > 0) {
        L.circle([oLat, oLng], {
          radius: Number(outAccuracy),
          color: '#059669',
          fillColor: '#059669',
          fillOpacity: 0.12,
          weight: 1.5
        }).addTo(map);
      }
      if (bounds.length > 1) {
        L.polyline(bounds, { color: '#0056b3', weight: 2, dashArray: '6, 6' }).addTo(map);
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
      }
    }

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 180);
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [latitude, longitude, accuracy, outLatitude, outLongitude, outAccuracy]);

  return <div ref={ref} style={{ width: '100%', height: '240px', borderRadius: '4px', overflow: 'hidden', background: '#f8fafc', border: '1px solid #cbd5e1' }} />;
}

export default function AdminSales() {
  const [salesEmployees, setSalesEmployees] = useState([]);
  const [pastSalesEmployees, setPastSalesEmployees] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [summary, setSummary] = useState({
    sales_employees_count: 0,
    total_checkins: 0,
    today_checkins: 0,
    photos_count: 0
  });

  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingCheckins, setLoadingCheckins] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedVisit, setSelectedVisit] = useState(null);
  const [visitToDelete, setVisitToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [mapModal, setMapModal] = useState({ open: false, lat: null, lng: null, acc: null, title: '', time: '' });
  const [photoModal, setPhotoModal] = useState({ open: false, filename: null, title: '', time: '', employeeName: '' });

  const handleConfirmDelete = async () => {
    if (!visitToDelete || deleting) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      const res = await apiRequest(`/sales/checkins/${visitToDelete.id}`, { method: 'DELETE' });
      if (res.success) {
        if (selectedVisit?.id === visitToDelete.id) {
          setSelectedVisit(null);
        }
        setVisitToDelete(null);
        await Promise.all([fetchSalesEmployees(), fetchCheckins()]);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete sales visit.');
    } finally {
      setDeleting(false);
    }
  };

  const fetchSalesEmployees = async () => {
    try {
      setLoadingEmployees(true);
      const res = await apiRequest('/sales/employees');
      if (res.success && res.data) {
        setSalesEmployees(res.data.employees || []);
        setPastSalesEmployees(res.data.past_employees || []);
      }
    } catch (err) {
      console.error('Failed to load sales employees:', err);
      setErrorMsg(err.message || 'Failed to load sales employees.');
    } finally {
      setLoadingEmployees(false);
    }
  };

  const fetchCheckins = async (empIdOverride) => {
    try {
      setLoadingCheckins(true);
      setErrorMsg('');
      const empId = empIdOverride !== undefined ? empIdOverride : selectedEmployeeId;
      const qs = empId ? `?employee_id=${encodeURIComponent(empId)}` : '';
      const res = await apiRequest(`/sales/checkins${qs}`);
      if (res.success && res.data) {
        setCheckins(res.data.checkins || []);
        if (res.data.summary) setSummary(res.data.summary);
      }
    } catch (err) {
      console.error('Failed to load sales check-ins:', err);
      setErrorMsg(err.message || 'Failed to load sales check-in records.');
    } finally {
      setLoadingCheckins(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSalesEmployees();
  }, []);

  useEffect(() => {
    fetchCheckins();
  }, [selectedEmployeeId]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSalesEmployees();
    fetchCheckins();
  };

  const selectedActiveEmpObj = salesEmployees.find((e) => String(e.id) === String(selectedEmployeeId));
  const selectedPastEmpObj = pastSalesEmployees.find((e) => String(e.id) === String(selectedEmployeeId));
  const selectedEmployeeObj = selectedActiveEmpObj || selectedPastEmpObj;

  return (
    <div className="admin-page-container">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, color: '#00204a', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Briefcase size={24} style={{ color: '#0056b3' }} /> Sales Tracking
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.86rem', color: '#4a5568' }}>
            Monitor designated sales employees, field visits, GPS coordinates, and uploaded photographs
          </p>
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
            color: '#0b1526',
            padding: '9px 16px',
            borderRadius: '3px',
            fontSize: '0.88rem',
            fontWeight: 600,
            cursor: refreshing ? 'not-allowed' : 'pointer'
          }}
        >
          <RefreshCw size={16} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <div className="stat-card" style={{ flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '4px', background: 'rgba(15, 41, 77, 0.08)', color: '#0056b3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', fontWeight: 600, textTransform: 'uppercase' }}>Sales Team</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#00204a', lineHeight: 1.1 }}>{summary.sales_employees_count}</div>
          </div>
        </div>

        <div className="stat-card" style={{ flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '4px', background: '#ecfdf5', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Calendar size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', fontWeight: 600, textTransform: 'uppercase' }}>Today's Visits</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#047857', lineHeight: 1.1 }}>{summary.today_checkins}</div>
          </div>
        </div>

        <div className="stat-card" style={{ flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '4px', background: 'rgba(15, 41, 77, 0.08)', color: '#0066cc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MapPin size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', fontWeight: 600, textTransform: 'uppercase' }}>Total Visits</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#00204a', lineHeight: 1.1 }}>{summary.total_checkins}</div>
          </div>
        </div>

        <div className="stat-card" style={{ flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '4px', background: '#fffbeb', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Camera size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#4a5568', fontWeight: 600, textTransform: 'uppercase' }}>Photos Saved</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#b45309', lineHeight: 1.1 }}>{summary.photos_count}</div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div style={{
          background: '#fef2f2',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '4px',
          padding: '12px 16px',
          color: '#b91c1c',
          fontSize: '0.88rem'
        }}>
          {errorMsg}
        </div>
      )}

      {/* Sales Employees Quick Selector */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '4px',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#00204a' }}>
            Sales Employees
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Separate Past Employees Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <label style={{ fontSize: '0.8rem', color: '#92400e', fontWeight: 700 }}>Past Employees:</label>
              <select
                value={selectedPastEmpObj ? String(selectedPastEmpObj.id) : ''}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                style={{
                  background: selectedPastEmpObj ? '#fffbeb' : '#f8fafc',
                  border: `1px solid ${selectedPastEmpObj ? '#d97706' : '#fcd34d'}`,
                  color: selectedPastEmpObj ? '#92400e' : '#4a5568',
                  padding: '6px 10px',
                  borderRadius: '3px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <option value="">
                  {pastSalesEmployees.length > 0
                    ? `Select Past Employee (${pastSalesEmployees.length})`
                    : 'No Past Employees'}
                </option>
                {pastSalesEmployees.map((emp) => (
                  <option key={emp.id} value={String(emp.id)}>
                    {emp.full_name} ({emp.employee_code}) — {emp.total_checkins} visits{emp.resigned_date ? ` • Left ${emp.resigned_date}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {selectedEmployeeId && (
              <button
                type="button"
                onClick={() => setSelectedEmployeeId('')}
                style={{
                  background: 'rgba(15, 41, 77, 0.07)',
                  border: '1px solid rgba(15, 41, 77, 0.26)',
                  color: '#0056b3',
                  padding: '5px 10px',
                  borderRadius: '3px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Show All
              </button>
            )}
          </div>
        </div>

        {loadingEmployees ? (
          <div style={{ color: '#4a5568', fontSize: '0.86rem' }}>Loading sales employees...</div>
        ) : salesEmployees.length === 0 ? (
          <div style={{
            padding: '18px',
            borderRadius: '4px',
            background: '#f8fafc',
            border: '1px dashed #cbd5e1',
            color: '#4a5568',
            fontSize: '0.86rem'
          }}>
            No employees are currently assigned the Sales Person role. Go to <strong style={{ color: '#1e293b' }}>Employees</strong> and click the three-dot (⋮) menu next to an employee to select <strong style={{ color: '#0056b3' }}>"Mark as Sales Person"</strong>.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
            {salesEmployees.map((emp) => {
              const active = String(selectedEmployeeId) === String(emp.id);
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => setSelectedEmployeeId(active ? '' : String(emp.id))}
                  style={{
                    textAlign: 'left',
                    background: active ? '#e8f0fe' : '#f8fafc',
                    border: `1px solid ${active ? '#0056b3' : '#cbd5e1'}`,
                    borderRadius: '4px',
                    padding: '12px 14px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#00204a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {emp.full_name}
                    </span>
                    <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: '#0056b3', fontWeight: 700, flexShrink: 0 }}>
                      {emp.employee_code}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#4a5568' }}>
                    {emp.designation} • {emp.department}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.74rem', marginTop: '2px' }}>
                    <span style={{ color: '#047857', fontWeight: 600 }}>Today: {emp.today_checkins}</span>
                    <span style={{ color: '#2d3748' }}>Total: {emp.total_checkins}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Check-In History Table */}
      <div className="table-container">
        <div style={{
          padding: '14px 20px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#00204a', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span>Visit History {selectedEmployeeObj ? `— ${selectedEmployeeObj.full_name}` : ''}</span>
            {selectedPastEmpObj && (
              <span style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                padding: '2px 8px',
                borderRadius: '9999px',
                background: '#fef3c7',
                color: '#b45309',
                border: '1px solid #fde68a'
              }}>
                Past Employee{selectedPastEmpObj.resigned_date ? ` • Left ${selectedPastEmpObj.resigned_date}` : ''}
              </span>
            )}
          </h2>
          <span style={{ fontSize: '0.78rem', color: '#4a5568' }}>
            {checkins.length} {checkins.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Date &amp; Times (IST)</th>
              <th>Sales Employee</th>
              <th>Status</th>
              <th>Locations / GPS</th>
              <th>Photos</th>
              <th>Notes</th>
              <th style={{ textAlign: 'right' }}>Details</th>
            </tr>
          </thead>
          <tbody>
            {loadingCheckins ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: '#4a5568' }}>
                  Loading sales check-in records...
                </td>
              </tr>
            ) : checkins.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '36px', color: '#64748b' }}>
                  No sales check-in records match the selected filters.
                </td>
              </tr>
            ) : (
              checkins.map((item, idx) => {
                const isCompleted = item.status === 'COMPLETED' || Boolean(item.check_out_time);
                return (
                <tr key={item.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', color: '#64748b', fontWeight: 700 }}>{idx + 1}</td>
                  <td>
                    <div style={{ fontWeight: 700, color: '#00204a' }}>{item.date_formatted}</div>
                    <div style={{ fontSize: '0.76rem', color: '#0056b3', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                      <Clock size={11} /> In: {item.check_in_formatted}
                    </div>
                    {item.check_out_formatted ? (
                      <div style={{ fontSize: '0.76rem', color: '#047857', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <Clock size={11} /> Out: {item.check_out_formatted}
                        {item.duration_formatted && <strong style={{ color: '#00204a', marginLeft: '2px' }}>({item.duration_formatted})</strong>}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.72rem', color: '#718096', marginTop: '2px' }}>Not checked out yet</div>
                    )}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#00204a', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span>{item.full_name}</span>
                      {(item.is_resigned || item.employee_status === 'INACTIVE') && (
                        <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#b45309', background: '#fef3c7', border: '1px solid #fde68a', padding: '1px 6px', borderRadius: '9999px' }}>
                          Past Employee
                        </span>
                      )}
                      {!item.is_active_sales_person && !(item.is_resigned || item.employee_status === 'INACTIVE') && (
                        <span style={{ fontSize: '0.68rem', color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', padding: '1px 6px', borderRadius: '2px' }}>
                          Former Sales
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#4a5568', fontFamily: 'var(--font-mono)' }}>{item.employee_code}</div>
                  </td>
                  <td>
                    <span style={{
                      display: 'inline-block',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      padding: '3px 8px',
                      borderRadius: '2px',
                      background: isCompleted ? '#ecfdf5' : '#e8f0fe',
                      color: isCompleted ? '#047857' : '#0056b3',
                      border: `1px solid ${isCompleted ? '#a7f3d0' : '#bfdbfe'}`,
                      whiteSpace: 'nowrap'
                    }}>
                      {isCompleted ? 'Completed' : 'In Progress'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setMapModal({
                          open: true,
                          lat: item.latitude,
                          lng: item.longitude,
                          acc: item.accuracy,
                          title: `${item.full_name} — Check-In`,
                          time: `${item.date_formatted} • ${item.check_in_exact || item.check_in_formatted}`
                        })}
                        style={{
                          background: '#f4f8fe',
                          border: '1px solid #bfdbfe',
                          color: '#0056b3',
                          padding: '4px 8px',
                          borderRadius: '3px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <MapPin size={11} /> In Map
                      </button>
                      {item.check_out_latitude !== null && item.check_out_latitude !== undefined && (
                        <button
                          type="button"
                          onClick={() => setMapModal({
                            open: true,
                            lat: item.check_out_latitude,
                            lng: item.check_out_longitude,
                            acc: item.check_out_accuracy,
                            title: `${item.full_name} — Check-Out`,
                            time: `${item.check_out_date_formatted || item.date_formatted} • ${item.check_out_exact || item.check_out_formatted}`
                          })}
                          style={{
                            background: '#ecfdf5',
                            border: '1px solid #a7f3d0',
                            color: '#047857',
                            padding: '4px 8px',
                            borderRadius: '3px',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <MapPin size={11} /> Out Map
                        </button>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                      {item.photo_filename && (
                        <button
                          type="button"
                          onClick={() => setPhotoModal({
                            open: true,
                            filename: item.photo_filename,
                            title: `Check-In Photo — ${item.location_note || 'Sales Visit'}`,
                            time: `${item.date_formatted} • ${item.check_in_formatted}`,
                            employeeName: item.full_name
                          })}
                          style={{
                            background: '#f4f8fe',
                            border: '1px solid #bfdbfe',
                            color: '#0056b3',
                            padding: '4px 8px',
                            borderRadius: '3px',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Camera size={11} /> In
                        </button>
                      )}
                      {item.check_out_photo_filename && (
                        <button
                          type="button"
                          onClick={() => setPhotoModal({
                            open: true,
                            filename: item.check_out_photo_filename,
                            title: `Check-Out Photo — ${item.location_note || 'Sales Visit'}`,
                            time: `${item.check_out_date_formatted || item.date_formatted} • ${item.check_out_formatted}`,
                            employeeName: item.full_name
                          })}
                          style={{
                            background: '#ecfdf5',
                            border: '1px solid #a7f3d0',
                            color: '#047857',
                            padding: '4px 8px',
                            borderRadius: '3px',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Camera size={11} /> Out
                        </button>
                      )}
                      {!item.photo_filename && !item.check_out_photo_filename && (
                        <span style={{ fontSize: '0.76rem', color: '#718096' }}>—</span>
                      )}
                    </div>
                  </td>
                  <td style={{ maxWidth: '210px' }}>
                    {item.location_note && (
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#00204a' }}>{item.location_note}</div>
                    )}
                    {item.remarks && (
                      <div style={{ fontSize: '0.74rem', color: '#4a5568', marginTop: '2px' }}><strong>In:</strong> {item.remarks}</div>
                    )}
                    {item.check_out_remarks && (
                      <div style={{ fontSize: '0.74rem', color: '#047857', marginTop: '2px' }}><strong>Out:</strong> {item.check_out_remarks}</div>
                    )}
                    {!item.location_note && !item.remarks && !item.check_out_remarks && (
                      <span style={{ color: '#64748b' }}>—</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedVisit(item)}
                        style={{
                          background: '#f1f5f9',
                          border: '1px solid #cbd5e1',
                          color: '#1e293b',
                          padding: '6px 10px',
                          borderRadius: '3px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}
                      >
                        <Eye size={13} /> Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisitToDelete(item)}
                        title="Delete Visit"
                        aria-label={`Delete visit ${item.id}`}
                        style={{
                          background: '#fef2f2',
                          border: '1px solid #fecaca',
                          color: '#b91c1c',
                          padding: '6px 8px',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center'
                        }}
                      >
                        <Trash2 size={13} />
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

      {/* Individual Visit Detail Modal */}
      {selectedVisit && (
        <div
          onClick={() => setSelectedVisit(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(11, 31, 58, 0.55)',
            backdropFilter: 'blur(8px)',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '4px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.16), 0 4px 8px -2px rgba(0, 32, 74, 0.06)'
            }}
          >
            <div style={{
              padding: '16px 22px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              background: '#ffffff',
              zIndex: 1
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#00204a' }}>
                  Visit Details #{selectedVisit.id}
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#4a5568' }}>
                  {selectedVisit.full_name} ({selectedVisit.employee_code})
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setVisitToDelete(selectedVisit)}
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    padding: '6px 10px',
                    borderRadius: '3px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                >
                  <Trash2 size={13} /> Delete
                </button>
                <button
                  onClick={() => setSelectedVisit(null)}
                  style={{ background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer', padding: '6px' }}
                >
                <X size={20} />
              </button>
              </div>
            </div>

            <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Status & Duration Header Strip */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '12px 14px' }}>
                <span style={{
                  display: 'inline-block',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  padding: '3px 10px',
                  borderRadius: '2px',
                  background: (selectedVisit.status === 'COMPLETED' || selectedVisit.check_out_time) ? '#ecfdf5' : '#e8f0fe',
                  color: (selectedVisit.status === 'COMPLETED' || selectedVisit.check_out_time) ? '#047857' : '#0056b3',
                  border: `1px solid ${(selectedVisit.status === 'COMPLETED' || selectedVisit.check_out_time) ? '#a7f3d0' : '#bfdbfe'}`
                }}>
                  {(selectedVisit.status === 'COMPLETED' || selectedVisit.check_out_time) ? 'Completed Visit' : 'Visit In Progress'}
                </span>
                {selectedVisit.duration_formatted && (
                  <span style={{ fontSize: '0.84rem', color: '#00204a', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                    Duration: {selectedVisit.duration_formatted}
                  </span>
                )}
              </div>

              {selectedVisit.location_note && (
                <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#00204a' }}>
                  {selectedVisit.location_note}
                </div>
              )}

              {/* Check-In & Check-Out Side-by-Side */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                {/* Check-In Column */}
                <div style={{ background: '#f4f8fe', border: '1px solid #bfdbfe', borderTop: '3px solid #0056b3', borderRadius: '4px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0056b3' }}>Check-In</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#00204a' }}>
                    {selectedVisit.date_formatted} • {selectedVisit.check_in_exact || selectedVisit.check_in_formatted}
                  </div>
                  <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: '#2d3748' }}>
                    {Number(selectedVisit.latitude).toFixed(6)}, {Number(selectedVisit.longitude).toFixed(6)}
                    {selectedVisit.accuracy ? ` (±${Math.round(selectedVisit.accuracy)}m)` : ''}
                  </div>
                  {selectedVisit.remarks && (
                    <div style={{ fontSize: '0.8rem', color: '#2d3748' }}>{selectedVisit.remarks}</div>
                  )}
                  {selectedVisit.photo_filename && (
                    <img
                      src={getSalesPhotoUrl(selectedVisit.photo_filename)}
                      alt="Check-in visit photograph"
                      style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '3px', border: '1px solid #cbd5e1', background: '#030712' }}
                    />
                  )}
                  <a
                    href={`https://www.google.com/maps?q=${selectedVisit.latitude},${selectedVisit.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0056b3', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <ExternalLink size={13} /> Open Check-In in Maps
                  </a>
                </div>

                {/* Check-Out Column */}
                <div style={{ background: selectedVisit.check_out_time ? '#ecfdf5' : '#f8fafc', border: `1px solid ${selectedVisit.check_out_time ? '#a7f3d0' : '#e2e8f0'}`, borderTop: `3px solid ${selectedVisit.check_out_time ? '#059669' : '#94a3b8'}`, borderRadius: '4px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: selectedVisit.check_out_time ? '#047857' : '#64748b' }}>Check-Out</div>
                  {selectedVisit.check_out_time ? (
                    <>
                      <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#00204a' }}>
                        {selectedVisit.check_out_date_formatted || selectedVisit.date_formatted} • {selectedVisit.check_out_exact || selectedVisit.check_out_formatted}
                      </div>
                      <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: '#2d3748' }}>
                        {Number(selectedVisit.check_out_latitude).toFixed(6)}, {Number(selectedVisit.check_out_longitude).toFixed(6)}
                        {selectedVisit.check_out_accuracy ? ` (±${Math.round(selectedVisit.check_out_accuracy)}m)` : ''}
                      </div>
                      {selectedVisit.check_out_remarks && (
                        <div style={{ fontSize: '0.8rem', color: '#2d3748' }}>{selectedVisit.check_out_remarks}</div>
                      )}
                      {selectedVisit.check_out_photo_filename && (
                        <img
                          src={getSalesPhotoUrl(selectedVisit.check_out_photo_filename)}
                          alt="Check-out visit photograph"
                          style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '3px', border: '1px solid #a7f3d0', background: '#030712' }}
                        />
                      )}
                      <a
                        href={`https://www.google.com/maps?q=${selectedVisit.check_out_latitude},${selectedVisit.check_out_longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: '0.78rem', fontWeight: 600, color: '#047857', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <ExternalLink size={13} /> Open Check-Out in Maps
                      </a>
                    </>
                  ) : (
                    <div style={{ fontSize: '0.82rem', color: '#64748b', padding: '12px 0' }}>
                      {selectedVisit.status === 'COMPLETED'
                        ? 'Historical check-in recorded before check-out tracking was enabled.'
                        : 'Pending check-out. Employee has not completed this visit yet.'}
                    </div>
                  )}
                </div>
              </div>

              <MiniVisitMap
                latitude={selectedVisit.latitude}
                longitude={selectedVisit.longitude}
                accuracy={selectedVisit.accuracy}
                outLatitude={selectedVisit.check_out_latitude}
                outLongitude={selectedVisit.check_out_longitude}
                outAccuracy={selectedVisit.check_out_accuracy}
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Visit Confirmation Modal (Admin Only) */}
      {visitToDelete && (
        <div
          onClick={() => { if (!deleting) setVisitToDelete(null); }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 21, 46, 0.58)',
            backdropFilter: 'blur(6px)',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              border: '1px solid #fecaca',
              borderTop: '4px solid #dc2626',
              borderRadius: '4px',
              width: '100%',
              maxWidth: '420px',
              boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.2)',
              overflow: 'hidden'
            }}
          >
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '3px', background: '#fef2f2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={18} />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, color: '#00204a' }}>
                  Delete Visit #{visitToDelete.id}
                </h3>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setVisitToDelete(null)}
                style={{ background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#2d3748', lineHeight: 1.5 }}>
                Permanently delete this visit for <strong>{visitToDelete.full_name}</strong> ({visitToDelete.date_formatted} at {visitToDelete.check_in_formatted})
                {visitToDelete.location_note ? ` — ${visitToDelete.location_note}` : ''}? This removes the visit record and its photos and cannot be undone.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setVisitToDelete(null)}
                  className="btn btn-secondary"
                  style={{ padding: '8px 14px', fontSize: '0.84rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="btn btn-danger"
                  style={{ padding: '8px 16px', fontSize: '0.84rem', opacity: deleting ? 0.7 : 1 }}
                >
                  <Trash2 size={14} /> {deleting ? 'Deleting...' : 'Delete Visit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Map Modal */}
      <LocationModal
        isOpen={mapModal.open}
        onClose={() => setMapModal({ ...mapModal, open: false })}
        latitude={mapModal.lat}
        longitude={mapModal.lng}
        accuracy={mapModal.acc}
        title={mapModal.title}
        time={mapModal.time}
      />

      {/* Photo Modal */}
      <SelfieModal
        isOpen={photoModal.open}
        onClose={() => setPhotoModal({ ...photoModal, open: false })}
        filename={photoModal.filename}
        imageUrl={photoModal.filename ? getSalesPhotoUrl(photoModal.filename) : null}
        title={photoModal.title}
        time={photoModal.time}
        employeeName={photoModal.employeeName}
        badgeLabel="Sales Visit Photo"
        emptyNote="Sales visit photograph was recorded"
      />
    </div>
  );
}

