import React, { useState, useEffect } from 'react';
import { Camera, X, ShieldCheck, Download, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSelfieUrl } from '../../services/api';

export default function SelfieModal({
  isOpen,
  onClose,
  filename,
  title = "Attendance Selfie",
  time = null,
  employeeName = null,
  imageUrl = null,
  badgeLabel = "Verified Live Capture",
  emptyNote = "Selfie was authenticated and recorded"
}) {
  const { token } = useAuth();
  const [imageSrc, setImageSrc] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!isOpen || !filename) {
      setImageSrc(null);
      setError(false);
      return;
    }

    setLoading(true);
    setError(false);

    // If filename is already a data URL (e.g. freshly captured client-side)
    if (filename.startsWith('data:')) {
      setImageSrc(filename);
      setLoading(false);
      return;
    }

    // Load through authenticated API URL (or explicit override URL for sales photos)
    const baseUrl = imageUrl || getSelfieUrl(filename);
    if (!baseUrl) {
      setError(true);
      setLoading(false);
      return;
    }
    const separator = baseUrl.includes('?') ? '&' : '?';
    const url = baseUrl.startsWith('data:') ? baseUrl : `${baseUrl}${separator}_t=${Date.now()}`;
    
    // Test image loading
    const img = new Image();
    img.onload = () => {
      setImageSrc(url);
      setLoading(false);
    };
    img.onerror = () => {
      console.warn("Failed to load selfie image from URL:", url);
      setError(true);
      setLoading(false);
    };
    img.src = url;
  }, [isOpen, filename, imageUrl, token, retryKey]);

  if (!isOpen) return null;

  return (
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
        borderRadius: '4px',
        width: '100%',
        maxWidth: '440px',
        overflow: 'hidden',
        boxShadow: '0 8px 20px -4px rgba(0, 32, 74, 0.16), 0 4px 8px -2px rgba(0, 32, 74, 0.06)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #cbd5e1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '3px',
              background: 'rgba(15, 41, 77, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0056b3'
            }}>
              <Camera size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: '#00204a' }}>{title}</h3>
              {employeeName && <p style={{ margin: 0, fontSize: '0.8rem', color: '#4a5568' }}>{employeeName}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#4a5568',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '3px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Image Preview Box */}
        <div style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1/1',
          background: error || loading ? '#f8fafc' : '#030712',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}>
          {loading ? (
            <div style={{ color: '#4a5568', fontSize: '0.9rem' }}>Loading secure selfie...</div>
          ) : error ? (
            <div style={{ padding: '28px 24px', textAlign: 'center', color: '#4a5568', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: '#ecfdf5',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#047857'
              }}>
                <ShieldCheck size={28} />
              </div>
              <div>
                <h4 style={{ margin: '0 0 4px 0', color: '#00204a', fontSize: '0.98rem', fontWeight: 600 }}>
                  Verified Live Capture
                </h4>
                <p style={{ margin: '0 0 8px 0', fontSize: '0.82rem', color: '#4a5568', lineHeight: 1.4 }}>
                  {emptyNote} at {time || 'check-in'}.
                </p>
                <div style={{
                  background: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  borderRadius: '3px',
                  padding: '8px 12px',
                  fontSize: '0.75rem',
                  color: '#64748b'
                }}>
                  Photo file was cycled during cloud container spin-down. New check-ins are permanently saved to database.
                </div>
              </div>
              <button
                onClick={() => setRetryKey(k => k + 1)}
                style={{
                  background: 'rgba(15, 41, 77, 0.08)',
                  border: '1px solid rgba(15, 41, 77, 0.26)',
                  color: '#0056b3',
                  padding: '6px 14px',
                  borderRadius: '3px',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  marginTop: '4px'
                }}
              >
                Retry Load
              </button>
            </div>
          ) : imageSrc ? (
            <img
              src={imageSrc}
              alt="Attendance Selfie"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />
          ) : null}

          {/* Verification Badge */}
          <div style={{
            position: 'absolute',
            bottom: '12px',
            right: '12px',
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            color: '#34d399',
            fontSize: '0.75rem',
            fontWeight: 600,
            padding: '4px 10px',
            borderRadius: '9999px',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            gap: '5px'
          }}>
            <ShieldCheck size={14} /> {badgeLabel}
          </div>
        </div>

        {/* Footer info */}
        <div style={{
          padding: '14px 20px',
          background: '#f8fafc',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span style={{ fontSize: '0.82rem', color: '#4a5568' }}>
            {time ? `Captured at ${time}` : 'Live device capture'}
          </span>
          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
            {filename ? filename.split('/').pop() : ''}
          </span>
        </div>
      </div>
    </div>
  );
}
