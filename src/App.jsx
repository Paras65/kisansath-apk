import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  ThemeProvider,
  Box,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
  Typography,
  Button,
  CircularProgress,
  CssBaseline
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import CalculateIcon from '@mui/icons-material/Calculate';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ForumIcon from '@mui/icons-material/Forum';

import { theme } from './theme';
import { Header } from './components/Header';
import { InstallPrompt } from './components/InstallPrompt';
import { GlobalNotification } from './components/GlobalNotification';
import { notify } from './services/notificationService';
import {
  isNativePlatform,
  isAppAlreadyInstalled,
  isInstallBannerDismissed,
  dismissInstallBanner,
  recordAppInstalled,
  setNativeNavContext,
} from './utils/capacitorUtils';
import { speakText, stopSpeech, subscribeSpeechState } from './utils/speech';
import {
  startVoiceRecognition,
  stopVoiceRecognition,
  subscribeVoiceState,
  isVoiceSupported,
} from './utils/voiceRecognition';
import { DraggableVoiceButton } from './components/DraggableVoiceButton';
import { useLanguage } from './utils/i18n';
import {
  detectCurrentLocationDistrict,
  CG_DISTRICT_COORDS,
  getCachedWeather,
  fetchLiveWeather,
} from './services/weatherService';
import { getActiveFarmer } from './services/farmerService';

// On-Demand Code Splitting (Drastically reduces initial JS download on 2G/3G mobile networks)
const HomeTab = lazy(() => import('./components/HomeTab').then((m) => ({ default: m.HomeTab })));
const KakaDirectAnswerSheet = lazy(() => import('./components/KakaDirectAnswerSheet').then((m) => ({ default: m.KakaDirectAnswerSheet })));
const CropDoctorTab = lazy(() => import('./components/CropDoctorTab').then((m) => ({ default: m.CropDoctorTab })));
const CalculatorSchemesTab = lazy(() => import('./components/CalculatorSchemesTab').then((m) => ({ default: m.CalculatorSchemesTab })));
const MandiTab = lazy(() => import('./components/MandiTab').then((m) => ({ default: m.MandiTab })));
const ChaupalTab = lazy(() => import('./components/ChaupalTab').then((m) => ({ default: m.ChaupalTab })));
const SettingsTab = lazy(() => import('./components/SettingsTab').then((m) => ({ default: m.SettingsTab })));
const AdminPortal = lazy(() => import('./components/AdminPortal').then((m) => ({ default: m.AdminPortal })));

const DeviceHubModal = lazy(() => import('./components/DeviceHubModal').then((m) => ({ default: m.DeviceHubModal })));
const FaqModal = lazy(() => import('./components/FaqModal').then((m) => ({ default: m.FaqModal })));
const TokenGuideModal = lazy(() => import('./components/TokenGuideModal').then((m) => ({ default: m.TokenGuideModal })));
const MeraKhetModal = lazy(() => import('./components/MeraKhetModal').then((m) => ({ default: m.MeraKhetModal })));
const FieldGpsTrackerModal = lazy(() => import('./components/FieldGpsTrackerModal').then((m) => ({ default: m.FieldGpsTrackerModal })));
const SoilIotSensorModal = lazy(() => import('./components/SoilIotSensorModal').then((m) => ({ default: m.SoilIotSensorModal })));
const MotorControllerModal = lazy(() => import('./components/MotorControllerModal').then((m) => ({ default: m.MotorControllerModal })));
const ShareModal = lazy(() => import('./components/ShareModal').then((m) => ({ default: m.ShareModal })));
const LegalInfoPage = lazy(() => import('./components/LegalInfoPage').then((m) => ({ default: m.LegalInfoPage })));

let kakaBrainPromise = null;
const loadKakaBrain = () => {
  if (!kakaBrainPromise) {
    kakaBrainPromise = import('./services/kakaBrainService');
  }
  return kakaBrainPromise;
};

// Lightweight Tab Loading Spinner for smooth transitions
const TabLoadingFallback = () => (
  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8, gap: 1.5 }}>
    <CircularProgress size={36} sx={{ color: '#16a34a' }} />
    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>
      लोड हो रहा है...
    </Typography>
  </Box>
);
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import EmailIcon from '@mui/icons-material/Email';
import HelpOutlineIcon from '@mui/icons-material/HelpOutlineRounded';
import SecurityIcon from '@mui/icons-material/Security';
import AndroidIcon from '@mui/icons-material/Android';
import ShareIcon from '@mui/icons-material/Share';
import PublicIcon from '@mui/icons-material/Public';
import SyncIcon from '@mui/icons-material/Sync';
import { checkForAppUpdate } from './services/updateService';
import { appConfig } from './config/appConfig';
import {
  parseRouteFromLocation,
  normalizeRouteId,
  syncBrowserHistory,
  buildRouteUrl,
} from './utils/appRoutes';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[Kisan Saathi ErrorBoundary]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ p: 3, textAlign: 'center', mt: 4 }}>
          <Paper sx={{ p: 3, borderRadius: 3, bgcolor: '#fff8e1', border: '1.5px solid #ffe082', maxWidth: 450, mx: 'auto' }}>
            <Typography variant="h6" sx={{ color: '#b78103', fontWeight: 800, mb: 1 }}>
              ⚠️ जानकारी लोड करने में समस्या आई
            </Typography>
            <Typography variant="body2" sx={{ color: '#5d4037', mb: 2 }}>
              कृपया पुनः प्रयास करें या होम स्क्रीन पर लौटें।
            </Typography>
            <Button
              variant="contained"
              onClick={() => {
                this.setState({ hasError: false });
                if (this.props.onReset) this.props.onReset();
              }}
              sx={{ bgcolor: '#2e7d32', color: '#fff', fontWeight: 700, '&:hover': { bgcolor: '#1b5e20' } }}
            >
              होम पर लौटें
            </Button>
          </Paper>
        </Box>
      );
    }
    return this.props.children;
  }
}

