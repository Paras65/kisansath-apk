// Centralized Application Route Registry & History Synchronization
// Supports clean dedicated paths (/doctor, /mandi, /schemes, /chaupal, /settings, /faq, /token, /devices, /admin)
// as well as legacy ?tab=..., ?portal=admin, and #admin URLs for full PWA & Android TWA compatibility.

export const APP_ROUTES = {
  home: {
    id: 'home',
    path: '/',
    aliases: ['/home'],
    isPrimaryTab: true,
  },
  doctor: {
    id: 'doctor',
    path: '/doctor',
    aliases: [],
    isPrimaryTab: true,
  },
  schemes: {
    id: 'schemes',
    path: '/schemes',
    aliases: ['/calculator', '/fertilizer'],
    isPrimaryTab: true,
  },
  mandi: {
    id: 'mandi',
    path: '/mandi',
    aliases: ['/market'],
    isPrimaryTab: true,
  },
  chaupal: {
    id: 'chaupal',
    path: '/chaupal',
    aliases: [],
    isPrimaryTab: true,
  },
  settings: {
    id: 'settings',
    path: '/settings',
    aliases: ['/profile'],
    isPrimaryTab: false,
  },
  faq: {
    id: 'faq',
    path: '/faq',
    aliases: ['/faqs'],
    isPrimaryTab: false,
  },
  token: {
    id: 'token',
    path: '/token',
    aliases: ['/token-guide'],
    isPrimaryTab: false,
  },
  devices: {
    id: 'devices',
    path: '/devices',
    aliases: ['/device-hub'],
    isPrimaryTab: false,
  },
  admin: {
    id: 'admin',
    path: '/admin',
    aliases: ['/portal/admin'],
    isPrimaryTab: false,
  },
  khet: {
    id: 'khet',
    path: '/khet',
    aliases: ['/mera-khet', '/crop-calendar'],
    isPrimaryTab: false,
  },
  gps: {
    id: 'gps',
    path: '/gps',
    aliases: ['/field-gps', '/gps-tracker'],
    isPrimaryTab: false,
  },
  'soil-iot': {
    id: 'soil-iot',
    path: '/soil-iot',
    aliases: ['/soil', '/soil-sensor'],
    isPrimaryTab: false,
  },
  motor: {
    id: 'motor',
    path: '/motor',
    aliases: ['/motor-controller', '/tubewell'],
    isPrimaryTab: false,
  },
  share: {
    id: 'share',
    path: '/share',
    aliases: [],
    isPrimaryTab: false,
  },
  privacy: {
    id: 'privacy',
    path: '/privacy',
    aliases: ['/privacy-policy'],
    isPrimaryTab: false,
  },
  terms: {
    id: 'terms',
    path: '/terms',
    aliases: ['/terms-and-conditions'],
    isPrimaryTab: false,
  },
  disclaimer: {
    id: 'disclaimer',
    path: '/disclaimer',
    aliases: [],
    isPrimaryTab: false,
  },
  about: {
    id: 'about',
    path: '/about',
    aliases: ['/about-us'],
    isPrimaryTab: false,
  },
  contact: {
    id: 'contact',
    path: '/contact',
    aliases: ['/contact-us'],
    isPrimaryTab: false,
  },
};

const ROUTE_ALIAS_MAP = {
  home: 'home',
  doctor: 'doctor',
  schemes: 'schemes',
  calculator: 'schemes',
  fertilizer: 'schemes',
  mandi: 'mandi',
  market: 'mandi',
  chaupal: 'chaupal',
  settings: 'settings',
  profile: 'settings',
  faq: 'faq',
  faqs: 'faq',
  token: 'token',
  'token-guide': 'token',
  devices: 'devices',
  'device-hub': 'devices',
  admin: 'admin',
  khet: 'khet',
  'mera-khet': 'khet',
  'crop-calendar': 'khet',
  gps: 'gps',
  'field-gps': 'gps',
  'gps-tracker': 'gps',
  'soil-iot': 'soil-iot',
  soil: 'soil-iot',
  'soil-sensor': 'soil-iot',
  motor: 'motor',
  'motor-controller': 'motor',
  tubewell: 'motor',
  share: 'share',
  privacy: 'privacy',
  'privacy-policy': 'privacy',
  terms: 'terms',
  'terms-and-conditions': 'terms',
  disclaimer: 'disclaimer',
  about: 'about',
  'about-us': 'about',
  contact: 'contact',
  'contact-us': 'contact',
};

