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
  Search,
  RefreshCw,
  Eye,
  X,
  ExternalLink,
  RotateCcw,
  Map as MapIcon,
  ShieldCheck
} from 'lucide-react';

function SalesVisitsMap({ checkins, onSelectVisit }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const validVisits = (checkins || []).filter(
      (c) => c.latitude !== null && c.longitude !== null && !Number.isNaN(Number(c.latitude)) && !Number.isNaN(Number(c.longitude))
    );

    const defaultCenter = validVisits.length > 0
      ? [Number(validVisits[0].latitude), Number(validVisits[0].longitude)]
      : [20.5937, 78.9629];

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: validVisits.length === 1 ? 15 : 5,
      zoomControl: true
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(map);

    const bounds = [];
    validVisits.forEach((visit, idx) => {
      const lat = Number(visit.latitude);
      const lng = Number(visit.longitude);
      bounds.push([lat, lng]);

      const markerIcon = L.divIcon({
        className: 'sales-map-pin',
        html: `
          <div style="
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background: #2563eb;
            border: 3px solid #ffffff;
            color: #ffffff;
            font-size: 11px;
            font-weight: 800;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 10px rgba(0,0,0,0.45);
          ">${idx + 1}</div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      const safeName = String(visit.full_name || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const safeNote = String(visit.location_note || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      const marker = L.marker([lat, lng], { icon: markerIcon }).addTo(map);
      marker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12.5px; line-height: 1.45; min-width: 170px;">
          <strong style="color: #0b1526;">${safeName}</strong><br/>
          ${safeNote ? `<span style="color: #2d3748;">${safeNote}</span><br/>` : ''}
          <span style="color: #64748b;">${visit.date_formatted} • ${visit.check_in_formatted}</span><br/>
          <span style="font-family: monospace; font-size: 11px; color: #2563eb;">${lat.toFixed(5)}, ${lng.toFixed(5)}</span>
        </div>
      `);
      marker.on('click', () => {
        if (onSelectVisit) onSelectVisit(visit);
      });
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 15);
    }

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [checkins]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '360px',
        borderRadius: '4px',
        overflow: 'hidden',
        background: '#f8fafc',
        border: '1px solid #e2e8f0'
      }}
    />
  );
}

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
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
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
  const [checkins, setCheckins] = useState([]);
  const [summary, setSummary] = useState({
    sales_employees_count: 0,
    total_checkins: 0,
    today_checkins: 0,
    photos_count: 0
  });

  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');

  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingCheckins, setLoadingCheckins] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [showMap, setShowMap] = useState(true);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [mapModal, setMapModal] = useState({ open: false, lat: null, lng: null, acc: null, title: '', time: '' });
  const [photoModal, setPhotoModal] = useState({ open: false, filename: null, title: '', time: '', employeeName: '' });

  const fetchSalesEmployees = async () => {
    try {
      setLoadingEmployees(true);
      const res = await apiRequest('/sales/employees');
      if (res.success && res.data) {
        setSalesEmployees(res.data.employees || []);
      }
    } catch (err) {
      console.error('Failed to load sales employees:', err);
      setErrorMsg(err.message || 'Failed to load sales employees.');
    } finally {
      setLoadingEmployees(false);
    }
  };

  const fetchCheckins = async (overrides = {}) => {
    try {
      setLoadingCheckins(true);
      setErrorMsg('');
      const empId = overrides.employeeId !== undefined ? overrides.employeeId : selectedEmployeeId;
      const dateVal = overrides.date !== undefined ? overrides.date : filterDate;
      const sDate = overrides.startDate !== undefined ? overrides.startDate : startDate;
      const eDate = overrides.endDate !== undefined ? overrides.endDate : endDate;
      const qSearch = overrides.search !== undefined ? overrides.search : search;

      const params = new URLSearchParams();
      if (empId) params.set('employee_id', empId);
      if (dateVal) {
        params.set('date', dateVal);
      } else {
        if (sDate) params.set('start_date', sDate);
        if (eDate) params.set('end_date', eDate);
      }
      if (qSearch.trim()) params.set('search', qSearch.trim());

      const qs = params.toString();
      const res = await apiRequest(`/sales/checkins${qs ? `?${qs}` : ''}`);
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
  }, [selectedEmployeeId, filterDate, startDate, endDate]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSalesEmployees();
    fetchCheckins();
  };

  const handleClearFilters = () => {
    setSelectedEmployeeId('');
    setFilterDate('');
    setStartDate('');
    setEndDate('');
    setSearch('');
    fetchCheckins({ employeeId: '', date: '', startDate: '', endDate: '', search: '' });
  };

  const applyQuickPreset = (preset) => {
    const today = new Date();
    const fmt = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    if (preset === 'today') {
      const t = fmt(today);
      setFilterDate(t);
      setStartDate('');
      setEndDate('');
    } else if (preset === '7d') {
      const past = new Date(today.getTime() - 6 * 86400000);
      setFilterDate('');
      setStartDate(fmt(past));
      setEndDate(fmt(today));
    } else if (preset === '30d') {
      const past = new Date(today.getTime() - 29 * 86400000);
      setFilterDate('');
      setStartDate(fmt(past));
      setEndDate(fmt(today));
    } else {
      setFilterDate('');
      setStartDate('');
      setEndDate('');
    }
  };

  const selectedEmployeeObj = salesEmployees.find((e) => String(e.id) === String(selectedEmployeeId));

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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#00204a' }}>
            Sales Employees
          </h2>
          {selectedEmployeeId && (
            <button
              type="button"
              onClick={() => setSelectedEmployeeId('')}
              style={{
                background: 'rgba(15, 41, 77, 0.07)',
                border: '1px solid rgba(15, 41, 77, 0.26)',
                color: '#0056b3',
                padding: '4px 10px',
                borderRadius: '3px',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Show All Sales Employees
            </button>
          )}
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

      {/* Filters Bar */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '4px',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
          <div style={{ minWidth: '200px', flex: '1 1 200px' }}>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#4a5568', marginBottom: '5px', fontWeight: 600 }}>Sales Employee</label>
            <select
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="form-input"
              style={{ padding: '8px 10px', fontSize: '0.85rem' }}
            >
              <option value="">All Sales Employees</option>
              {salesEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.employee_code})
                </option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: '150px' }}>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#4a5568', marginBottom: '5px', fontWeight: 600 }}>Exact Date</label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => { setFilterDate(e.target.value); if (e.target.value) { setStartDate(''); setEndDate(''); } }}
              className="form-input"
              style={{ padding: '8px 10px', fontSize: '0.85rem' }}
            />
          </div>

          <div style={{ minWidth: '145px' }}>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#4a5568', marginBottom: '5px', fontWeight: 600 }}>From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setFilterDate(''); }}
              className="form-input"
              style={{ padding: '8px 10px', fontSize: '0.85rem' }}
            />
          </div>

          <div style={{ minWidth: '145px' }}>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#4a5568', marginBottom: '5px', fontWeight: 600 }}>To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setFilterDate(''); }}
              className="form-input"
              style={{ padding: '8px 10px', fontSize: '0.85rem' }}
            />
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); fetchCheckins(); }}
            style={{ display: 'flex', gap: '6px', flex: '1.2 1 220px' }}
          >
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search note, name, ID..."
                className="form-input"
                style={{ padding: '8px 10px 8px 32px', fontSize: '0.85rem' }}
              />
            </div>
            <button type="submit" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.83rem' }}>
              Filter
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyQuickPreset(p.id)}
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  color: '#2d3748',
                  padding: '5px 11px',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              style={{
                background: showMap ? 'rgba(56, 189, 248, 0.15)' : '#f1f5f9',
                border: `1px solid ${showMap ? 'rgba(11, 88, 168, 0.35)' : '#cbd5e1'}`,
                color: showMap ? '#38bdf8' : '#cbd5e1',
                padding: '5px 12px',
                borderRadius: '3px',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <MapIcon size={13} /> {showMap ? 'Hide Map' : 'Show Map'}
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              style={{
                background: 'transparent',
                border: '1px solid #cbd5e1',
                color: '#4a5568',
                padding: '5px 11px',
                borderRadius: '3px',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* Live Map Overview of Filtered Visits */}
      {showMap && (
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '4px',
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#00204a', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={17} style={{ color: '#0056b3' }} />
              {selectedEmployeeObj ? `${selectedEmployeeObj.full_name} — Visit Map` : 'All Sales Visit Locations'}
            </h2>
            <span style={{ fontSize: '0.78rem', color: '#4a5568' }}>
              Showing {checkins.length} {checkins.length === 1 ? 'pin' : 'pins'}
            </span>
          </div>
          <SalesVisitsMap checkins={checkins} onSelectVisit={(visit) => setSelectedVisit(visit)} />
        </div>
      )}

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
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#00204a' }}>
            Visit History {selectedEmployeeObj ? `— ${selectedEmployeeObj.full_name}` : ''}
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
                    <div style={{ fontWeight: 600, color: '#00204a' }}>
                      {item.full_name}
                      {!item.is_active_sales_person && (
                        <span style={{ marginLeft: '6px', fontSize: '0.68rem', color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', padding: '1px 6px', borderRadius: '2px' }}>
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
                  <td style={{ textAlign: 'right' }}>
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
              <button
                onClick={() => setSelectedVisit(null)}
                style={{ background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer', padding: '6px' }}
              >
                <X size={20} />
              </button>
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

