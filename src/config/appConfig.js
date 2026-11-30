// किसान साथी - Centralized Configuration Service
// Reads exclusively from Environment Variables (import.meta.env) with robust fallbacks.
// Allows complete zero-code-change migration across states, portal updates, or API shifts.

const env = import.meta.env || {};

export const appConfig = {
  // 1. Branding & Geography
  appName: env.VITE_APP_NAME || 'किसान मितान',
  appTagline: env.VITE_APP_TAGLINE || 'छत्तीसगढ़ • फसल से लेकर बिक्री तक सम्पूर्ण समाधान',
  appVersion: env.VITE_APP_VERSION || '1.0.101',
  supportEmail: env.VITE_SUPPORT_EMAIL || 'support@init65.co.in',
  defaultLang: env.VITE_DEFAULT_LANG || 'cg',
  stateName: env.VITE_STATE_NAME || 'छत्तीसगढ़',
  defaultDistrict: env.VITE_DEFAULT_DISTRICT || 'रायपुर',

  // 2. Mobile & App Downloads
  apkDownloadUrl:
    env.VITE_APK_DOWNLOAD_URL ||
    'https://github.com/Paras65/kisansath-apk/releases/latest/download/kisan-saathi.apk',
  webPortalUrl:
    env.VITE_WEB_PORTAL_URL ||
    env.VITE_APP_HOST ||
    'https://kisan.init65.co.in',
  twaPackageId: env.VITE_TWA_PACKAGE_ID || 'in.co.init65.kisan',

  // 2. Helpline & Contacts
  helpline: {
    phone: env.VITE_HELPLINE_PHONE || '18001801551',
    label: env.VITE_HELPLINE_LABEL || '1800-180-1551',
    purpose: 'कृषि विभाग / भारत सरकार (केवल फसल, कीट व खेती सलाह हेतु)',
    email: env.VITE_SUPPORT_EMAIL || 'support@init65.co.in',
    kisanCallCenter: env.VITE_KISAN_CALL_CENTER || '1800-180-1551',
    foodDeptHelpline: env.VITE_FOOD_DEPT_HELPLINE || '1800-233-3663',
  },
  contacts: {
    phone: env.VITE_HELPLINE_PHONE || '18001801551',
    label: env.VITE_HELPLINE_LABEL || '1800-180-1551',
    kisanCallCenterDept: 'कृषि विभाग किसान कॉल सेंटर (खेती-किसानी परामर्श)',
    email: env.VITE_SUPPORT_EMAIL || 'support@init65.co.in',
    appSupportLabel: 'किसान मितान ऐप तकनीकी सहायता व सुझाव (Init65)',
    kisanCallCenter: env.VITE_KISAN_CALL_CENTER || '1800-180-1551',
    foodDeptHelpline: env.VITE_FOOD_DEPT_HELPLINE || '1800-233-3663',
  },

  // 3. Government External Portals
  portals: {
    agristackUrl: env.VITE_PORTAL_AGRISTACK_URL || 'https://cgfr.agristack.gov.in/',
    tokenUrl: env.VITE_PORTAL_TOKEN_URL || 'http://khadya.cg.nic.in/',
    tokenTuharHathUrl: env.VITE_PORTAL_TOKEN_TUHAR_HATH_URL || 'https://kisan.cg.nic.in/',
    igkvUrl: env.VITE_PORTAL_IGKV_URL || 'https://igkv.ac.in/',
    bhuiyanUrl: env.VITE_PORTAL_BHUIYAN_URL || 'https://bhuiyan.cg.nic.in/',
    credaUrl: env.VITE_PORTAL_CREDA_URL || 'https://creda.cgstate.gov.in/',
    pmKisanUrl: env.VITE_PORTAL_PMKISAN_URL || 'https://pmkisan.gov.in/',
    pmfbyUrl: env.VITE_PORTAL_PMFBY_URL || 'https://pmfby.gov.in/',
  },

  // 4. Procurement & Scheme Rates
  paddyScheme: {
    totalRate: Number(env.VITE_PADDY_TOTAL_RATE) || 3100,
    mspRate: Number(env.VITE_PADDY_MSP_RATE) || 2300,
    bonusRate: Number(env.VITE_PADDY_BONUS_RATE) || 800,
    maxQuintalsPerAcre: Number(env.VITE_PADDY_MAX_QUINTALS_PER_ACRE) || 21,
    diversificationSubsidy: Number(env.VITE_DIVERSIFICATION_SUBSIDY) || 15000,
  },

  // 5. Host & API Endpoints
  host: env.VITE_APP_HOST || 'https://kisan.init65.co.in',
  apiBaseUrl: (() => {
    let rawUrl = (env.VITE_API_BASE_URL || '').trim();

    // Check if running inside mobile APK (Capacitor) or on an origin that cannot resolve relative APIs
    const isCapacitorOrLocal =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'capacitor:' ||
        window.location.protocol === 'file:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        Boolean(window.Capacitor?.isNativePlatform?.()));

    // If no URL is provided, or a relative URL (/api) is used inside native Android APK:
    if (!rawUrl || (rawUrl.startsWith('/') && isCapacitorOrLocal) || rawUrl === '/api') {
      return 'https://kisanapi.init65.co.in/api';
    }

    // Strip trailing slashes
    let url = rawUrl.replace(/\/+$/, '');

    // If a domain without protocol was provided (e.g. "kisanapi.init65.co.in" or "api.example.com"),
    // prepend https:// so the browser treats it as an absolute URL and NEVER resolves it as a relative path!
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('/')) {
      url = `https://${url}`;
    }

    // If frontend is running over HTTPS, ensure API is also HTTPS to prevent browser Mixed Content blocking
    if (typeof window !== 'undefined' && window.location.protocol === 'https:' && url.startsWith('http://')) {
      url = url.replace(/^http:\/\//, 'https://');
    }

    // Ensure /api suffix
    if (!url.endsWith('/api') && !url.includes('/api/')) {
      url = `${url}/api`;
    }
    return url;
  })(),
  apis: {
    weatherUrl: env.VITE_WEATHER_API_URL || '',
    mandiUrl: env.VITE_MANDI_API_URL || '',
    aiVisionUrl: env.VITE_AI_VISION_API_URL || '',
  },
  // 6. Diagnostics & Debugging Mode (Zero-Code Dynamic Configuration)
  debugMode:
    env.VITE_DEBUG_MODE === 'true' ||
    env.VITE_DEBUG_MODE === '1' ||
    Boolean(
      typeof window !== 'undefined' &&
        (window.__KISAN_DEBUG__ === true ||
          window.localStorage?.getItem('kisan_debug_mode') === 'true')
    ),
};

export default appConfig;
