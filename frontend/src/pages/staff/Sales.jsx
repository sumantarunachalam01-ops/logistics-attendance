import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, getSalesPhotoUrl } from '../../services/api';
import LocationModal from '../../components/common/LocationModal';
import SelfieModal from '../../components/common/SelfieModal';
import {
  Briefcase,
  MapPin,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Calendar,
  Eye,
  X,
  RefreshCw,
  Navigation,
  SwitchCamera,
  Trash2,
  Map as MapIcon
} from 'lucide-react';

const MAX_DIMENSION = 1280;

function compressImageToDataUrl(fileOrCanvas) {
  return new Promise((resolve, reject) => {
    const processImage = (source, srcWidth, srcHeight) => {
      try {
        let width = srcWidth;
        let height = srcHeight;
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width >= height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
          } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(source, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch (err) {
        reject(err);
      }
    };

    if (fileOrCanvas instanceof HTMLCanvasElement) {
      processImage(fileOrCanvas, fileOrCanvas.width, fileOrCanvas.height);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => processImage(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      img.onerror = () => reject(new Error('Could not read the selected image. Please choose a valid photo.'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to load the selected file.'));
    reader.readAsDataURL(fileOrCanvas);
  });
}

function getStrictCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location services (GPS) are not supported on this device/browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
          reject(new Error('GPS returned invalid coordinates. Please try again in an open area.'));
          return;
        }
        resolve({
          latitude: lat,
          longitude: lng,
          accuracy: typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy * 10) / 10 : null,
          capturedAt: new Date()
        });
      },
      (err) => {
        let message = 'Unable to retrieve your current GPS location. Please try again.';
        if (err.code === err.PERMISSION_DENIED) {
          message = 'Location permission was denied. Please enable location access in your browser/device settings to check in.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          message = 'GPS location is currently unavailable. Please turn on device GPS/location services and try again.';
        } else if (err.code === err.TIMEOUT) {
          message = 'Location request timed out. Please ensure GPS is enabled and try again.';
        }
        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}

function SalesCameraModal({ isOpen, onClose, onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facingMode, setFacingMode] = useState('environment');
  const [captured, setCaptured] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startStream = async (mode = facingMode) => {
    stopStream();
    setError('');
    setCaptured(null);
    setLoading(true);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Live camera is not supported on this browser. Please use the Gallery/Upload button instead.');
      }
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Camera permission was denied. Please allow camera access or upload a photo from your gallery.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setError('No camera was detected on this device. You can upload a photo from your gallery instead.');
      } else {
        setError(err.message || 'Unable to access camera.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      startStream(facingMode);
    } else {
      stopStream();
      setCaptured(null);
      setError('');
    }
    return () => stopStream();
  }, [isOpen, facingMode]);

  const handleSnap = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = await compressImageToDataUrl(canvas);
    setCaptured(dataUrl);
    stopStream();
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.85)',
      backdropFilter: 'blur(8px)',
      padding: '16px'
    }}>
      <div style={{
        background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.15)',
        borderRadius: '20px',
        width: '100%',
        maxWidth: '460px',
        overflow: 'hidden',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
      }}>
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Camera size={20} style={{ color: '#38bdf8' }} />
            <div>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, color: '#f8fafc' }}>Take Visit Photo</h3>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8' }}>Capture location or meeting proof</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {!captured && (
              <button
                type="button"
                onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                title="Switch Camera"
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#cbd5e1',
                  padding: '6px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex'
                }}
              >
                <SwitchCamera size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={() => { stopStream(); onClose(); }}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: '6px'
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '4/3',
          background: '#030712',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}>
          {captured ? (
            <img src={captured} alt="Captured visit" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : error ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#cbd5e1' }}>
              <AlertCircle size={40} style={{ color: '#f87171', marginBottom: '10px' }} />
              <p style={{ margin: '0 0 14px 0', fontSize: '0.86rem', color: '#cbd5e1' }}>{error}</p>
              <button
                type="button"
                onClick={() => startStream(facingMode)}
                className="btn btn-primary"
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                <RefreshCw size={15} /> Retry Camera
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: facingMode === 'user' ? 'scaleX(-1)' : 'none'
              }}
            />
          )}
        </div>

        <div style={{
          padding: '16px 20px',
          background: 'rgba(8, 13, 25, 0.85)',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          gap: '10px'
        }}>
          {captured ? (
            <>
              <button
                type="button"
                onClick={() => startStream(facingMode)}
                className="btn btn-secondary"
                style={{ flex: 1 }}
              >
                <RefreshCw size={16} /> Retake
              </button>
              <button
                type="button"
                onClick={() => {
                  onCapture(captured);
                  stopStream();
                  onClose();
                }}
                className="btn btn-success"
                style={{ flex: 1.4 }}
              >
                <CheckCircle2 size={16} /> Use Photo
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleSnap}
              disabled={loading || !!error}
              className="btn btn-primary"
              style={{ width: '100%', padding: '13px', opacity: loading || error ? 0.6 : 1 }}
            >
              <Camera size={18} />
              <span>{loading ? 'Starting Camera...' : 'Capture Photo'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StaffSales() {
  const { user } = useAuth();
  const galleryInputRef = useRef(null);

  const [liveTime, setLiveTime] = useState('');
  const [liveDate, setLiveDate] = useState('');

  // Check-in form state
  const [locationNote, setLocationNote] = useState('');
  const [remarks, setRemarks] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState(null);
  const [photoName, setPhotoName] = useState('');
  const [locationState, setLocationState] = useState(null); // { latitude, longitude, accuracy, capturedAt }
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const [cameraOpen, setCameraOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  // History state
  const [history, setHistory] = useState([]);
  const [todayCount, setTodayCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [filterDate, setFilterDate] = useState('');
  const [historyLoading, setHistoryLoading] = useState(true);

  // View modals
  const [mapModal, setMapModal] = useState({ open: false, lat: null, lng: null, acc: null, title: '', time: '' });
  const [photoModal, setPhotoModal] = useState({ open: false, filename: null, title: '', time: '' });

  // Live IST clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setLiveTime(now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }));
      setLiveDate(now.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchMyCheckins = async (dateVal = filterDate) => {
    try {
      setHistoryLoading(true);
      const query = dateVal ? `?date=${encodeURIComponent(dateVal)}` : '';
      const res = await apiRequest(`/sales/my-checkins${query}`);
      if (res.success && res.data) {
        setHistory(res.data.checkins || []);
        setTodayCount(res.data.today_count || 0);
        setTotalCount(res.data.total_count || 0);
      }
    } catch (err) {
      console.error('Failed to fetch sales history:', err);
      setErrorMsg(err.message || 'Could not load your sales check-in history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchMyCheckins(filterDate);
  }, [filterDate]);

  const handleFetchGps = async () => {
    setGpsError('');
    setErrorMsg('');
    setGpsLoading(true);
    try {
      const coords = await getStrictCurrentLocation();
      setLocationState(coords);
      return coords;
    } catch (err) {
      setLocationState(null);
      setGpsError(err.message);
      return null;
    } finally {
      setGpsLoading(false);
    }
  };

  const handleGallerySelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, or WebP).');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
      setPhotoName(file.name);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load selected image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCheckIn = async () => {
    if (submitting) return;
    setErrorMsg('');
    setConfirmation(null);
    setSubmitting(true);

    try {
      // Always capture fresh real GPS coordinates on check-in (never fabricate location!)
      let coords = locationState;
      const isFresh = coords && (Date.now() - coords.capturedAt.getTime()) < 45000;
      if (!isFresh) {
        coords = await handleFetchGps();
      }
      if (!coords) {
        // gpsError is already set with a clear notification; abort without saving fabricated data
        setSubmitting(false);
        return;
      }

      const payload = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        location_note: locationNote.trim() || undefined,
        remarks: remarks.trim() || undefined,
        photo: photoDataUrl || undefined
      };

      const res = await apiRequest('/sales/check-in', {
        method: 'POST',
        body: JSON.stringify(payload)
      }, 0);

      if (res.success && res.data) {
        setConfirmation(res.data);
        setPhotoDataUrl(null);
        setPhotoName('');
        setLocationNote('');
        setRemarks('');
        setLocationState(null);
        await fetchMyCheckins(filterDate);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Sales check-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      maxWidth: '580px',
      margin: '0 auto',
      padding: '22px 16px 90px 16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '18px'
    }}>
      {/* Header Card */}
      <div style={{
        background: 'linear-gradient(145deg, rgba(22, 34, 62, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
        border: '1px solid rgba(56, 189, 248, 0.2)',
        borderRadius: '20px',
        padding: '22px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '12px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#38bdf8', fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
              <Briefcase size={13} /> Sales Field Tracking
            </div>
            <h1 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#f8fafc' }}>
              {user?.full_name || 'Sales Executive'}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', fontSize: '0.84rem', marginTop: '4px' }}>
              <Calendar size={14} style={{ color: '#38bdf8' }} />
              <span>{liveDate || 'Loading date...'}</span>
            </div>
          </div>

          <div style={{
            background: 'rgba(14, 165, 233, 0.12)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '14px',
            padding: '10px 14px',
            textAlign: 'center',
            flexShrink: 0
          }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#38bdf8', lineHeight: 1 }}>{todayCount}</div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 600, marginTop: '3px' }}>Today</div>
          </div>
        </div>

        <div style={{
          background: 'rgba(0, 0, 0, 0.3)',
          border: '1px solid rgba(255, 255, 255, 0.06)',
          borderRadius: '12px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Current IST Time</span>
          <span style={{ fontSize: '1.08rem', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
            {liveTime || '—'}
          </span>
        </div>
      </div>

      {/* Confirmation Banner */}
      {confirmation && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.16) 0%, rgba(5, 150, 105, 0.1) 100%)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          borderRadius: '16px',
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#34d399', fontWeight: 700, fontSize: '0.98rem' }}>
            <CheckCircle2 size={20} /> Sales Check-In Recorded!
          </div>
          <div style={{ fontSize: '0.84rem', color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span>
              <strong>Date & Time:</strong> {confirmation.date_formatted} at {confirmation.check_in_exact || confirmation.check_in_formatted} IST
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#7dd3fc' }}>
              GPS: {Number(confirmation.latitude).toFixed(6)}, {Number(confirmation.longitude).toFixed(6)}
              {confirmation.accuracy ? ` (±${Math.round(confirmation.accuracy)}m)` : ''}
            </span>
            {confirmation.photo_filename && (
              <span style={{ color: '#34d399' }}>✓ Photograph uploaded and attached to this visit.</span>
            )}
          </div>
        </div>
      )}

      {/* Errors */}
      {(errorMsg || gpsError) && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.35)',
          borderRadius: '14px',
          padding: '13px 15px',
          color: '#fca5a5',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '10px',
          fontSize: '0.86rem',
          lineHeight: 1.45
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: gpsError && errorMsg ? '4px' : 0 }}>
              {gpsError || errorMsg}
            </div>
            {gpsError && errorMsg && <div>{errorMsg}</div>}
          </div>
          <button
            type="button"
            onClick={() => { setErrorMsg(''); setGpsError(''); }}
            style={{ background: 'transparent', border: 'none', color: '#fca5a5', cursor: 'pointer', padding: 0 }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Sales Check-In Action Card */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
        border: '1px solid rgba(148, 163, 184, 0.16)',
        borderRadius: '20px',
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        boxShadow: '0 18px 42px -14px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.06)'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#f8fafc' }}>
            New Sales Visit Check-In
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
            Capture your current GPS location and optionally attach a visit photo.
          </p>
        </div>

        {/* GPS Location Box */}
        <div style={{
          background: 'rgba(15, 23, 42, 0.7)',
          border: `1px solid ${locationState ? 'rgba(16, 185, 129, 0.35)' : gpsError ? 'rgba(239, 68, 68, 0.35)' : 'rgba(255, 255, 255, 0.08)'}`,
          borderRadius: '14px',
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: locationState ? 'rgba(16, 185, 129, 0.15)' : 'rgba(56, 189, 248, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: locationState ? '#34d399' : '#38bdf8',
              flexShrink: 0
            }}>
              <Navigation size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: locationState ? '#34d399' : '#f1f5f9' }}>
                {gpsLoading
                  ? 'Fetching live GPS location...'
                  : locationState
                    ? 'GPS Location Ready'
                    : 'Location Not Captured Yet'}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', fontFamily: locationState ? 'monospace' : 'inherit' }}>
                {locationState
                  ? `${locationState.latitude.toFixed(6)}, ${locationState.longitude.toFixed(6)}${locationState.accuracy ? ` (±${Math.round(locationState.accuracy)}m)` : ''}`
                  : 'Automatically requested when you check in'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleFetchGps}
            disabled={gpsLoading}
            style={{
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#38bdf8',
              padding: '7px 11px',
              borderRadius: '9px',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: gpsLoading ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              flexShrink: 0
            }}
          >
            {gpsLoading ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <MapPin size={13} />}
            <span>{locationState ? 'Refresh GPS' : 'Get Location'}</span>
          </button>
        </div>

        {/* Optional Visit Note & Remarks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px', fontWeight: 600 }}>
              Client / Location Name (Optional)
            </label>
            <input
              type="text"
              maxLength={255}
              value={locationNote}
              onChange={(e) => setLocationNote(e.target.value)}
              placeholder="e.g. ABC Exports, Guindy Industrial Estate"
              className="form-input"
              style={{ padding: '10px 12px', fontSize: '0.88rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px', fontWeight: 600 }}>
              Remarks (Optional)
            </label>
            <input
              type="text"
              maxLength={500}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Initial quote discussion, follow-up Friday"
              className="form-input"
              style={{ padding: '10px 12px', fontSize: '0.88rem' }}
            />
          </div>
        </div>

        {/* Photo Upload Section */}
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '8px', fontWeight: 600 }}>
            Visit Photograph (Camera or Gallery)
          </label>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleGallerySelect}
            style={{ display: 'none' }}
          />

          {photoDataUrl ? (
            <div style={{
              position: 'relative',
              borderRadius: '14px',
              overflow: 'hidden',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              background: '#030712'
            }}>
              <img
                src={photoDataUrl}
                alt="Selected visit preview"
                style={{ width: '100%', maxHeight: '240px', objectFit: 'cover', display: 'block' }}
              />
              <div style={{
                padding: '10px 12px',
                background: 'rgba(15, 23, 42, 0.92)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}>
                <span style={{ fontSize: '0.78rem', color: '#34d399', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  ✓ Photo attached {photoName ? `(${photoName})` : ''}
                </span>
                <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                      color: '#e2e8f0',
                      padding: '5px 10px',
                      borderRadius: '8px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPhotoDataUrl(null); setPhotoName(''); }}
                    style={{
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#f87171',
                      padding: '5px 8px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'rgba(56, 189, 248, 0.1)',
                  border: '1px dashed rgba(56, 189, 248, 0.4)',
                  color: '#38bdf8',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px'
                }}
              >
                <Camera size={17} /> Take Photo
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px dashed rgba(255, 255, 255, 0.2)',
                  color: '#cbd5e1',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px'
                }}
              >
                <ImageIcon size={17} /> From Gallery
              </button>
            </div>
          )}
        </div>

        {/* Main Check-In Button */}
        <button
          type="button"
          onClick={handleCheckIn}
          disabled={submitting || gpsLoading}
          style={{
            width: '100%',
            padding: '18px',
            borderRadius: '15px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            color: '#ffffff',
            border: 'none',
            fontSize: '1.08rem',
            fontWeight: 800,
            letterSpacing: '0.03em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            cursor: submitting || gpsLoading ? 'not-allowed' : 'pointer',
            opacity: submitting || gpsLoading ? 0.72 : 1,
            boxShadow: '0 8px 24px rgba(37, 99, 235, 0.4)'
          }}
        >
          {submitting ? (
            <>
              <Loader2 size={21} style={{ animation: 'spin 1s linear infinite' }} />
              <span>Saving Check-In...</span>
            </>
          ) : (
            <>
              <MapPin size={21} />
              <span>CHECK IN</span>
            </>
          )}
        </button>
      </div>

      {/* My Sales Check-In History */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(16, 24, 42, 0.92) 0%, rgba(10, 16, 30, 0.94) 100%)',
        border: '1px solid rgba(148, 163, 184, 0.12)',
        borderRadius: '20px',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>
              My Check-In History
            </h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
              {totalCount} total recorded {totalCount === 1 ? 'visit' : 'visits'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: '9px',
                background: 'rgba(20, 30, 52, 0.86)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#f8fafc',
                fontSize: '0.8rem'
              }}
            />
            {filterDate && (
              <button
                type="button"
                onClick={() => setFilterDate('')}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: 'none',
                  color: '#cbd5e1',
                  padding: '6px 9px',
                  borderRadius: '8px',
                  fontSize: '0.76rem',
                  cursor: 'pointer'
                }}
              >
                All
              </button>
            )}
          </div>
        </div>

        {historyLoading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '0.88rem' }}>
            Loading your visits...
          </div>
        ) : history.length === 0 ? (
          <div style={{
            padding: '28px 16px',
            textAlign: 'center',
            color: '#64748b',
            fontSize: '0.86rem',
            background: 'rgba(255, 255, 255, 0.02)',
            borderRadius: '12px',
            border: '1px dashed rgba(255, 255, 255, 0.08)'
          }}>
            {filterDate ? 'No visits found for the selected date.' : 'No sales check-ins recorded yet. Tap CHECK IN to record your first visit!'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {history.map((item) => (
              <div
                key={item.id}
                style={{
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  borderRadius: '14px',
                  padding: '13px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc' }}>
                      {item.location_note || `Visit #${item.id}`}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.77rem', color: '#94a3b8', marginTop: '2px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={12} style={{ color: '#38bdf8' }} /> {item.date_formatted}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} style={{ color: '#34d399' }} /> {item.check_in_formatted}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => setMapModal({
                        open: true,
                        lat: item.latitude,
                        lng: item.longitude,
                        acc: item.accuracy,
                        title: item.location_note || 'Sales Visit Location',
                        time: `${item.date_formatted} • ${item.check_in_exact || item.check_in_formatted}`
                      })}
                      style={{
                        background: 'rgba(56, 189, 248, 0.14)',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        color: '#38bdf8',
                        padding: '5px 9px',
                        borderRadius: '8px',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <MapIcon size={13} /> Map
                    </button>
                    {item.photo_filename && (
                      <button
                        type="button"
                        onClick={() => setPhotoModal({
                          open: true,
                          filename: item.photo_filename,
                          title: item.location_note || 'Sales Visit Photo',
                          time: `${item.date_formatted} • ${item.check_in_formatted}`
                        })}
                        style={{
                          background: 'rgba(16, 185, 129, 0.14)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          color: '#34d399',
                          padding: '5px 9px',
                          borderRadius: '8px',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <Eye size={13} /> Photo
                      </button>
                    )}
                  </div>
                </div>

                {item.remarks && (
                  <div style={{ fontSize: '0.8rem', color: '#cbd5e1', background: 'rgba(255, 255, 255, 0.03)', padding: '6px 10px', borderRadius: '8px' }}>
                    {item.remarks}
                  </div>
                )}

                <div style={{ fontSize: '0.74rem', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
                  {Number(item.latitude).toFixed(6)}, {Number(item.longitude).toFixed(6)}
                  {item.accuracy ? ` • ±${Math.round(item.accuracy)}m` : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Camera Modal */}
      <SalesCameraModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(dataUrl) => {
          setPhotoDataUrl(dataUrl);
          setPhotoName('camera_capture.jpg');
        }}
      />

      {/* Location Map Modal */}
      <LocationModal
        isOpen={mapModal.open}
        onClose={() => setMapModal({ ...mapModal, open: false })}
        latitude={mapModal.lat}
        longitude={mapModal.lng}
        accuracy={mapModal.acc}
        title={mapModal.title}
        time={mapModal.time}
      />

      {/* Visit Photo Modal */}
      <SelfieModal
        isOpen={photoModal.open}
        onClose={() => setPhotoModal({ ...photoModal, open: false })}
        filename={photoModal.filename}
        imageUrl={photoModal.filename ? getSalesPhotoUrl(photoModal.filename) : null}
        title={photoModal.title}
        time={photoModal.time}
        employeeName={user?.full_name}
        badgeLabel="Sales Visit Photo"
        emptyNote="Sales visit photograph was recorded"
      />
    </div>
  );
}

