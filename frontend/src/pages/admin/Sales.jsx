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
          <strong style="color: #0f172a;">${safeName}</strong><br/>
          ${safeNote ? `<span style="color: #334155;">${safeNote}</span><br/>` : ''}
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
        borderRadius: '14px',
        overflow: 'hidden',
        background: 'rgba(8, 13, 25, 0.85)',
        border: '1px solid rgba(148, 163, 184, 0.12)'
      }}
    />
  );
}

function MiniVisitMap({ latitude, longitude, accuracy }) {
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

    const icon = L.divIcon({
      className: 'mini-sales-pin',
      html: `<div style="width:26px;height:26px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.45);"></div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });
    L.marker([lat, lng], { icon }).addTo(map);
    if (accuracy && Number(accuracy) > 0) {
      L.circle([lat, lng], {
        radius: Number(accuracy),
        color: '#3b82f6',
        fillColor: '#3b82f6',
        fillOpacity: 0.14,
        weight: 1.5
      }).addTo(map);
    }

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 180);
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [latitude, longitude, accuracy]);

  return <div ref={ref} style={{ width: '100%', height: '240px', borderRadius: '12px', overflow: 'hidden', background: 'rgba(8, 13, 25, 0.85)' }} />;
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
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Briefcase size={24} style={{ color: '#38bdf8' }} /> Sales Tracking
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.86rem', color: '#94a3b8' }}>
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
            background: 'rgba(20, 30, 52, 0.86)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            color: '#f1f5f9',
            padding: '9px 16px',
            borderRadius: '10px',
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
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase' }}>Sales Team</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.1 }}>{summary.sales_employees_count}</div>
          </div>
        </div>

        <div className="stat-card" style={{ flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Calendar size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase' }}>Today's Visits</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#34d399', lineHeight: 1.1 }}>{summary.today_checkins}</div>
          </div>
        </div>

        <div className="stat-card" style={{ flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MapPin size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase' }}>Total Visits</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.1 }}>{summary.total_checkins}</div>
          </div>
        </div>

        <div className="stat-card" style={{ flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Camera size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase' }}>Photos Saved</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#fbbf24', lineHeight: 1.1 }}>{summary.photos_count}</div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '12px',
          padding: '12px 16px',
          color: '#f87171',
          fontSize: '0.88rem'
        }}>
          {errorMsg}
        </div>
      )}

      {/* Sales Employees Quick Selector */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
        border: '1px solid rgba(148, 163, 184, 0.12)',
        borderRadius: '18px',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#f8fafc' }}>
            Sales Employees
          </h2>
          {selectedEmployeeId && (
            <button
              type="button"
              onClick={() => setSelectedEmployeeId('')}
              style={{
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                color: '#38bdf8',
                padding: '4px 10px',
                borderRadius: '8px',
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
          <div style={{ color: '#94a3b8', fontSize: '0.86rem' }}>Loading sales employees...</div>
        ) : salesEmployees.length === 0 ? (
          <div style={{
            padding: '18px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px dashed rgba(255, 255, 255, 0.1)',
            color: '#94a3b8',
            fontSize: '0.86rem'
          }}>
            No employees are currently assigned the Sales Person role. Go to <strong style={{ color: '#e2e8f0' }}>Employees</strong> and click the three-dot (⋮) menu next to an employee to select <strong style={{ color: '#38bdf8' }}>"Mark as Sales Person"</strong>.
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
                    background: active ? 'rgba(37, 99, 235, 0.18)' : 'rgba(15, 23, 42, 0.7)',
                    border: `1px solid ${active ? 'rgba(56, 189, 248, 0.55)' : 'rgba(255, 255, 255, 0.08)'}`,
                    borderRadius: '12px',
                    padding: '12px 14px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {emp.full_name}
                    </span>
                    <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: '#38bdf8', fontWeight: 700, flexShrink: 0 }}>
                      {emp.employee_code}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {emp.designation} • {emp.department}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.74rem', marginTop: '2px' }}>
                    <span style={{ color: '#34d399', fontWeight: 600 }}>Today: {emp.today_checkins}</span>
                    <span style={{ color: '#cbd5e1' }}>Total: {emp.total_checkins}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
        border: '1px solid rgba(148, 163, 184, 0.12)',
        borderRadius: '16px',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
          <div style={{ minWidth: '200px', flex: '1 1 200px' }}>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '5px', fontWeight: 600 }}>Sales Employee</label>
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
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '5px', fontWeight: 600 }}>Exact Date</label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => { setFilterDate(e.target.value); if (e.target.value) { setStartDate(''); setEndDate(''); } }}
              className="form-input"
              style={{ padding: '8px 10px', fontSize: '0.85rem' }}
            />
          </div>

          <div style={{ minWidth: '145px' }}>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '5px', fontWeight: 600 }}>From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setFilterDate(''); }}
              className="form-input"
              style={{ padding: '8px 10px', fontSize: '0.85rem' }}
            />
          </div>

          <div style={{ minWidth: '145px' }}>
            <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '5px', fontWeight: 600 }}>To Date</label>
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
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(148, 163, 184, 0.16)',
                  color: '#cbd5e1',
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
                background: showMap ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                border: `1px solid ${showMap ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 255, 255, 0.1)'}`,
                color: showMap ? '#38bdf8' : '#cbd5e1',
                padding: '5px 12px',
                borderRadius: '8px',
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
                border: '1px solid rgba(148, 163, 184, 0.16)',
                color: '#94a3b8',
                padding: '5px 11px',
                borderRadius: '8px',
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
          background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
          border: '1px solid rgba(148, 163, 184, 0.12)',
          borderRadius: '18px',
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={17} style={{ color: '#38bdf8' }} />
              {selectedEmployeeObj ? `${selectedEmployeeObj.full_name} — Visit Map` : 'All Sales Visit Locations'}
            </h2>
            <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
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
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#f8fafc' }}>
            Visit History {selectedEmployeeObj ? `— ${selectedEmployeeObj.full_name}` : ''}
          </h2>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            {checkins.length} {checkins.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Date & Time (IST)</th>
              <th>Sales Employee</th>
              <th>Location / GPS</th>
              <th>Photo</th>
              <th>Notes</th>
              <th style={{ textAlign: 'right' }}>Details</th>
            </tr>
          </thead>
          <tbody>
            {loadingCheckins ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                  Loading sales check-in records...
                </td>
              </tr>
            ) : checkins.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '36px', color: '#64748b' }}>
                  No sales check-in records match the selected filters.
                </td>
              </tr>
            ) : (
              checkins.map((item, idx) => (
                <tr key={item.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', color: '#64748b', fontWeight: 700 }}>{idx + 1}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#f8fafc' }}>{item.date_formatted}</div>
                    <div style={{ fontSize: '0.78rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                      <Clock size={12} /> {item.check_in_exact || item.check_in_formatted}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#f8fafc' }}>
                      {item.full_name}
                      {!item.is_active_sales_person && (
                        <span style={{ marginLeft: '6px', fontSize: '0.68rem', color: '#f59e0b', background: 'rgba(245, 158, 11, 0.14)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '1px 6px', borderRadius: '9999px' }}>
                          Former Sales
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>{item.employee_code}</div>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => setMapModal({
                        open: true,
                        lat: item.latitude,
                        lng: item.longitude,
                        acc: item.accuracy,
                        title: `${item.full_name} — ${item.location_note || 'Sales Visit'}`,
                        time: `${item.date_formatted} • ${item.check_in_exact || item.check_in_formatted}`
                      })}
                      style={{
                        background: 'rgba(56, 189, 248, 0.12)',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        color: '#38bdf8',
                        padding: '5px 9px',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <MapPin size={12} /> View Map
                    </button>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
                      {Number(item.latitude).toFixed(5)}, {Number(item.longitude).toFixed(5)}
                    </div>
                  </td>
                  <td>
                    {item.photo_filename ? (
                      <button
                        type="button"
                        onClick={() => setPhotoModal({
                          open: true,
                          filename: item.photo_filename,
                          title: item.location_note || 'Sales Visit Photo',
                          time: `${item.date_formatted} • ${item.check_in_formatted}`,
                          employeeName: item.full_name
                        })}
                        style={{
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          color: '#34d399',
                          padding: '5px 9px',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}
                      >
                        <Camera size={12} /> View Photo
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>No photo</span>
                    )}
                  </td>
                  <td style={{ maxWidth: '220px' }}>
                    {item.location_note && (
                      <div style={{ fontSize: '0.83rem', fontWeight: 600, color: '#e2e8f0' }}>{item.location_note}</div>
                    )}
                    {item.remarks && (
                      <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '2px' }}>{item.remarks}</div>
                    )}
                    {!item.location_note && !item.remarks && (
                      <span style={{ color: '#64748b' }}>—</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedVisit(item)}
                      style={{
                        background: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        color: '#e2e8f0',
                        padding: '6px 10px',
                        borderRadius: '8px',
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
              ))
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
            backgroundColor: 'rgba(0, 0, 0, 0.82)',
            backdropFilter: 'blur(8px)',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75)'
            }}
          >
            <div style={{
              padding: '16px 22px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
              zIndex: 1
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc' }}>
                  Visit Details #{selectedVisit.id}
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>
                  {selectedVisit.full_name} ({selectedVisit.employee_code})
                </p>
              </div>
              <button
                onClick={() => setSelectedVisit(null)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '6px' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
                <div style={{ background: 'rgba(15, 23, 42, 0.7)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Date</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc', marginTop: '2px' }}>{selectedVisit.date_formatted}</div>
                </div>
                <div style={{ background: 'rgba(15, 23, 42, 0.7)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Exact Time (IST)</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#38bdf8', marginTop: '2px' }}>{selectedVisit.check_in_exact || selectedVisit.check_in_formatted}</div>
                </div>
                <div style={{ background: 'rgba(15, 23, 42, 0.7)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>GPS Accuracy</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#34d399', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <ShieldCheck size={14} />
                    {selectedVisit.accuracy ? `±${Math.round(selectedVisit.accuracy)}m` : 'Recorded'}
                  </div>
                </div>
              </div>

              {(selectedVisit.location_note || selectedVisit.remarks) && (
                <div style={{ background: 'rgba(15, 23, 42, 0.7)', borderRadius: '12px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {selectedVisit.location_note && (
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc' }}>{selectedVisit.location_note}</div>
                  )}
                  {selectedVisit.remarks && (
                    <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>{selectedVisit.remarks}</div>
                  )}
                </div>
              )}

              {selectedVisit.photo_filename && (
                <div style={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(148, 163, 184, 0.16)', background: '#030712' }}>
                  <img
                    src={getSalesPhotoUrl(selectedVisit.photo_filename)}
                    alt="Sales visit photograph"
                    style={{ width: '100%', maxHeight: '320px', objectFit: 'contain', display: 'block' }}
                  />
                </div>
              )}

              <MiniVisitMap
                latitude={selectedVisit.latitude}
                longitude={selectedVisit.longitude}
                accuracy={selectedVisit.accuracy}
              />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: '#cbd5e1' }}>
                  Lat: {Number(selectedVisit.latitude).toFixed(6)} | Lng: {Number(selectedVisit.longitude).toFixed(6)}
                </span>
                <a
                  href={`https://www.google.com/maps?q=${selectedVisit.latitude},${selectedVisit.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                >
                  <ExternalLink size={14} /> Open in Google Maps
                </a>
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