function App() {
  const { isChhattisgarhi, t } = useLanguage();
  const [currentTab, setCurrentTab] = useState(() => parseRouteFromLocation().route);
  const [selectedDistrict, setSelectedDistrict] = useState(() => {
    try {
      const saved = localStorage.getItem('kisan_selected_district');
      if (saved && CG_DISTRICT_COORDS[saved]) return saved;
      const farmer = getActiveFarmer();
      if (farmer?.district && CG_DISTRICT_COORDS[farmer.district]) return farmer.district;
    } catch (e) {}
    return appConfig.defaultDistrict || 'रायपुर';
  });
  const [isGpsLocation, setIsGpsLocation] = useState(() => {
    try {
      return localStorage.getItem('kisan_is_gps_location') === 'true';
    } catch (e) {
      return false;
    }
  });
  const [exactLocation, setExactLocation] = useState(() => {
    try {
      return localStorage.getItem('kisan_exact_location') || '';
    } catch {
      return '';
    }
  });
  const [detectingGps, setDetectingGps] = useState(false);

  // Handler for district and exact location changes (manual or GPS)
  const handleDistrictChange = (newDistrict, fromGps = false, newExactLocation = '') => {
    setSelectedDistrict(newDistrict);
    setIsGpsLocation(fromGps);
    const resolvedExact = newExactLocation || (fromGps ? newDistrict : '');
    setExactLocation(resolvedExact);
    try {
      localStorage.setItem('kisan_selected_district', newDistrict);
      localStorage.setItem('kisan_is_gps_location', fromGps ? 'true' : 'false');
      if (resolvedExact) {
        localStorage.setItem('kisan_exact_location', resolvedExact);
      } else {
        localStorage.removeItem('kisan_exact_location');
      }
    } catch (e) {}
  };

  // 1-Tap Live GPS Location Detection (No Map, pure direct exact location)
  const handleDetectLiveGps = async () => {
    const hasBridgeGps = typeof window !== 'undefined' && window.AndroidBridge && typeof window.AndroidBridge.getNativeLocation === 'function';
    if (!hasBridgeGps && (typeof navigator === 'undefined' || !navigator.geolocation)) {
      notify.warning(isChhattisgarhi ? 'मोबाइल म GPS सुविधा नइये।' : 'डिवाइस में GPS सुविधा उपलब्ध नहीं है।');
      return;
    }
    setDetectingGps(true);
    notify.info(isChhattisgarhi ? '📡 GPS ले तीर के सटीक जगह अऊ मौसम केंद्र खोजे जावत हे...' : '📡 GPS द्वारा सटीक स्थान व मौसम केंद्र खोजा जा रहा है...');
    try {
      const res = await detectCurrentLocationDistrict(true);
      setDetectingGps(false);
      if (res && res.district) {
        const resolvedExact = res.exactLocation || res.district;
        handleDistrictChange(res.district, true, resolvedExact);
        notify.success(isChhattisgarhi ? `📍 लाइव जगह मिलिस: ${resolvedExact}` : `📍 लाइव स्थान प्राप्त: ${resolvedExact}`);
        speakText(isChhattisgarhi ? `अपन जगह ${resolvedExact} सेट होगे` : `आपके स्थान ${resolvedExact} का मौसम सेट हो गया`);
      }
    } catch {
      setDetectingGps(false);
      notify.warning(isChhattisgarhi ? 'GPS अनुमति नइ मिलिस। फोन के Location चालू करव।' : 'GPS अनुमति नहीं मिली। कृपया फोन की Location चालू करें।');
      speakText(isChhattisgarhi ? 'GPS अनुमति नइ मिलिस। फोन के लोकेशन चालू करव।' : 'GPS अनुमति नहीं मिली। कृपया लोकेशन चालू करें।');
    }
  };

  // Automatically detect user's current GPS location on app mount
  useEffect(() => {
    let isCancelled = false;
    detectCurrentLocationDistrict(false)
      .then((res) => {
        if (!isCancelled && res?.district) {
          const resolvedExact = res.exactLocation || res.district;
          setSelectedDistrict(res.district);
          setIsGpsLocation(true);
          setExactLocation(resolvedExact);
          try {
            localStorage.setItem('kisan_selected_district', res.district);
            localStorage.setItem('kisan_is_gps_location', 'true');
            localStorage.setItem('kisan_exact_location', resolvedExact);
          } catch (e) {}
        }
      })
      .catch((err) => {
        // Silent fallback - if GPS denied or timeout, preserve cached/fallback district
        console.log('[GPS Auto-detect] Geolocation fallback:', err?.message || err);
      });
    return () => {
      isCancelled = true;
    };
  }, []);

  // Pre-warm Render Free Tier Backend API in background on app mount (eliminates cold start lag)
  useEffect(() => {
    try {
      const apiUrl = appConfig.apiBaseUrl || 'https://kisan-saathi-api-4sdo.onrender.com/api';
      const rootUrl = apiUrl.replace(/\/api\/?$/, '');
      fetch(`${rootUrl}/health`, { mode: 'no-cors' }).catch(() => {});
    } catch (e) {}
  }, []);

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [isSpeakingActive, setIsSpeakingActive] = useState(false);
  const [isVoiceListening, setIsVoiceListening] = useState(false);
  const [openDeviceHub, setOpenDeviceHub] = useState(false);
  const [openFaqModal, setOpenFaqModal] = useState(false);
  const [openTokenModal, setOpenTokenModal] = useState(false);
  const [gpsMeasuredAcres, setGpsMeasuredAcres] = useState(null);
  const [directAnswerData, setDirectAnswerData] = useState(null);
  const [globalCheckingUpdate, setGlobalCheckingUpdate] = useState(false);

  const handleGlobalCheckUpdate = async () => {
    setGlobalCheckingUpdate(true);
    try {
      const info = await checkForAppUpdate(true);
      if (info && info.hasUpdate) {
        notify.success(`🎉 नया अपडेट उपलब्ध है: v${info.latestVersion}!`);
      } else {
        notify.info(`आप पहले से ही नवीनतम संस्करण (v${appConfig.appVersion}) चला रहे हैं।`);
      }
    } catch {
      notify.info(`वर्तमान संस्करण v${appConfig.appVersion} सक्रिय है।`);
    } finally {
      setGlobalCheckingUpdate(false);
    }
  };

  const portalMode = currentTab === 'admin' ? 'admin' : 'farmer';

  // Synchronize hash changes (e.g. legacy #admin) with dedicated route state
  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseRouteFromLocation(window.location);
      setCurrentTab(parsed.route);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const handleExitAdminPortal = () => {
    handleTabChange('home');
  };

  // Synchronize global speech state
  useEffect(() => {
    const unsubscribe = subscribeSpeechState((speaking) => {
      setIsSpeakingActive(speaking);
    });
    return () => unsubscribe();
  }, []);

  // Synchronize voice recognition listening state
  useEffect(() => {
    const unsubscribe = subscribeVoiceState(({ listening }) => {
      setIsVoiceListening(listening);
    });
    return () => unsubscribe();
  }, []);

  // Synchronize modal opening events to dedicated in-app routes
  useEffect(() => {
    const handleOpenModalEvent = (e) => {
      const target = e.detail?.modal;
      if (['faq', 'token', 'devices', 'khet', 'gps', 'motor', 'share'].includes(target)) {
        handleTabChange(target);
      } else if (target === 'soil' || target === 'soil-iot') {
        handleTabChange('soil-iot');
      }
    };
    window.addEventListener('kisan-open-modal', handleOpenModalEvent);
    return () => window.removeEventListener('kisan-open-modal', handleOpenModalEvent);
  }, [currentTab]);

  // Safe modal dismissal before voice navigation
  const closeAllActiveModals = () => {
    setDirectAnswerData(null);
    setOpenDeviceHub(false);
    setOpenFaqModal(false);
    setOpenTokenModal(false);
    if (typeof document !== 'undefined') {
      const openDialog = document.querySelector('.MuiDialog-root');
      if (openDialog) {
        const closeBtn =
          openDialog.querySelector('button[aria-label="close"]') ||
          openDialog.querySelector('button[aria-label="Close"]') ||
          openDialog.querySelector('button[data-action="close"]') ||
          openDialog.querySelector('button[data-testid="close"]') ||
          Array.from(openDialog.querySelectorAll('button')).find((b) =>
            /(?:बंद|रद्द|बाद में|cancel|close)/i.test(b.textContent || '') ||
            b.querySelector('svg[data-testid="CloseIcon"]')
          );
        if (closeBtn) {
          try { closeBtn.click(); } catch {}
        }
      }
    }
  };

  // Assemble rich live environmental context for Bhaira Kaka AI (Weather, Plot, Statutory)
  const getLiveKakaContext = (districtName) => {
    const dist = districtName || selectedDistrict || 'रायपुर';
    const cachedWeather = getCachedWeather(dist);

    let farmerPlot = null;
    const activeFarmer = getActiveFarmer();
    if (activeFarmer && activeFarmer.phone) {
      try {
        const raw = localStorage.getItem(`kisan_farmer_plots_${activeFarmer.phone}`);
        if (raw) {
          const plots = JSON.parse(raw);
          if (Array.isArray(plots) && plots.length > 0) {
            farmerPlot = plots[0];
          }
        }
      } catch {}
    }
    if (!farmerPlot) {
      try {
        const guestRaw = localStorage.getItem('kisan_guest_crop_plot');
        if (guestRaw) {
          farmerPlot = JSON.parse(guestRaw);
        }
      } catch {}
    }

    const statutory = {
      mspRate: 3100,
      quotaPerAcre: 21,
      bardanaTare: '580g',
    };

    return {
      district: dist,
      selectedDistrict: dist,
      weather: cachedWeather || null,
      farmerPlot,
      statutory,
    };
  };

  // Green pill FAB handler:
  // • If TTS is speaking → stop it
  // • If voice is listening → stop it
  // • Otherwise → start voice recognition and route on result with spoken audio feedback
  const handleVoiceFab = () => {
    if (isSpeakingActive) { stopSpeech(); return; }
    if (isVoiceListening) { stopVoiceRecognition(); return; }
    if (!isVoiceSupported()) {
      notify.warning('आपका browser आवाज़ पहचान support नहीं करता।');
      speakText(isChhattisgarhi ? 'फोन म आवाज़ पहचान सुविधा नई हे।' : 'फोन में आवाज़ पहचान की सुविधा उपलब्ध नहीं है।');
      return;
    }

    startVoiceRecognition(
      async (transcript, route) => {
        const {
          queryKakaBrain,
          detectDistrictFromText,
          queryKakaAiExpert,
          extractAcreage,
        } = await loadKakaBrain();

        if (!transcript || transcript.trim().length < 2) {
          const cachedWeather = getCachedWeather(selectedDistrict);
          const brain = queryKakaBrain('', isChhattisgarhi, {
            weather: cachedWeather,
            selectedDistrict,
          });
          if (brain.directAnswer) {
            setDirectAnswerData(brain.directAnswer);
            speakText(isChhattisgarhi ? brain.textCg : brain.textHi);
          }
          return;
        }

        // In-Modal Action 1: Close active modal
        if (route?.type === 'modal_action' && route?.action === 'close') {
          closeAllActiveModals();
          notify.info(isChhattisgarhi ? 'डायलॉग बंद होगे' : 'डायलॉग बंद किया गया');
          speakText(isChhattisgarhi ? route.spokenCg : route.spokenHi);
          return;
        }

        // In-Modal Action 2: Save / Submit active modal form
        if (route?.type === 'modal_action' && route?.action === 'save') {
          const openDialog = document.querySelector('.MuiDialog-root');
          if (openDialog) {
            const submitBtn =
              openDialog.querySelector('button[type="submit"]') ||
              Array.from(openDialog.querySelectorAll('button')).find((b) =>
                /सहेजें|सबमिट|save|submit|जोड़ें/i.test(b.textContent || '')
              );
            if (submitBtn) {
              submitBtn.click();
              notify.success(isChhattisgarhi ? '💾 सहेजे के आदेश पूरा होगे' : '💾 जानकारी सहेज दी गई');
              speakText(isChhattisgarhi ? route.spokenCg : route.spokenHi);
              return;
            }
          }
        }

        // Always query Bhaira Kaka AI Brain first for deep agricultural intelligence & direct answers
        const spokenDist = detectDistrictFromText(transcript);
        const effectiveDist = spokenDist || selectedDistrict;
        if (spokenDist && spokenDist !== selectedDistrict) {
          fetchLiveWeather(spokenDist).catch(() => {});
        }
        const liveContext = getLiveKakaContext(effectiveDist);
        const brain = queryKakaBrain(transcript, isChhattisgarhi, liveContext);

        // In-Modal Action 3: Acreage fill inside active modal if open AND query is purely specifying acreage
        const isPureAcreageSpoken = /^(?:मेरा\s*)?(?:खेत\s*)?(?:\d+(?:\.\d+)?|एक|दो|तीन|चार|पांच|छह|सात|आठ|नौ|दस|डेढ़|ढाई|सवा दो|पौने दो|साढ़े तीन|साढ़े चार|आधा)\s*(?:एकड़|एकड|acre|एकर)(?:\s*(?:है|हे|का|के|रकबा|खेत|डालो|सेट|करो))?$/i.test((transcript || '').trim());
        const acreVal = brain.extractedAcre || extractAcreage(transcript);
        const openDialog = document.querySelector('.MuiDialog-root');
        if (acreVal && openDialog && isPureAcreageSpoken && brain.directAnswer?.intent !== 'CROP_CULTIVATION' && brain.directAnswer?.intent !== 'FERTILIZER') {
          const acreInput =
            openDialog.querySelector('input[name*="acre" i]') ||
            openDialog.querySelector('input[id*="acre" i]') ||
            openDialog.querySelector('input[placeholder*="एकड़" i]') ||
            openDialog.querySelector('input[placeholder*="रकबा" i]') ||
            openDialog.querySelector('input[aria-label*="एकड़" i]') ||
            openDialog.querySelector('input[data-field="acre"]');
          if (acreInput) {
            const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (nativeSetter) {
              nativeSetter.call(acreInput, acreVal);
              acreInput.dispatchEvent(new Event('input', { bubbles: true }));
              acreInput.dispatchEvent(new Event('change', { bubbles: true }));
              notify.success(isChhattisgarhi ? `🌾 ${acreVal} एकड़ सेट होगे` : `🌾 ${acreVal} एकड़ सेट हो गया`);
              speakText(isChhattisgarhi ? `हव बेटा, ${acreVal} एकड़ सेट कर देगेंव!` : `जी भैया, ${acreVal} एकड़ सेट कर दिया गया है।`);
              return;
            }
          }
        }

        // 🌟 REVOLUTIONARY DIRECT ANSWER PRESENTATION: Zero UI Chhakar / Zero Navigation Shock!
        // When Bhaira Kaka generates a Direct Answer, present it immediately in the BottomSheet
        // without navigating away from the farmer's active screen!
        if (brain.directAnswer) {
          // 🌾 OMNI-ACTIVE GEMINI AI AGRICULTURAL EXPERT INTEGRATION:
          // Whenever a query asks about non-static crops, unknown diseases, animal husbandry, horticulture,
          // or needs scientific expert consultation, proactively consult Google Gemini AI Agricultural Expert!
          const needsAiConsultation =
            brain.needsAiExpert ||
            brain.directAnswer.needsAiExpert ||
            brain.directAnswer.intent === 'AI_EXPERT_QUERY' ||
            brain.directAnswer.intent === 'UNKNOWN_TOPIC' ||
            brain.directAnswer.intent === 'NOT_UNDERSTOOD' ||
            brain.directAnswer.intent === 'DOCTOR' ||
            brain.directAnswer.intent === 'CULTIVATION';

          if (needsAiConsultation) {
            setDirectAnswerData({
              ...brain.directAnswer,
              isLoadingAiExpert: true,
              headline: isChhattisgarhi ? '🌾 मितान सोचत हे... कृषि सलाह' : '🌾 मितान सोच रहे हैं... कृषि सलाह',
              headlineCg: '🌾 मितान सोचत हे... कृषि सलाह',
              advisoryText: 'आपके सवाल का सटीक उत्तर तैयार किया जा रहा है...',
              advisoryTextCg: 'तोर सवाल के समाधान खोजे जावत हे, बस दू सेकंड धीरज धरव...',
            });

            // Speak reassuring interim wait phrase immediately so farmer knows Mitan is consulting research!
            const waitSpoken = isChhattisgarhi
              ? (brain.directAnswer.spokenCg || brain.textCg || 'मितान सलाह खोजत हे संगी, बस दू सेकंड धीरज धरव...')
              : (brain.directAnswer.spokenHi || brain.textHi || 'मितान सलाह निकाल रहे हैं भैया, बस दो सेकंड रुकिए...');
            if (waitSpoken) speakText(waitSpoken);

            queryKakaAiExpert(transcript, isChhattisgarhi, liveContext)
              .then((aiResult) => {
                if (aiResult) {
                  const resolvedAnswer = {
                    ...aiResult,
                    queryEcho: transcript,
                    isLoadingAiExpert: false,
                  };
                  setDirectAnswerData(resolvedAnswer);
                  const spoken = isChhattisgarhi
                    ? (resolvedAnswer.spokenCg || resolvedAnswer.textCg || resolvedAnswer.textHi)
                    : (resolvedAnswer.spokenHi || resolvedAnswer.textHi || resolvedAnswer.textCg);
                  if (spoken) speakText(spoken);
                  notify.success(
                    isChhattisgarhi
                      ? `🌾 मितान: ${resolvedAnswer.headlineCg || resolvedAnswer.headline}`
                      : `🌾 मितान: ${resolvedAnswer.headline || resolvedAnswer.headlineCg}`
                  );
                } else {
                  setDirectAnswerData({ ...brain.directAnswer, isLoadingAiExpert: false });
                  const spoken = isChhattisgarhi
                    ? (brain.directAnswer.spokenCg || brain.textCg)
                    : (brain.directAnswer.spokenHi || brain.textHi);
                  if (spoken) speakText(spoken);
                }
              })
              .catch(() => {
                setDirectAnswerData({ ...brain.directAnswer, isLoadingAiExpert: false });
                const spoken = isChhattisgarhi
                  ? (brain.directAnswer.spokenCg || brain.textCg)
                  : (brain.directAnswer.spokenHi || brain.textHi);
                if (spoken) speakText(spoken);
              });

            return;
          }

          setDirectAnswerData(brain.directAnswer);
          const spokenResponse = isChhattisgarhi
            ? (brain.directAnswer.spokenCg || brain.textCg || route?.spokenCg)
            : (brain.directAnswer.spokenHi || brain.textHi || route?.spokenHi);
          if (spokenResponse) {
            speakText(spokenResponse);
          }
          notify.success(
            isChhattisgarhi
              ? `🌾 मितान: ${brain.directAnswer.headlineCg || brain.directAnswer.headline}`
              : `🌾 मितान: ${brain.directAnswer.headline || brain.directAnswer.headlineCg}`
          );

          // Dispatch background action so downstream components update their internal calculations
          if (brain.action) {
            window.dispatchEvent(new CustomEvent('kisan_kaka_action', { detail: brain.action }));
          }
          return; // Stay on the current screen! No unsolicited navigation!
        }

        // Determine destination route (from brain or keyword route for pure navigation)
        const targetRoute = brain.route || route;
        const spokenResponse = isChhattisgarhi
          ? (brain.textCg || route?.spokenCg)
          : (brain.textHi || route?.spokenHi);

        // 1. Spoken Audio: Speak the direct concrete answer immediately!
        if (spokenResponse) {
          speakText(spokenResponse);
        }

        // 2. Visual Notification Toast
        if (targetRoute) {
          notify.success(isChhattisgarhi ? `🌾 मितान: ${brain.textCg || route?.spokenCg}` : `🌾 मितान: ${brain.textHi || route?.spokenHi}`);
        } else {
          notify.info(isChhattisgarhi ? `🌾 मितान: ${brain.textCg}` : `🌾 मितान: ${brain.textHi}`);
        }

        // 3. Seamless Navigation to Target Screen
        if (targetRoute) {
          closeAllActiveModals();
          if (targetRoute.type === 'tab') {
            handleTabChange(targetRoute.target);
          } else if (['faq', 'token', 'devices', 'settings', 'admin', 'motor', 'khet', 'gps', 'soil-iot', 'share'].includes(targetRoute.target)) {
            handleTabChange(targetRoute.target);
          }
        }

        // 4. Dispatch Agentic Action Event (Immediate + 300ms post-render for component spotlight & auto-calculation)
        if (brain.action) {
          if (brain.action.type === 'OPEN_FAQ') {
            handleTabChange('faq');
          }
          window.dispatchEvent(new CustomEvent('kisan_kaka_action', { detail: brain.action }));
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('kisan_kaka_action', { detail: brain.action }));
          }, 300);
        }
      },
      (errMsg, errCode) => {
        notify.warning(errMsg);
        if (errCode === 'not-allowed') {
          speakText(
            isChhattisgarhi
              ? 'मोबाइल के माइक बंद हे संगी! सेटिंग म जाके माइक चालू करव।'
              : 'मोबाइल का माइक बंद है भैया! ब्राउज़र सेटिंग में जाकर माइक चालू करें।'
          );
          setDirectAnswerData({
            intent: 'MIC_DENIED',
            icon: '🎤',
            headline: 'माइक की अनुमति बंद है',
            headlineCg: 'माइक के अनुमति बंद हे',
            queryEcho: 'माइक बंद',
            cards: [
              { icon: '🔒', label: 'माइक स्थिति', value: 'अनुमति नहीं मिली', sub: 'ब्राउज़र सेटिंग से चालू करें', bg: '#fef2f2', border: '#fecaca', color: '#991b1b' },
              { icon: '👆', label: 'सुझाव', value: 'नीचे छूकर देखें', sub: 'बिना बोले जानकारी पाएं', bg: '#eff6ff', border: '#bfdbfe', color: '#1d4ed8' },
            ],
            advisoryText: 'ब्राउज़र ने माइक का उपयोग रोक दिया है। आप नीचे दिए गए सुझावों को छूकर भी जानकारी देख सकते हैं:',
            advisoryTextCg: 'माइक बंद हे संगी। नीचे दिए सुझाव ला छू के भी जानकारी देख सकथव:',
            whatsappShareText: '',
            needsClarification: true,
            missingSlot: 'topic',
            slotSuggestions: ['धान ₹3,100 भाव', 'खाद हिसाब', 'टमाटर मंडी भाव', 'आज का मौसम'],
            deepLink: null,
          });
        } else if (errCode === 'network') {
          speakText(
            isChhattisgarhi
              ? 'इंटरनेट धीमा चलत हे संगी, थोड़ा धीरज धरव।'
              : 'इंटरनेट धीमा चल रहा है भैया, थोड़ा धीरज रखें।'
          );
        } else if (errCode === 'no-speech' || errCode === 'timeout') {
          speakText(
            isChhattisgarhi
              ? 'कछु आवाज सुनाई नइ परिस संगी। माइक दबाके फेर बोलव।'
              : 'कोई आवाज़ सुनाई नहीं दी भैया। माइक दबाकर दोबारा बोलें।'
          );
          setDirectAnswerData({
            intent: 'NO_SPEECH',
            icon: '👂🏻',
            headline: 'आवाज़ सुनाई नहीं दी',
            headlineCg: 'आवाज सुनाई नइ परिस',
            queryEcho: '...',
            cards: [
              { icon: '🎙️', label: 'माइक स्थिति', value: 'आवाज़ नहीं आई', sub: 'शांत जगह पर बोलें', bg: '#fef2f2', border: '#fecaca', color: '#991b1b' },
              { icon: '💡', label: 'सुझाव', value: 'साफ शब्द बोलें', sub: 'जैसे— धान भाव या खाद', bg: '#eff6ff', border: '#bfdbfe', color: '#1d4ed8' },
            ],
            advisoryText: 'माइक ने कोई आवाज़ नहीं पकड़ी। कृपया नीचे बटन दबाकर दोबारा बोलें या सुझाव छुएं:',
            advisoryTextCg: 'माइक म कोनो आवाज नइ आइस। नीचे बटन दबाके फेर बोलव या सुझाव चुनव:',
            whatsappShareText: '',
            needsClarification: true,
            missingSlot: 'topic',
            slotSuggestions: ['धान ₹3,100 भाव', 'खाद हिसाब', 'टमाटर मंडी भाव', 'आज का मौसम'],
            deepLink: null,
          });
        }
      }
    );
  };

  // Handle suggestion chip tap inside KakaDirectAnswerSheet (Multi-turn slot filling)
  const handleDirectAnswerSuggestion = async (suggestionText) => {
    if (!suggestionText) return;
    const {
      queryKakaBrain,
      detectDistrictFromText,
      queryKakaAiExpert,
    } = await loadKakaBrain();
    const spokenDist = detectDistrictFromText(suggestionText);
    const effectiveDist = spokenDist || selectedDistrict;
    if (spokenDist && spokenDist !== selectedDistrict) {
      fetchLiveWeather(spokenDist).catch(() => {});
    }
    const liveContext = getLiveKakaContext(effectiveDist);
    const brain = queryKakaBrain(suggestionText, isChhattisgarhi, liveContext);

    if (brain.directAnswer) {
      const needsAiConsultation =
        brain.needsAiExpert ||
        brain.directAnswer.needsAiExpert ||
        brain.directAnswer.intent === 'AI_EXPERT_QUERY' ||
        brain.directAnswer.intent === 'UNKNOWN_TOPIC' ||
        brain.directAnswer.intent === 'NOT_UNDERSTOOD' ||
        brain.directAnswer.intent === 'DOCTOR' ||
        brain.directAnswer.intent === 'CULTIVATION';

      if (needsAiConsultation) {
        setDirectAnswerData({
          ...brain.directAnswer,
          isLoadingAiExpert: true,
          headline: isChhattisgarhi ? '🌾 मितान सोचत हे... कृषि सलाह' : '🌾 मितान सोच रहे हैं... कृषि सलाह',
          headlineCg: '🌾 मितान सोचत हे... कृषि सलाह',
          advisoryText: 'आपके सवाल का सटीक उत्तर तैयार किया जा रहा है...',
          advisoryTextCg: 'तोर सवाल के समाधान खोजे जावत हे, बस दू सेकंड धीरज धरव...',
        });

        // Speak reassuring interim wait phrase immediately
        const waitSpoken = isChhattisgarhi
          ? (brain.directAnswer.spokenCg || brain.textCg || 'मितान सलाह खोजत हे संगी, बस दू सेकंड धीरज धरव...')
          : (brain.directAnswer.spokenHi || brain.textHi || 'मितान सलाह निकाल रहे हैं भैया, बस दो सेकंड रुकिए...');
        if (waitSpoken) speakText(waitSpoken);

        queryKakaAiExpert(suggestionText, isChhattisgarhi, liveContext)
          .then((aiResult) => {
            if (aiResult) {
              const resolvedAnswer = {
                ...aiResult,
                queryEcho: suggestionText,
                isLoadingAiExpert: false,
              };
              setDirectAnswerData(resolvedAnswer);
              const spoken = isChhattisgarhi
                ? (resolvedAnswer.spokenCg || resolvedAnswer.textCg || resolvedAnswer.textHi)
                : (resolvedAnswer.spokenHi || resolvedAnswer.textHi || resolvedAnswer.textCg);
              if (spoken) speakText(spoken);
              notify.success(
                isChhattisgarhi
                  ? `👴🏻 काका: ${resolvedAnswer.headlineCg || resolvedAnswer.headline}`
                  : `👴🏻 काका: ${resolvedAnswer.headline || resolvedAnswer.headlineCg}`
              );
            } else {
              setDirectAnswerData({ ...brain.directAnswer, isLoadingAiExpert: false });
              const spoken = isChhattisgarhi
                ? (brain.directAnswer.spokenCg || brain.textCg)
                : (brain.directAnswer.spokenHi || brain.textHi);
              if (spoken) speakText(spoken);
            }
          })
          .catch(() => {
            setDirectAnswerData({ ...brain.directAnswer, isLoadingAiExpert: false });
            const spoken = isChhattisgarhi
              ? (brain.directAnswer.spokenCg || brain.textCg)
              : (brain.directAnswer.spokenHi || brain.textHi);
            if (spoken) speakText(spoken);
          });
        return;
      }

      setDirectAnswerData(brain.directAnswer);
      const spokenResponse = isChhattisgarhi
        ? (brain.directAnswer.spokenCg || brain.textCg)
        : (brain.directAnswer.spokenHi || brain.textHi);
      if (spokenResponse) {
        speakText(spokenResponse);
      }
      notify.success(
        isChhattisgarhi
          ? `🌾 मितान: ${brain.directAnswer.headlineCg || brain.directAnswer.headline}`
          : `🌾 मितान: ${brain.directAnswer.headline || brain.directAnswer.headlineCg}`
      );
    } else if (brain.route) {
      setDirectAnswerData(null);
      closeAllActiveModals();
      if (brain.route.type === 'tab' || ['faq', 'token', 'devices', 'settings', 'admin'].includes(brain.route.target)) {
        handleTabChange(brain.route.target);
      }
    }

    if (brain.action) {
      window.dispatchEvent(new CustomEvent('kisan_kaka_action', { detail: brain.action }));
    }
  };

  // Handle explicit deep link tap if farmer explicitly wants full table/tab
  const handleDirectAnswerDeepLink = (deepLink) => {
    setDirectAnswerData(null);
    if (!deepLink) return;
    closeAllActiveModals();
    if (deepLink.tab) {
      handleTabChange(deepLink.tab, { subTab: deepLink.subTab });
    } else if (['faq', 'token', 'devices', 'settings', 'admin', 'motor', 'khet', 'gps', 'soil-iot', 'share'].includes(deepLink.modal)) {
      handleTabChange(deepLink.modal);
    }
  };

  // Read URL route/query param on mount and normalize unknown fallback paths to /
  useEffect(() => {
    const parsed = parseRouteFromLocation(window.location);
    setCurrentTab(parsed.route);
    if (parsed.isFallback) {
      syncBrowserHistory('home', { replace: true });
    }
  }, []);

  // Listen for PWA beforeinstallprompt event (suppressed if already installed, in standalone PWA/TWA/APK, or dismissed)
  useEffect(() => {
    // If already installed or dismissed by farmer, never show the banner
    if (isAppAlreadyInstalled() || isInstallBannerDismissed()) {
      setShowInstallBanner(false);
      return;
    }

    // Modern Chrome API: check if related PWA or native app is already installed on device
    if (typeof navigator !== 'undefined' && 'getInstalledRelatedApps' in navigator) {
      navigator.getInstalledRelatedApps().then((relatedApps) => {
        if (relatedApps && relatedApps.length > 0) {
          recordAppInstalled();
          setShowInstallBanner(false);
        }
      }).catch(() => {});
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!isAppAlreadyInstalled() && !isInstallBannerDismissed()) {
        setShowInstallBanner(true);
      }
    };

    const handleAppInstalled = () => {
      recordAppInstalled();
      setDeferredPrompt(null);
      setShowInstallBanner(false);
      notify.success(isChhattisgarhi ? '🎉 किसान साथी ऐप इंस्टॉल होगे!' : '🎉 किसान साथी ऐप सफलतापूर्वक इंस्टॉल हो गया!');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [isChhattisgarhi]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        recordAppInstalled();
        setShowInstallBanner(false);
      }
      setDeferredPrompt(null);
    } else {
      notify.info('ऐप इंस्टॉल करने के लिए ब्राउज़र के 3 बिंदुओं (Menu) पर दबाकर "Add to Home screen" चुनें।');
    }
  };

  const handleDismissInstallBanner = () => {
    dismissInstallBanner();
    setShowInstallBanner(false);
  };

  // Synchronize native Android APK navigation state with Capacitor hardware back button
  useEffect(() => {
    setNativeNavContext({
      currentTab,
      onNavigateHome: (tab) => handleTabChange(tab)
    });
  }, [currentTab]);

  // Hardware back button & modal stack unwinding for Android TWA / PWA / Native
  useEffect(() => {
    const handlePopState = (e) => {
      stopSpeech(); // Stop any active speech on back navigation

      // 1) First check if an open MUI Dialog/Modal is active (safe stack unwinding)
      const openDialog = document.querySelector('.MuiDialog-root');
      if (openDialog) {
        const closeBtn =
          openDialog.querySelector('button[aria-label="close"]') ||
          openDialog.querySelector('button[aria-label="Close"]') ||
          openDialog.querySelector('button[data-action="close"]') ||
          openDialog.querySelector('button[data-testid="close"]') ||
          Array.from(openDialog.querySelectorAll('button')).find((b) =>
            /(?:बंद|रद्द|बाद में|cancel|close)/i.test(b.textContent || '') ||
            b.querySelector('svg[data-testid="CloseIcon"]')
          );

        if (closeBtn) {
          closeBtn.click();
          // Restore current route entry in browser history so next back press returns cleanly
          try {
            window.history.pushState({ tab: currentTab, route: currentTab }, '', buildRouteUrl(currentTab));
          } catch (err) {}
          return;
        }

        // Fallback: Dispatch Escape keydown to trigger MUI Dialog onClose
        const escEvent = new KeyboardEvent('keydown', {
          key: 'Escape',
          code: 'Escape',
          keyCode: 27,
          bubbles: true,
          cancelable: true
        });
        document.dispatchEvent(escEvent);

        // Also trigger backdrop click if dialog supports backdrop dismissal
        const backdrop = openDialog.querySelector('.MuiBackdrop-root');
        if (backdrop) {
          backdrop.click();
        }

        try {
          window.history.pushState({ tab: currentTab, route: currentTab }, '', buildRouteUrl(currentTab));
        } catch (err) {}
        return;
      }

      // 2) Return smoothly to home or target route based on state / URL
      const stateRoute = e.state?.route || e.state?.tab;
      if (stateRoute) {
        setCurrentTab(normalizeRouteId(stateRoute));
      } else {
        const parsed = parseRouteFromLocation(window.location);
        setCurrentTab(parsed.route);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentTab]);

  const handleTabChange = (newTab, options = {}) => {
    stopSpeech(); // Stop any active speech when switching routes
    const normalizedTab = normalizeRouteId(newTab);

    if (normalizedTab !== currentTab || options?.subTab) {
      syncBrowserHistory(normalizedTab, {
        replace: false,
        subTab: options?.subTab || null,
      });
      setCurrentTab(normalizedTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (portalMode === 'admin') {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Suspense fallback={<TabLoadingFallback />}>
          <AdminPortal onExit={handleExitAdminPortal} />
        </Suspense>
        <GlobalNotification />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalNotification />
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: '#f8faf6' }}>
        {/* Top Header (Adaptive Desktop Nav & Mobile Header) */}
        <Header
          selectedDistrict={selectedDistrict}
          exactLocation={exactLocation}
          isGpsLocation={isGpsLocation}
          detectingGps={detectingGps}
          onDetectLiveGps={handleDetectLiveGps}
          currentTab={currentTab}
          onNavigate={handleTabChange}
          onOpenDeviceHub={() => handleTabChange('devices')}
        />

        {/* PWA Install Banner (Hidden if already installed, in standalone mode, or dismissed) */}
        {showInstallBanner && !isAppAlreadyInstalled() && !isInstallBannerDismissed() && (
          <InstallPrompt
            onInstall={handleInstallClick}
            onDismiss={handleDismissInstallBanner}
          />
        )}

        {/* Responsive Content Container: Mobile edge-to-edge with padding, Desktop spacious max-width */}
        <Box
          component="main"
          sx={{
            flex: 1,
            width: '100%',
            maxWidth: '1536px',
            mx: 'auto',
            px: { xs: 1.25, sm: 2.5, md: 3.5, lg: 4, xl: 5 },
            py: { xs: 1.5, sm: 2.5, md: 3 },
            pb: { xs: '84px', md: '36px' }
          }}
        >
          <ErrorBoundary key={currentTab} onReset={() => handleTabChange('home')}>
            <Suspense fallback={<TabLoadingFallback />}>
              {currentTab === 'home' && (
                <HomeTab
                  onNavigate={handleTabChange}
                  selectedDistrict={selectedDistrict}
                  exactLocation={exactLocation}
                  isGpsLocation={isGpsLocation}
                  onDistrictChange={handleDistrictChange}
                />
              )}
              {currentTab === 'doctor' && <CropDoctorTab selectedDistrict={selectedDistrict} />}
              {currentTab === 'schemes' && <CalculatorSchemesTab selectedDistrict={selectedDistrict} />}
              {currentTab === 'mandi' && <MandiTab selectedDistrict={selectedDistrict} />}
              {currentTab === 'chaupal' && <ChaupalTab selectedDistrict={selectedDistrict} />}
              {currentTab === 'settings' && (
                <SettingsTab
                  selectedDistrict={selectedDistrict}
                  exactLocation={exactLocation}
                  onDistrictChange={handleDistrictChange}
                  isGpsLocation={isGpsLocation}
                  onNavigate={handleTabChange}
                />
              )}
              {currentTab === 'faq' && (
                <FaqModal inline open onClose={() => handleTabChange('home')} />
              )}
              {currentTab === 'token' && (
                <TokenGuideModal inline open onClose={() => handleTabChange('home')} />
              )}
              {currentTab === 'devices' && (
                <DeviceHubModal
                  inline
                  open
                  onClose={() => handleTabChange('home')}
                  onOpenGpsTracker={() => handleTabChange('gps')}
                  onOpenSoilIot={() => handleTabChange('soil-iot')}
                  onOpenMotorModal={() => handleTabChange('motor')}
                  onApplySoilToCalc={() => handleTabChange('schemes')}
                />
              )}
              {currentTab === 'khet' && (
                <MeraKhetModal
                  inline
                  open
                  onClose={() => {
                    setGpsMeasuredAcres(null);
                    handleTabChange('home');
                  }}
                  selectedDistrict={selectedDistrict}
                  weatherContext={getCachedWeather(selectedDistrict)}
                  initialMeasuredAcres={gpsMeasuredAcres}
                />
              )}
              {currentTab === 'gps' && (
                <FieldGpsTrackerModal
                  inline
                  open
                  onClose={() => handleTabChange('home')}
                  onSaveArea={(acres) => {
                    setGpsMeasuredAcres(acres);
                    handleTabChange('khet');
                  }}
                />
              )}
              {currentTab === 'soil-iot' && (
                <SoilIotSensorModal
                  inline
                  open
                  onClose={() => handleTabChange('home')}
                  onApplyToCalculator={() => handleTabChange('schemes')}
                />
              )}
              {currentTab === 'motor' && (
                <MotorControllerModal
                  inline
                  open
                  onClose={() => handleTabChange('home')}
                  weatherContext={getCachedWeather(selectedDistrict)}
                />
              )}
              {currentTab === 'share' && (
                <ShareModal
                  inline
                  open
                  onClose={() => handleTabChange('home')}
                />
              )}
              {['privacy', 'terms', 'disclaimer', 'about', 'contact'].includes(currentTab) && (
                <LegalInfoPage
                  page={currentTab}
                  onNavigate={handleTabChange}
                  onClose={() => handleTabChange('home')}
                />
              )}
            </Suspense>
          </ErrorBoundary>

          {/* Mobile Farmer Informational Footer Card (Visible only on xs and sm) */}
          <Box
            component="footer"
            sx={{
              display: { xs: 'block', md: 'none' },
              mt: 3,
              mb: 1.5,
              p: 2,
              borderRadius: 3,
              bgcolor: '#ffffff',
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
              textAlign: 'center'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 0.8 }}>
              <Box
                component="img"
                src={`/icons/kisan-icon-512.webp?v=${appConfig.appVersion}`}
                onError={(e) => { e.currentTarget.src = `/icons/kisan-icon.svg?v=${appConfig.appVersion}`; }}
                alt={appConfig.appName}
                width="28"
                height="28"
                sx={{ width: 28, height: 28, borderRadius: 1.5 }}
              />
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1b5e20', fontSize: '0.88rem' }}>
                {appConfig.appName} • {isChhattisgarhi ? 'फसल ले लेके बिक्री तक संगवारी' : appConfig.appTagline}
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.74rem', display: 'block', mb: 0.8 }}>
              {isChhattisgarhi
                ? 'छत्तीसगढ़ के किसान मन के अपन भरोसेमंद डिजिटल साथी'
                : `${appConfig.stateName} के किसानों का भरोसेमंद डिजिटल मंच`}
            </Typography>

            {/* User Reference Image 1: Compact Dark Capsule Pill */}
            <Box sx={{ display: 'flex', justifyContent: 'center', my: 1 }}>
              <Box
                onClick={handleGlobalCheckUpdate}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1.2,
                  bgcolor: '#1c1917',
                  border: '1.2px solid #3f3f46',
                  borderRadius: '9999px',
                  px: 2,
                  py: 0.55,
                  cursor: 'pointer',
                  color: '#ffffff',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                  '&:hover': { bgcolor: '#27272a', borderColor: '#71717a' }
                }}
              >
                <PublicIcon sx={{ fontSize: 17, color: '#38bdf8' }} />
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: '#ffffff' }}>
                  v{appConfig.appVersion}
                </Typography>
                <SyncIcon
                  sx={{
                    fontSize: 15,
                    color: '#f59e0b',
                    animation: globalCheckingUpdate ? 'spin 1s linear infinite' : 'none',
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' }
                    }
                  }}
                />
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#ffffff' }}>
                  {globalCheckingUpdate
                    ? (isChhattisgarhi ? 'जांचत हन...' : 'जांच...')
                    : (isChhattisgarhi ? 'अपडेट जांचव' : 'अपडेट जांचें')}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<HelpOutlineIcon sx={{ fontSize: 16 }} />}
                onClick={() => handleTabChange('faq')}
                sx={{
                  color: '#1b5e20',
                  borderColor: '#a7f3d0',
                  bgcolor: '#f0fdf4',
                  fontWeight: 800,
                  fontSize: '0.74rem',
                  borderRadius: '9999px',
                  py: 0.35,
                  px: 1.5,
                  textTransform: 'none',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  '&:hover': { bgcolor: '#dcfce7', borderColor: '#16a34a' }
                }}
              >
                {isChhattisgarhi ? '❓ जरूरी सवाल-जवाब (मितान ले पूछव)' : '❓ अक्सर पूछे जाने वाले सवाल (FAQs)'}
              </Button>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap', pt: 0.8, borderTop: '1px dashed #e2e8f0' }}>
              <Typography
                component="a"
                href={`tel:${appConfig.helpline?.phone || '18001801551'}`}
                variant="caption"
                sx={{ color: '#1b5e20', fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 0.5 }}
              >
                📞 {isChhattisgarhi ? 'खेती सलाह (किसान कॉल सेंटर):' : 'कृषि सलाह (किसान कॉल सेंटर):'} {appConfig.helpline?.phone || '1800-180-1551'}
              </Typography>
              <Typography
                component="a"
                href={`mailto:${appConfig.supportEmail || 'support@init65.co.in'}`}
                variant="caption"
                sx={{ color: '#0284c7', fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 0.5 }}
              >
                ✉️ {isChhattisgarhi ? 'ऐप सहायता:' : 'ऐप तकनीकी सहायता:'} {appConfig.supportEmail || 'support@init65.co.in'}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {isChhattisgarhi ? '🔒 100% सुरक्षित • बिना नेट के भी चलही' : '🔒 100% सुरक्षित • ऑफलाइन सुलभ'}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.4, flexWrap: 'wrap', mt: 1, pt: 0.8, borderTop: '1px dashed #e2e8f0' }}>
              {[
                { id: 'privacy', path: '/privacy', label: isChhattisgarhi ? 'गोपनीयता नीति' : 'गोपनीयता नीति' },
                { id: 'terms', path: '/terms', label: isChhattisgarhi ? 'नियम व शर्त' : 'नियम व शर्तें' },
                { id: 'disclaimer', path: '/disclaimer', label: 'अस्वीकरण' },
                { id: 'about', path: '/about', label: isChhattisgarhi ? 'हमर बारे म' : 'हमारे बारे में' },
                { id: 'contact', path: '/contact', label: isChhattisgarhi ? 'संपर्क करव' : 'संपर्क करें' },
              ].map((link) => (
                <Typography
                  key={link.id}
                  component="a"
                  href={link.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleTabChange(link.id);
                  }}
                  variant="caption"
                  sx={{ color: '#475569', fontWeight: 700, fontSize: '0.7rem', textDecoration: 'none', '&:hover': { color: '#1b5e20', textDecoration: 'underline' } }}
                >
                  {link.label}
                </Typography>
              ))}
            </Box>
          </Box>
        </Box>

        {/* Desktop Agricultural Portal Footer (Visible on md and above) */}
        <Box
          component="footer"
          sx={{
            display: { xs: 'none', md: 'block' },
            bgcolor: '#ffffff',
            borderTop: '1px solid #e2e8f0',
            mt: 'auto',
            pt: 4,
            pb: 3,
            px: { md: 4, lg: 6 }
          }}
        >
          <Box sx={{ maxWidth: '1536px', mx: 'auto' }}>
            {/* 3-Column Structured Layout */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { md: '1.25fr 1.15fr 1fr' },
                gap: 4,
                mb: 3
              }}
            >
              {/* Column 1: Branding & State Agriculture Identity */}
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                  <Box
                    component="img"
                    src={`/icons/kisan-icon-512.webp?v=${appConfig.appVersion}`}
                    onError={(e) => { e.currentTarget.src = `/icons/kisan-icon.svg?v=${appConfig.appVersion}`; }}
                    alt={appConfig.appName}
                    width="44"
                    height="44"
                    sx={{ width: 44, height: 44, borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
                  />
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#1b5e20', fontSize: '1.15rem', lineHeight: 1.2 }}>
                      {appConfig.appName}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#15803d', fontWeight: 700, fontSize: '0.78rem' }}>
                      {appConfig.appTagline}
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="body2" sx={{ color: '#475569', fontSize: '0.82rem', lineHeight: 1.6, mb: 1.5 }}>
                  {isChhattisgarhi
                    ? 'छत्तीसगढ़ के किसान संगी मन बर बुआई ले पहिली माटी जांच, संतुलित खाद पोषण, फसल रोग के इलाज ले लेके ₹3,100/क्विंटल धान खरीदी अऊ मंडी म बेचे तक के पूरा डिजिटल समाधान।'
                    : `${appConfig.stateName} के किसान भाइयों के लिए बुआई पूर्व मिट्टी परीक्षण, संतुलित NPK पोषण, फसल रोग निदान से लेकर ₹3,100/क्विंटल धान उपार्जन एवं मंडी बिक्री तक का संपूर्ण डिजिटल समाधान।`}
                </Typography>
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, bgcolor: '#f0fdf4', border: '1px solid #bbf7d0', px: 1.2, py: 0.4, borderRadius: 2 }}>
                  <Typography variant="caption" sx={{ color: '#166534', fontWeight: 800, fontSize: '0.74rem' }}>
                    🌿 संस्करण v{appConfig.appVersion} • {isChhattisgarhi ? 'बिना नेट के भी चलही' : 'ऑफ़लाइन सुलभ'}
                  </Typography>
                </Box>
              </Box>

              {/* Column 2: Government Crop Advisory vs App Technical Support */}
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '0.88rem', mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                  📞 {isChhattisgarhi ? 'हेल्पलाइन अऊ ऐप सहायता' : 'आधिकारिक हेल्पलाइन व ऐप सहायता'}
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <PhoneInTalkIcon sx={{ fontSize: 18, color: '#16a34a', mt: 0.2 }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: '#166534', fontWeight: 800, fontSize: '0.8rem', display: 'block' }}>
                        {isChhattisgarhi ? 'सरकारी किसान कॉल सेंटर (कृषि विभाग):' : 'सरकारी किसान कॉल सेंटर (कृषि विभाग):'} {appConfig.helpline.phone}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.72rem' }}>
                        {isChhattisgarhi
                          ? 'बिहनिया 6:00 ले रात 10:00 बजे तक (केवल फसल, कीरा, खाद अऊ खेती सलाह बर)'
                          : 'सुबह 6:00 से रात 10:00 बजे तक (केवल फसल, रोग, खाद व खेती सलाह हेतु)'}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <EmailIcon sx={{ fontSize: 18, color: '#0284c7', mt: 0.2 }} />
                    <Box>
                      <Typography
                        component="a"
                        href={`mailto:${appConfig.supportEmail || 'support@init65.co.in'}`}
                        variant="caption"
                        sx={{ color: '#0284c7', fontWeight: 800, fontSize: '0.8rem', display: 'block', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                      >
                        {isChhattisgarhi ? 'ऐप सहायता:' : 'ऐप तकनीकी सहायता:'} {appConfig.supportEmail || 'support@init65.co.in'}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.72rem' }}>
                        {isChhattisgarhi
                          ? 'किसान साथी ऐप म कोनो दिक्कत, लॉगिन या सुझाव बर (Init65 सपोर्ट)'
                          : 'किसान साथी ऐप में समस्या, लॉगिन कठिनाई या सुझाव हेतु (Init65 सपोर्ट)'}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <SecurityIcon sx={{ fontSize: 18, color: '#0284c7', mt: 0.2 }} />
                    <Box>
                      <Typography variant="caption" sx={{ color: '#334155', fontWeight: 700, fontSize: '0.8rem', display: 'block' }}>
                        {isChhattisgarhi ? 'डेटा सुरक्षा अऊ गोपनीयता' : 'सुरक्षा व डेटा गोपनीयता'}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.72rem' }}>
                        {isChhattisgarhi
                          ? 'किसान मन के कोनो व्यक्तिगत ब्यौरा सर्वर म नहीं रखिन जाय • सबो डेटा मोबाइल म सुरक्षित'
                          : 'पूरी तरह सुरक्षित • आपका संवेदनशील डेटा आपके मोबाइल पर ही सुरक्षित रहता है'}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>

              {/* Column 3: Quick Administrative & Download Actions */}
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '0.88rem', mb: 1.5 }}>
                  ⚙️ {isChhattisgarhi ? 'जरूरी सेवा अऊ पोर्टल' : 'त्वरित पोर्टल व सेवाएं'}
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<HelpOutlineIcon sx={{ fontSize: 17 }} />}
                    onClick={() => handleTabChange('faq')}
                    sx={{
                      justifyContent: 'flex-start',
                      color: '#166534',
                      borderColor: '#bbf7d0',
                      bgcolor: '#f0fdf4',
                      fontWeight: 800,
                      fontSize: '0.76rem',
                      py: 0.6,
                      px: 1.5,
                      borderRadius: 2,
                      textTransform: 'none',
                      '&:hover': { bgcolor: '#dcfce7', borderColor: '#16a34a' }
                    }}
                  >
                    {isChhattisgarhi ? '❓ जरूरी सवाल-जवाब (मितान ले पूछव)' : 'अक्सर पूछे जाने वाले सवाल (FAQs)'}
                  </Button>
                  {appConfig.apkDownloadUrl && !isNativePlatform() && (
                    <Button
                      size="small"
                      variant="outlined"
                      component="a"
                      href={appConfig.apkDownloadUrl}
                      target="_blank"
                      download
                      startIcon={<AndroidIcon sx={{ fontSize: 17 }} />}
                      sx={{
                        justifyContent: 'flex-start',
                        color: '#166534',
                        borderColor: '#bbf7d0',
                        bgcolor: '#f0fdf4',
                        fontWeight: 800,
                        fontSize: '0.76rem',
                        py: 0.6,
                        px: 1.5,
                        borderRadius: 2,
                        textTransform: 'none',
                        '&:hover': { bgcolor: '#dcfce7', borderColor: '#16a34a' }
                      }}
                    >
                      Android APK डाउनलोड (v{appConfig.appVersion})
                    </Button>
                  )}
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<ShareIcon sx={{ fontSize: 16 }} />}
                    onClick={() => {
                      if (navigator.share) {
                        navigator.share({
                          title: appConfig.appName,
                          text: `${appConfig.appName} - ${appConfig.appTagline}`,
                          url: window.location.origin
                        }).catch(() => {});
                      }
                    }}
                    sx={{
                      justifyContent: 'flex-start',
                      color: '#475569',
                      borderColor: '#cbd5e1',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      py: 0.6,
                      px: 1.5,
                      borderRadius: 2,
                      textTransform: 'none',
                      '&:hover': { bgcolor: '#f1f5f9', borderColor: '#94a3b8' }
                    }}
                  >
                    {isChhattisgarhi ? 'किसान संगी मन ला शेयर करव' : 'किसान भाइयों को शेयर करें'}
                  </Button>
                </Box>
              </Box>
            </Box>

            {/* Bottom Legal Links & Copyright Sub-Bar */}
            <Box
              sx={{
                pt: 2,
                borderTop: '1px solid #f1f5f9',
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1.2
              }}
            >
              <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
                © {new Date().getFullYear()} {appConfig.appName} • {appConfig.stateName} किसान कल्याण मंच • सर्वाधिकार सुरक्षित
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                {[
                  { id: 'privacy', path: '/privacy', label: 'गोपनीयता नीति' },
                  { id: 'terms', path: '/terms', label: 'नियम व शर्तें' },
                  { id: 'disclaimer', path: '/disclaimer', label: 'अस्वीकरण' },
                  { id: 'about', path: '/about', label: 'हमारे बारे में' },
                  { id: 'contact', path: '/contact', label: 'संपर्क करें' },
                ].map((link) => (
                  <Typography
                    key={link.id}
                    component="a"
                    href={link.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleTabChange(link.id);
                    }}
                    variant="caption"
                    sx={{ color: '#475569', fontWeight: 700, fontSize: '0.74rem', textDecoration: 'none', '&:hover': { color: '#1b5e20', textDecoration: 'underline' } }}
                  >
                    {link.label}
                  </Typography>
                ))}
              </Box>
              <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.72rem' }}>
                {isChhattisgarhi
                  ? 'भारतीय किसान मन बर ❤️ ले बने • बिना इंटरनेट के घलो सुलभ'
                  : 'भारतीय किसानों के लिए ❤️ से निर्मित • बिना इंटरनेट भी सुलभ'}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Mobile-Only Sticky Bottom Navigation Bar (Hidden on Desktop md and above) */}
        <Paper
          sx={{
            display: { xs: 'block', md: 'none' },
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            width: '100%',
            zIndex: 1200,
            bgcolor: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(16px)',
            borderTop: '1px solid rgba(0, 0, 0, 0.08)',
            boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.1)',
            pb: 'env(safe-area-inset-bottom, 0px)'
          }}
          elevation={4}
        >
          <Box sx={{ maxWidth: { xs: '100%', md: 680 }, mx: 'auto', width: '100%' }}>
          <BottomNavigation
            value={['home', 'doctor', 'schemes', 'mandi', 'chaupal'].includes(currentTab) ? currentTab : false}
            onChange={(e, newTab) => handleTabChange(newTab)}
            showLabels
            sx={{
              height: 62,
              bgcolor: 'transparent',
              '& .MuiBottomNavigationAction-root': {
                color: '#64748b',
                minWidth: 0,
                flex: 1,
                px: 0.2,
                py: 0.4,
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                '& .nav-icon-pill': {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 44,
                  height: 28,
                  borderRadius: '14px',
                  bgcolor: 'transparent',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  mb: 0.2,
                },
                '& .MuiSvgIcon-root': {
                  fontSize: 22,
                  color: '#64748b',
                  transition: 'all 0.2s ease',
                  p: 0,
                  m: 0,
                },
                '& .MuiBottomNavigationAction-label': {
                  fontWeight: 600,
                  fontSize: '0.68rem',
                  color: '#64748b',
                  whiteSpace: 'nowrap',
                  letterSpacing: '-0.2px',
                  transition: 'all 0.2s ease',
                },
                '&.Mui-selected': {
                  '& .nav-icon-pill': {
                    bgcolor: '#dcfce7',
                  },
                  '& .MuiSvgIcon-root': {
                    color: '#166534',
                    transform: 'scale(1.08)',
                  },
                  '& .MuiBottomNavigationAction-label': {
                    fontWeight: 800,
                    fontSize: '0.72rem',
                    color: '#166534',
                  }
                }
              }
            }}
          >
            <BottomNavigationAction
              label={t('tab_home')}
              value="home"
              icon={<Box className="nav-icon-pill"><HomeIcon /></Box>}
            />
            <BottomNavigationAction
              label={t('tab_doctor')}
              value="doctor"
              icon={<Box className="nav-icon-pill"><LocalHospitalIcon /></Box>}
            />
            <BottomNavigationAction
              label={t('tab_schemes')}
              value="schemes"
              icon={<Box className="nav-icon-pill"><CalculateIcon /></Box>}
            />
            <BottomNavigationAction
              label={t('tab_mandi')}
              value="mandi"
              icon={<Box className="nav-icon-pill"><StorefrontIcon /></Box>}
            />
            <BottomNavigationAction
              label={t('tab_chaupal')}
              value="chaupal"
              icon={<Box className="nav-icon-pill"><ForumIcon /></Box>}
            />
          </BottomNavigation>
          </Box>
        </Paper>

        {/* ── Adaptive & Draggable Smart Voice Assistant (Option 2 + Option 3) ──
            • Mobile touch & Desktop draggable so it never blocks any button
            • In-Modal/Form mode: Automatically transforms into a compact 48px floating bubble
            • In-Modal Smart Actions: Speaks "सहेजें", "बंद करव", "2 एकड़" to interact directly with forms
        */}
        <DraggableVoiceButton
          isSpeakingActive={isSpeakingActive}
          isVoiceListening={isVoiceListening}
          onVoiceClick={handleVoiceFab}
          isChhattisgarhi={isChhattisgarhi}
        />
        {/* Centralized Smart Device & Hardware Hub */}
        <Suspense fallback={null}>
          {openDeviceHub && (
            <DeviceHubModal
              open={openDeviceHub}
              onClose={() => setOpenDeviceHub(false)}
            />
          )}
          {/* Frequently Asked Questions (FAQs) Modal with Voice Readout */}
          {openFaqModal && (
            <FaqModal
              open={openFaqModal}
              onClose={() => setOpenFaqModal(false)}
            />
          )}
          {/* CG Paddy Token Tuhar Hath & Bardana Guide Modal */}
          {openTokenModal && (
            <TokenGuideModal
              open={openTokenModal}
              onClose={() => setOpenTokenModal(false)}
            />
          )}
        </Suspense>
        {/* 👴🏻 Bhaira Kaka Direct Answer BottomSheet (Zero UI Chhakar / Conversational Slot-Filling) */}
        {Boolean(directAnswerData) && (
          <Suspense fallback={null}>
            <KakaDirectAnswerSheet
              open={Boolean(directAnswerData)}
              onClose={() => setDirectAnswerData(null)}
              answer={directAnswerData}
              isSpeaking={isSpeakingActive}
              onSuggestionClick={handleDirectAnswerSuggestion}
              onStartVoice={handleVoiceFab}
              onDeepLink={handleDirectAnswerDeepLink}
              isChhattisgarhi={isChhattisgarhi}
            />
          </Suspense>
        )}
      </Box>
    </ThemeProvider>
  );
}

export default App;