const SCHEMES_SUBTAB_MAP = {
  dhan: 'dhan',
  paddy: 'dhan',
  msp: 'dhan',
  yojana: 'schemes',
  schemes: 'schemes',
  fertilizer: 'fert',
  fert: 'fert',
  khad: 'fert',
};

export const normalizeRouteId = (rawRoute) => {
  if (!rawRoute) return 'home';
  const key = String(rawRoute).trim().toLowerCase().replace(/^\/+/, '');
  return ROUTE_ALIAS_MAP[key] || 'home';
};

export const isValidRouteId = (rawRoute) => {
  if (!rawRoute) return false;
  const key = String(rawRoute).trim().toLowerCase().replace(/^\/+/, '');
  return Boolean(ROUTE_ALIAS_MAP[key]);
};

export const parseRouteFromLocation = (loc) => {
  if (typeof window === 'undefined' && !loc) {
    return { route: 'home', subTab: null, isFallback: false };
  }
  const target = loc || window.location;
  let subTab = null;

  try {
    const params = new URLSearchParams(target.search || '');
    subTab = params.get('subtab');

    if (target.hash === '#admin' || params.get('portal') === 'admin') {
      return { route: 'admin', subTab: null, isFallback: false };
    }

    const rawPath = (target.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';

    if (rawPath.startsWith('/schemes/')) {
      const subSegment = rawPath.slice('/schemes/'.length).split('/')[0];
      return {
        route: 'schemes',
        subTab: SCHEMES_SUBTAB_MAP[subSegment] || subTab || null,
        isFallback: false,
      };
    }

    for (const def of Object.values(APP_ROUTES)) {
      if (rawPath === def.path || def.aliases.includes(rawPath)) {
        return { route: def.id, subTab, isFallback: false };
      }
    }

    const tabParam = params.get('tab');
    if (tabParam && isValidRouteId(tabParam)) {
      return { route: normalizeRouteId(tabParam), subTab, isFallback: false };
    }

    if (rawPath !== '/' && rawPath !== '/index.html') {
      return { route: 'home', subTab, isFallback: true };
    }
  } catch {
    // Fallback safely to home
  }

  return { route: 'home', subTab, isFallback: false };
};

export const buildRouteUrl = (routeId, { subTab = null } = {}) => {
  const normalized = normalizeRouteId(routeId);
  const def = APP_ROUTES[normalized] || APP_ROUTES.home;

  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    const params = new URLSearchParams();
    if (normalized !== 'home') params.set('tab', normalized);
    if (subTab) params.set('subtab', subTab);
    const qs = params.toString();
    return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  }

  const params = new URLSearchParams();
  if (subTab) {
    params.set('subtab', subTab);
  }
  const qs = params.toString();
  return qs ? `${def.path}?${qs}` : def.path;
};

export const syncBrowserHistory = (routeId, { replace = false, subTab = null } = {}) => {
  if (typeof window === 'undefined') return;
  const normalized = normalizeRouteId(routeId);
  const targetUrl = buildRouteUrl(normalized, { subTab });
  try {
    const state = { tab: normalized, route: normalized, subTab };
    if (replace) {
      window.history.replaceState(state, '', targetUrl);
    } else {
      window.history.pushState(state, '', targetUrl);
    }
  } catch {
    // Ignore history errors in restricted webviews
  }
};
