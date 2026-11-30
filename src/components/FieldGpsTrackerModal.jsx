import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Chip,
  Alert,
  IconButton,
  Paper
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RefreshIcon from '@mui/icons-material/Refresh';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import StraightenIcon from '@mui/icons-material/Straighten';
import TerrainIcon from '@mui/icons-material/Terrain';
import SaveIcon from '@mui/icons-material/Save';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import ScreenLockPortraitIcon from '@mui/icons-material/ScreenLockPortrait';
import AddLocationAltIcon from '@mui/icons-material/AddLocationAlt';
import UndoIcon from '@mui/icons-material/Undo';

import {
  calculatePolygonArea,
  calculatePerimeter,
  calculateDistanceMeters,
  projectPointsToMeters,
  hasSelfIntersection
} from '../utils/geoUtils';
import { speakText, stopSpeech } from '../utils/speech';
import { vibrateDevice, setNativeKeepScreenOn } from '../utils/capacitorUtils';
import { useLanguage } from '../utils/i18n';
import { KakaWalkthroughButton } from './KakaWalkthroughButton';
import { InAppModalShell, getModalWrappers } from './common/InAppModalShell';

const GPS_DRAFT_KEY = 'kisan_gps_walk_draft';

export const FieldGpsTrackerModal = ({ open = true, onClose = () => {}, onSaveArea, plotName = 'खेत', inline = false }) => {
  const { isChhattisgarhi } = useLanguage();
  const [trackingState, setTrackingState] = useState(() => {
    try {
      const raw = localStorage.getItem(GPS_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft && Array.isArray(draft.points) && draft.points.length > 0 && Date.now() - (draft.updatedAt || 0) < 24 * 60 * 60 * 1000) {
          return draft.trackingState === 'completed' ? 'completed' : 'paused';
        }
      }
    } catch {}
    return 'idle';
  }); // 'idle' | 'tracking' | 'paused' | 'completed'
  const [points, setPoints] = useState(() => {
    try {
      const raw = localStorage.getItem(GPS_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft && Array.isArray(draft.points) && draft.points.length > 0 && Date.now() - (draft.updatedAt || 0) < 24 * 60 * 60 * 1000) {
          return draft.points;
        }
      }
    } catch {}
    return [];
  });
  const [currentAccuracy, setCurrentAccuracy] = useState(null);
  const [gpsError, setGpsError] = useState('');
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [simulationActive, setSimulationActive] = useState(false);

  const watchIdRef = useRef(null);
  const wakeLockRef = useRef(null);
  const simIntervalRef = useRef(null);

  // Persist walk draft so tab switches or accidental refreshes never lose field progress
  useEffect(() => {
    try {
      if (points.length > 0 && !simulationActive) {
        localStorage.setItem(
          GPS_DRAFT_KEY,
          JSON.stringify({ points, trackingState, updatedAt: Date.now() })
        );
      } else if (points.length === 0) {
        localStorage.removeItem(GPS_DRAFT_KEY);
      }
    } catch {}
  }, [points, trackingState, simulationActive]);

  // Screen Wake Lock API ताकि किसान जब खेत की मेड़ पर चले तो स्क्रीन बंद न हो
  const requestWakeLock = async () => {
    setNativeKeepScreenOn(true);
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        setWakeLockActive(true);
      } else {
        setWakeLockActive(true);
      }
    } catch (err) {
      console.warn('Wake Lock not supported or rejected:', err);
      setWakeLockActive(true);
    }
  };

  const releaseWakeLock = useCallback(() => {
    setNativeKeepScreenOn(false);
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    setWakeLockActive(false);
  }, []);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
      setSimulationActive(false);
    }
    releaseWakeLock();
  }, [releaseWakeLock]);

  // Cleanup on unmount or close
  useEffect(() => {
    if (!open) {
      stopTracking();
      stopSpeech();
    }
    return () => {
      stopTracking();
      stopSpeech();
    };
  }, [open, stopTracking]);

  const startTracking = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('इस डिवाइस या ब्राउज़र में GPS सुविधा उपलब्ध नहीं है। कृपया डेमो मोड का उपयोग करें।');
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.AndroidBridge &&
      typeof window.AndroidBridge.requestLocationPermission === 'function'
    ) {
      try {
        window.AndroidBridge.requestLocationPermission();
      } catch {}
    }

    requestWakeLock();
    setTrackingState('tracking');
    speakText('खेत सीमा मापन शुरू हो गया है। कृपया खेत की चारों मेड़ों पर सामान्य गति से चलें।');

    // High accuracy watchPosition
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const roundedAcc = Math.round(accuracy);
        setCurrentAccuracy(roundedAcc);

        // Precision Gate: Accept satellite points <= 15m; inform farmer if weak
        if (accuracy > 15) {
          setGpsError(
            isChhattisgarhi
              ? `⚠️ GPS सिग्नल कमजोर हे (±${roundedAcc}m) — खुले आसमान के नीचे रहव।`
              : `⚠️ GPS सिग्नल कमजोर है (±${roundedAcc}m) — खुले आसमान के नीचे रहें; सटीक बिंदु की प्रतीक्षा है।`
          );
          return;
        }
        setGpsError('');

        setPoints((prev) => {
          const now = Date.now();
          if (prev.length === 0) {
            return [{ lat: latitude, lng: longitude, time: now, accuracy: roundedAcc }];
          }
          const lastPoint = prev[prev.length - 1];
          const dist = calculateDistanceMeters(lastPoint.lat, lastPoint.lng, latitude, longitude);
          const timeDeltaSec = (now - (lastPoint.time || now)) / 1000;

          // Outlier & Teleportation Jitter Rejection:
          // A farmer walking on a field ridge travels at ~0.8 to 1.8 m/s.
          // If speed > 3.0 m/s (10.8 km/h), this is a GPS multipath glitch jump - discard it!
          if (timeDeltaSec > 0 && dist / timeDeltaSec > 3.0) {
            console.warn('[GPS Jitter] Outlier jump rejected: speed =', (dist / timeDeltaSec).toFixed(1), 'm/s');
            return prev;
          }

          // Minimum step distance: 1.8m to prevent stationary GPS drift noise
          if (dist >= 1.8) {
            vibrateDevice(60);
            return [...prev, { lat: latitude, lng: longitude, time: now, accuracy: roundedAcc }];
          }
          return prev;
        });
      },
      (err) => {
        console.warn('[GPS Error]', err);
        if (
          typeof window !== 'undefined' &&
          window.AndroidBridge &&
          typeof window.AndroidBridge.requestLocationPermission === 'function'
        ) {
          try {
            window.AndroidBridge.requestLocationPermission();
          } catch {}
        }
        if (err.code === 3) {
          // Timeout: satellite lock in progress
          setGpsError('उपग्रह सिग्नल खोज रहे हैं... कृपया खुले आसमान के नीचे रहें।');
        } else if (err.code === 1) {
          setGpsError('स्थान (Location) अनुमति बंद है। कृपया फोन सेटिंग्स में लोकेशन ऑन करें।');
        } else {
          setGpsError('GPS सिग्नल प्राप्त करने में समस्या: ' + (err.message || 'स्थान अनुमति की जांच करें'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 25000,
        maximumAge: 3000
      }
    );
  };

  const pauseTracking = () => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTrackingState('paused');
    speakText('सीमा मापन अस्थायी रूप से रोक दिया गया है।');
  };

  const resumeTracking = () => {
    startTracking();
  };

  // Manual corner pinning for 4-corner or irregular bund measurement
  const handleMarkCorner = () => {
    if (!navigator.geolocation) {
      setGpsError('इस डिवाइस में GPS सुविधा उपलब्ध नहीं है।');
      return;
    }
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const roundedAcc = Math.round(accuracy);
        setCurrentAccuracy(roundedAcc);
        if (accuracy > 25) {
          setGpsError(
            isChhattisgarhi
              ? `⚠️ अभी सिग्नल कमजोर हे (±${roundedAcc}m) — कुछ सेकंड रुकके फेर कोना जोड़व।`
              : `⚠️ अभी सिग्नल कमजोर है (±${roundedAcc}m) — कुछ सेकंड रुककर फिर कोना जोड़ें।`
          );
          return;
        }
        setPoints((prev) => [...prev, { lat: latitude, lng: longitude, time: Date.now(), accuracy: roundedAcc }]);
        if (trackingState === 'idle') setTrackingState('paused');
        vibrateDevice(80);
      },
      () => {
        setGpsError('वर्तमान कोना जोड़ने में समस्या आई। कृपया लोकेशन अनुमति जांचें।');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 2000 }
    );
  };

  const handleUndoLastPoint = () => {
    setPoints((prev) => {
      const next = prev.slice(0, -1);
      if (next.length === 0 && trackingState === 'paused') {
        setTrackingState('idle');
      }
      return next;
    });
  };

  const finishTracking = () => {
    stopTracking();
    setTrackingState('completed');
    if (points.length < 3) {
      setGpsError('रकबा निकालने के लिए कम से कम 3 कोनों (मेड़ों) पर चलना आवश्यक है। कृपया चारों मेड़ों पर चक्कर पूरा करें।');
      speakText('रकबा नापने के लिए कम से कम 3 कोनों की आवश्यकता है। कृपया चारों मेड़ों पर चलकर दोबारा प्रयास करें।');
      return;
    }
    const area = calculatePolygonArea(points);
    const voiceMsg = `खेत सीमा मापन पूर्ण हुआ। आपके खेत का कुल रकबा ${area.acres} एकड़ यानि ${area.dismil} डिसमिल है। कुल मेड़ की लंबाई ${calculatePerimeter(points).meters} मीटर है।`;
    speakText(voiceMsg);
  };

  const resetTracking = () => {
    stopTracking();
    setPoints([]);
    setTrackingState('idle');
    setCurrentAccuracy(null);
    setGpsError('');
    try {
      localStorage.removeItem(GPS_DRAFT_KEY);
    } catch {}
  };

  // Demo / Simulated Boundary Walk (छत्तीसगढ़ के खेत का 2.4 एकड़ सिमुलेशन)
  const runDemoWalk = () => {
    resetTracking();
    setSimulationActive(true);
    setTrackingState('tracking');
    setCurrentAccuracy(3);
    speakText('डेमो खेत सीमा वॉक सिमुलेशन शुरू हुआ। खेत की चारों मेड़ों की दूरी मापी जा रही है।');

    // Base coordinates near Raipur, CG (21.2514° N, 81.6296° E)
    // Roughly 100m x 100m = ~2.47 Acres
    const baseLat = 21.2514;
    const baseLng = 81.6296;
    const simulatedPath = [
      { lat: baseLat, lng: baseLng },
      { lat: baseLat + 0.0003, lng: baseLng + 0.0001 },
      { lat: baseLat + 0.0008, lng: baseLng + 0.0002 },
      { lat: baseLat + 0.0010, lng: baseLng + 0.0002 }, // Point 1 (Top Left)
      { lat: baseLat + 0.0010, lng: baseLng + 0.0005 },
      { lat: baseLat + 0.0009, lng: baseLng + 0.0009 }, // Point 2 (Top Right)
      { lat: baseLat + 0.0005, lng: baseLng + 0.0009 },
      { lat: baseLat + 0.0001, lng: baseLng + 0.0008 }, // Point 3 (Bottom Right)
      { lat: baseLat - 0.0001, lng: baseLng + 0.0004 },
      { lat: baseLat, lng: baseLng } // Back to start
    ];

    let step = 0;
    simIntervalRef.current = setInterval(() => {
      if (step < simulatedPath.length) {
        setPoints((prev) => [...prev, simulatedPath[step]]);
        step++;
      } else {
        clearInterval(simIntervalRef.current);
        simIntervalRef.current = null;
        setSimulationActive(false);
        setTrackingState('completed');
        speakText('डेमो वॉक पूर्ण। 2.45 एकड़ रकबा परिकलित हुआ।');
      }
    }, 700);
  };

  // Calculated metrics
  const areaData = calculatePolygonArea(points);
  const perimeterData = calculatePerimeter(points);
  const isSelfIntersecting = points.length >= 4 && hasSelfIntersection(points);

  // Uniform Aspect-Ratio SVG Projection for Field Boundary Walk Visualizer
  const renderSvgMap = () => {
    if (points.length < 2) {
      return (
        <Box sx={{ height: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: '#f1f8e9', borderRadius: 3, border: '1.5px dashed #81c784' }}>
          <DirectionsWalkIcon sx={{ fontSize: 44, color: '#2e7d32', mb: 1, opacity: 0.6 }} />
          <Typography variant="body2" sx={{ color: '#2e7d32', fontWeight: 600 }}>
            {trackingState === 'tracking' ? 'चलना शुरू करें, मेड़ का नक्शा यहाँ बनेगा...' : 'मेड़ पर चलने के लिए नीचे "सीमा नापना शुरू करें" दबाएं'}
          </Typography>
          <Typography variant="caption" sx={{ color: '#666' }}>
            प्रत्येक 2 मीटर पर या "कोना जोड़ें" से बिंदु जुड़ेंगे
          </Typography>
        </Box>
      );
    }

    const xyPoints = projectPointsToMeters(points);
    const minX = Math.min(...xyPoints.map((p) => p.x));
    const maxX = Math.max(...xyPoints.map((p) => p.x));
    const minY = Math.min(...xyPoints.map((p) => p.y));
    const maxY = Math.max(...xyPoints.map((p) => p.y));

    const width = 320;
    const height = 180;
    const padding = 25;

    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    const uniformScale = Math.min((width - 2 * padding) / spanX, (height - 2 * padding) / spanY);
    const offsetX = (width - spanX * uniformScale) / 2;
    const offsetY = (height - spanY * uniformScale) / 2;

    const project = (pt) => {
      const x = offsetX + (pt.x - minX) * uniformScale;
      const y = height - (offsetY + (pt.y - minY) * uniformScale);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };

    const polyPoints = xyPoints.map(project).join(' ');
    const [firstX, firstY] = project(xyPoints[0]).split(',');
    const [lastX, lastY] = project(xyPoints[xyPoints.length - 1]).split(',');

    return (
      <Box sx={{ width: '100%', height: 200, bgcolor: '#e8f5e9', borderRadius: 3, overflow: 'hidden', position: 'relative', border: '1.5px solid #81c784' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }}>
          {/* Grid lines */}
          <line x1="0" y1="45" x2={width} y2="45" stroke="#c8e6c9" strokeDasharray="3,3" />
          <line x1="0" y1="90" x2={width} y2="90" stroke="#c8e6c9" strokeDasharray="3,3" />
          <line x1="0" y1="135" x2={width} y2="135" stroke="#c8e6c9" strokeDasharray="3,3" />
          <line x1="80" y1="0" x2="80" y2={height} stroke="#c8e6c9" strokeDasharray="3,3" />
          <line x1="160" y1="0" x2="160" y2={height} stroke="#c8e6c9" strokeDasharray="3,3" />
          <line x1="240" y1="0" x2="240" y2={height} stroke="#c8e6c9" strokeDasharray="3,3" />

          {/* Polygon Fill when completed or 3+ points */}
          {points.length >= 3 && (
            <polygon points={polyPoints} fill="rgba(76, 175, 80, 0.28)" stroke="#1b5e20" strokeWidth="2.5" />
          )}

          {/* Path Line */}
          {points.length < 3 && (
            <polyline points={polyPoints} fill="none" stroke="#2e7d32" strokeWidth="2.5" strokeDasharray="4,2" />
          )}

          {/* Start Point */}
          {xyPoints.length > 0 && (
            <circle cx={firstX} cy={firstY} r="6" fill="#1b5e20" stroke="#fff" strokeWidth="2" />
          )}

          {/* Current Live Point (Pulsing) */}
          <circle cx={lastX} cy={lastY} r="7" fill="#d32f2f" stroke="#fff" strokeWidth="2" />
        </svg>

        {/* Live Legend */}
        <Box sx={{ position: 'absolute', bottom: 8, left: 10, bgcolor: 'rgba(255,255,255,0.85)', px: 1, py: 0.3, borderRadius: 1.5, display: 'flex', gap: 1 }}>
          <Typography variant="caption" sx={{ color: '#1b5e20', fontWeight: 700, fontSize: '0.7rem' }}>
            {isChhattisgarhi ? '🟢 पहिली बिंदु' : '🟢 प्रारंभिक बिंदु'}
          </Typography>
          <Typography variant="caption" sx={{ color: '#d32f2f', fontWeight: 700, fontSize: '0.7rem' }}>
            {isChhattisgarhi ? '🔴 अभी के जगह' : '🔴 वर्तमान स्थान'}
          </Typography>
        </Box>
      </Box>
    );
  };

  const handleApplyToMeraKhet = () => {
    if (areaData.acres > 0) {
      try {
        localStorage.setItem('kisan_last_gps_acres', String(areaData.acres));
        localStorage.removeItem(GPS_DRAFT_KEY);
      } catch {}
      if (onSaveArea) {
        onSaveArea(areaData.acres);
      } else {
        onClose();
      }
    }
  };

  const { HeaderWrap, ContentWrap, ActionsWrap } = getModalWrappers(inline);

  return (
    <InAppModalShell inline={inline} open={open} onClose={onClose} maxWidth="sm">
      <HeaderWrap
        sx={{
          background: 'linear-gradient(135deg, #1b5e20 0%, #2e7d32 100%)',
          color: '#fff',
          pt: inline ? 2 : { xs: 'calc(12px + env(safe-area-inset-top, 0px))', sm: 1.5 },
          px: 2,
          pb: inline ? 2 : 1.5,
          borderRadius: inline ? 3.5 : 0,
          mb: inline ? 2 : 0,
          boxShadow: inline ? '0 6px 20px rgba(27,94,32,0.16)' : 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <DirectionsWalkIcon sx={{ color: '#ffeb3b', fontSize: 26 }} />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2, color: '#fff' }}>
              {isChhattisgarhi ? 'खेत मेड़ नापक (GPS Walk Tracking)' : 'खेत सीमा मापक (GPS Walk Tracking)'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#c8e6c9', fontSize: '0.72rem' }}>
              {isChhattisgarhi ? 'मेड़ म रेंगत सटीक रकबा व सीमा नापव' : 'मेड़ पर चलकर सटीक रकबा व सीमा नापें'}
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <KakaWalkthroughButton featureId="gps" sx={{ bgcolor: 'rgba(255,255,255,0.92)' }} />
          {!inline && (
            <IconButton size="small" onClick={onClose} sx={{ color: '#fff' }} aria-label="close">
              <CloseIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      </HeaderWrap>

      <ContentWrap sx={{ p: inline ? 0 : 2, bgcolor: inline ? 'transparent' : '#fafbf9' }}>
        {gpsError && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setGpsError('')}>
            {gpsError}
          </Alert>
        )}

        {/* Status & Accuracy Badge */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <Chip
              label={
                trackingState === 'tracking'
                  ? (isChhattisgarhi ? '🟢 ट्रैकिंग चालू (मेड़ म रेंगव)' : '🟢 ट्रैकिंग चालू (मेड़ पर चलें)')
                  : trackingState === 'paused'
                  ? (isChhattisgarhi ? '⏸️ थोरिक रुके हे' : '⏸️ अस्थायी रुका हुआ')
                  : trackingState === 'completed'
                  ? (isChhattisgarhi ? '✅ नाप पूरा हो गे' : '✅ मापन पूर्ण')
                  : (isChhattisgarhi ? '⚪ तैयार (Standby)' : '⚪ तैयार (Standby)')
              }
              color={trackingState === 'tracking' ? 'success' : trackingState === 'completed' ? 'primary' : 'default'}
              size="small"
              sx={{ fontWeight: 700 }}
            />
            {wakeLockActive && (
              <Chip
                icon={<ScreenLockPortraitIcon sx={{ fontSize: 14 }} />}
                label={isChhattisgarhi ? 'स्क्रीन ऑन' : 'स्क्रीन ऑन'}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.68rem', height: 24 }}
              />
            )}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
            {currentAccuracy !== null && (
              <Chip
                label={
                  currentAccuracy <= 5
                    ? `🟢 ±${currentAccuracy}m (${isChhattisgarhi ? 'अति सटीक' : 'अति सटीक'})`
                    : currentAccuracy <= 10
                    ? `🟡 ±${currentAccuracy}m (${isChhattisgarhi ? 'सटीक' : 'सटीक'})`
                    : currentAccuracy <= 12
                    ? `🟠 ±${currentAccuracy}m (${isChhattisgarhi ? 'मान्य' : 'मान्य'})`
                    : `🔴 ±${currentAccuracy}m (${isChhattisgarhi ? 'कमजोर सिग्नल' : 'कमजोर सिग्नल'})`
                }
                size="small"
                sx={{
                  height: 22,
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  bgcolor:
                    currentAccuracy <= 5
                      ? '#e8f5e9'
                      : currentAccuracy <= 10
                      ? '#fef9c3'
                      : currentAccuracy <= 12
                      ? '#ffedd5'
                      : '#fee2e2',
                  color:
                    currentAccuracy <= 5
                      ? '#1b5e20'
                      : currentAccuracy <= 10
                      ? '#854d0e'
                      : currentAccuracy <= 12
                      ? '#c2410c'
                      : '#991b1b',
                  border: '1px solid currentColor'
                }}
              />
            )}
            <Chip label={`बिंदु: ${points.length}`} size="small" sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700 }} />
          </Box>
        </Box>

        {/* Visual Map */}
        <Box sx={{ mb: 2 }}>{renderSvgMap()}</Box>

        {isSelfIntersecting && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 2, fontSize: '0.78rem' }}>
            {isChhattisgarhi
              ? '⚠️ मेड़ के रद्दा आपस म कटत हे! सही रकबा बर खेत के आर-पार झन जावव, केवल बाहरी मेड़ म रेंगव।'
              : '⚠️ सीमा रेखा आपस में कट रही है! सटीक रकबे के लिए खेत के बीच से न गुजरें, केवल बाहरी मेड़ पर चलें।'}
          </Alert>
        )}

        {/* Real-time Calculated Metrics */}
        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid item xs={6}>
            <Card sx={{ bgcolor: '#e8f5e9', border: '1.5px solid #a5d6a7', borderRadius: 2.5 }}>
              <CardContent sx={{ p: 1.5, textAlign: 'center', '&:last-child': { pb: 1.5 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 0.5, mb: 0.3 }}>
                  <TerrainIcon sx={{ fontSize: 18, color: '#2e7d32' }} />
                  <Typography variant="caption" sx={{ color: '#2e7d32', fontWeight: 700 }}>
                    {isChhattisgarhi ? 'कुल रकबा (क्षेत्रफल)' : 'कुल रकबा (क्षेत्रफल)'}
                  </Typography>
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#1b5e20' }}>
                  {areaData.acres} <Typography component="span" variant="body2" sx={{ fontWeight: 700 }}>{isChhattisgarhi ? 'एकड़' : 'एकड़'}</Typography>
                </Typography>
                <Typography variant="caption" sx={{ color: '#555', display: 'block', fontSize: '0.72rem' }}>
                  {areaData.dismil} डिसमिल • {areaData.hectares} हेक्टेयर
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={6}>
            <Card sx={{ bgcolor: '#fff8e1', border: '1.5px solid #ffe082', borderRadius: 2.5 }}>
              <CardContent sx={{ p: 1.5, textAlign: 'center', '&:last-child': { pb: 1.5 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 0.5, mb: 0.3 }}>
                  <StraightenIcon sx={{ fontSize: 18, color: '#f57f17' }} />
                  <Typography variant="caption" sx={{ color: '#f57f17', fontWeight: 700 }}>
                    {isChhattisgarhi ? 'मेड़ के कुल लंबाई (घेरा)' : 'मेड़ की कुल लंबाई (परिधि)'}
                  </Typography>
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#b78103' }}>
                  {perimeterData.meters} <Typography component="span" variant="body2" sx={{ fontWeight: 700 }}>मीटर</Typography>
                </Typography>
                <Typography variant="caption" sx={{ color: '#666', display: 'block', fontSize: '0.72rem' }}>
                  {isChhattisgarhi ? `लगभग ${perimeterData.feet} फीट` : `लगभग ${perimeterData.feet} फीट`}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Instructions for Farmer */}
        <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.5, bgcolor: '#f1f5f9', border: '1px solid #e2e8f0', mb: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.8rem', color: '#334155', mb: 0.5 }}>
            {isChhattisgarhi ? '💡 मेड़ नापे के सरल निर्देश:' : '💡 मेड़ नापने के आसान निर्देश:'}
          </Typography>
          <Typography variant="caption" sx={{ color: '#475569', display: 'block', lineHeight: 1.4 }}>
            {isChhattisgarhi ? (
              <>
                1. खेत के कोनो एक कोना म खड़े हो के "मेड़ नापना शुरू करव" दबावहू।<br />
                2. खेत के चारों मेड़ म सामान्य चाल ले रेंगव (मोबाइल हाथ म या जेब म रखव)।<br />
                3. वापिस पहिली कोना म पहुंच के "नाप पूरा करव" दबावहू। तुरंत एकड़ अउ डिसमिल दिख जही।
              </>
            ) : (
              <>
                1. खेत के किसी भी एक कोने पर खड़े होकर "सीमा नापना शुरू करें" दबाएं।<br />
                2. खेत की चारों तरफ की मेड़ पर सामान्य गति से पैदल चलें (फोन हाथ में या जेब में रखें)।<br />
                3. वापस उसी शुरुआती कोने पर पहुंचकर "नाप पूरा करें" दबाएं। ऐप तुरंत एकड़ और डिसमिल बता देगा।
              </>
            )}
          </Typography>
        </Paper>

        {/* Action Controls */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {trackingState !== 'completed' && (
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                size="small"
                fullWidth
                startIcon={<AddLocationAltIcon />}
                onClick={handleMarkCorner}
                disabled={simulationActive}
                sx={{ fontWeight: 700, borderRadius: 2.5, color: '#1b5e20', borderColor: '#81c784' }}
              >
                {isChhattisgarhi ? '📍 कोना जोड़व' : '📍 कोना जोड़ें'}
              </Button>
              {points.length > 0 && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<UndoIcon />}
                  onClick={handleUndoLastPoint}
                  disabled={simulationActive}
                  sx={{ fontWeight: 700, borderRadius: 2.5, color: '#b45309', borderColor: '#fcd34d', whiteSpace: 'nowrap' }}
                >
                  {isChhattisgarhi ? 'हटाव' : 'पिछला हटाएं'}
                </Button>
              )}
            </Box>
          )}
          {trackingState === 'idle' && (
            <Button
              variant="contained"
              size="large"
              fullWidth
              startIcon={<PlayArrowIcon />}
              onClick={startTracking}
              sx={{ bgcolor: '#1b5e20', py: 1.2, fontWeight: 800, borderRadius: 2.5, '&:hover': { bgcolor: '#2e7d32' } }}
            >
              {isChhattisgarhi ? '🚶‍♂️ मेड़ नापना शुरू करव (Start Walk)' : '🚶‍♂️ सीमा नापना शुरू करें (Start Walk)'}
            </Button>
          )}

          {trackingState === 'tracking' && (
            <Grid container spacing={1}>
              <Grid item xs={6}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<PauseIcon />}
                  onClick={pauseTracking}
                  sx={{ py: 1, fontWeight: 700, borderRadius: 2.5 }}
                >
                  {isChhattisgarhi ? 'थोरिक रोक्व' : 'अस्थायी रोकें'}
                </Button>
              </Grid>
              <Grid item xs={6}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<CheckCircleIcon />}
                  onClick={finishTracking}
                  sx={{ bgcolor: '#2e7d32', py: 1, fontWeight: 800, borderRadius: 2.5, '&:hover': { bgcolor: '#1b5e20' } }}
                >
                  {isChhattisgarhi ? '🏁 नाप पूरा करव' : '🏁 नाप पूरा करें'}
                </Button>
              </Grid>
            </Grid>
          )}

          {trackingState === 'paused' && (
            <Grid container spacing={1}>
              <Grid item xs={6}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<PlayArrowIcon />}
                  onClick={resumeTracking}
                  sx={{ bgcolor: '#1b5e20', py: 1, fontWeight: 700, borderRadius: 2.5 }}
                >
                  {isChhattisgarhi ? 'फेर शुरू करव' : 'फिर से शुरू करें'}
                </Button>
              </Grid>
              <Grid item xs={6}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<CheckCircleIcon />}
                  onClick={finishTracking}
                  sx={{ bgcolor: '#2e7d32', py: 1, fontWeight: 800, borderRadius: 2.5 }}
                >
                  {isChhattisgarhi ? 'नाप पूरा करव' : 'नाप समाप्त करें'}
                </Button>
              </Grid>
            </Grid>
          )}

          {trackingState === 'completed' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {onSaveArea && (
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<SaveIcon />}
                  onClick={handleApplyToMeraKhet}
                  sx={{ bgcolor: '#1b5e20', py: 1.2, fontWeight: 800, borderRadius: 2.5, '&:hover': { bgcolor: '#2e7d32' } }}
                >
                  {isChhattisgarhi
                    ? `✅ ${areaData.acres} एकड़ रकबा "${plotName}" म सहेजव`
                    : `✅ ${areaData.acres} एकड़ रकबा "${plotName}" में सुरक्षित करें`}
                </Button>
              )}
              <Button
                variant="outlined"
                fullWidth
                startIcon={<RefreshIcon />}
                onClick={resetTracking}
                sx={{ py: 0.8, borderRadius: 2.5 }}
              >
                {isChhattisgarhi ? 'नवा रकबा फेर नापव' : 'नई फसल रकबा दोबारा नापें'}
              </Button>
            </Box>
          )}

          {/* Quick Demo Walk Simulation Button (In case indoors or testing) */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
            <Button
              size="small"
              onClick={runDemoWalk}
              disabled={trackingState === 'tracking' && !simulationActive}
              sx={{ color: '#455a64', fontSize: '0.72rem', textTransform: 'none' }}
            >
              {isChhattisgarhi ? '⚡ 2.4 एकड़ डेमो वॉक टेस्ट करव' : '⚡ 2.4 एकड़ डेमो वॉक टेस्ट करें (सिमुलेशन)'}
            </Button>
            {areaData.acres > 0 && (
              <Button
                size="small"
                startIcon={<VolumeUpIcon sx={{ fontSize: 16 }} />}
                onClick={() => speakText(isChhattisgarhi
                  ? `तुंहर खेत के रकबा ${areaData.acres} एकड़, यानि ${areaData.dismil} डिसमिल हे। मेड़ के लंबाई ${perimeterData.meters} मीटर हे।`
                  : `आपके खेत का रकबा ${areaData.acres} एकड़, यानि ${areaData.dismil} डिसमिल है। मेड़ की लंबाई ${perimeterData.meters} मीटर है।`)}
                sx={{ color: '#1b5e20', fontSize: '0.72rem', fontWeight: 700 }}
              >
                {isChhattisgarhi ? 'सुनव' : 'सुनें'}
              </Button>
            )}
          </Box>
        </Box>
      </ContentWrap>

      {!inline && (
        <ActionsWrap sx={{ p: 1.5, bgcolor: '#f8faf6', borderTop: '1px solid #e0e0e0', display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onClose} sx={{ color: '#666', fontWeight: 600 }}>
            {isChhattisgarhi ? 'बंद करव' : 'बंद करें'}
          </Button>
        </ActionsWrap>
      )}
    </InAppModalShell>
  );
};
