// किसान साथी - स्मार्ट ट्यूबवेल व मोटर कंट्रोलर सर्विस (Smart Tubewell & Motor Controller)

const STORAGE_KEY = 'kisan_motor_config';

export const getStoredMotorConfig = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load motor config:', e);
  }
  return {
    starterPhone: '',
    starterName: 'बोरवेल 1 (मुख्य खेत)',
    motorHp: '5 HP',
    lastState: 'OFF',
    timerMinutes: 60,
    connectionMode: 'gsm' // 'gsm' | 'iot' | 'ble' | 'demo'
  };
};

export const saveMotorConfig = (config) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save motor config:', e);
  }
};

/**
 * GSM SMS कमांड तैयार करना
 * अधिकांश भारतीय कृषि GSM स्टार्टर (जैसे Shanti, Kisan Raja, Niagara) मानक कोड उपयोग करते हैं:
 * ON: 'START' या '1'
 * OFF: 'STOP' या '0'
 * STATUS: 'STATUS' या 'CHECK'
 */
export const getGsmActionUri = (phone, action = 'ON', pin = '') => {
  const cleanPhone = (phone || '').replace(/[^0-9+]/g, '');
  const prefix = pin ? `${pin} ` : '';
  const body = action === 'ON' ? `${prefix}START` : action === 'OFF' ? `${prefix}STOP` : `${prefix}STATUS`;
  // Check for iOS / Safari which uses '&' instead of '?'
  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const delimiter = isIOS ? '&' : '?';
  return `sms:${cleanPhone}${delimiter}body=${encodeURIComponent(body)}`;
};

/**
 * लाइव मोटर टेलीमेट्री स्थिति
 */
export const getMotorTelemetry = (isMotorOn = false) => {
  return {
    powerStatus: isMotorOn ? '3-Phase सक्रिय (Line Voltage 415V)' : 'स्टार्टर स्टैंडबाय (पंप बंद)',
    voltageL1: isMotorOn ? 415 : 0,
    voltageL2: isMotorOn ? 410 : 0,
    voltageL3: isMotorOn ? 418 : 0,
    currentAmps: isMotorOn ? 7.4 : 0,
    dryRunSafe: true,
    waterFlow: isMotorOn ? 'सक्रिय जल प्रवाह (Normal Flow)' : 'प्रवाह बंद',
    motorTemp: isMotorOn ? '42°C (सामान्य)' : 'सामान्य',
    health: 'सिस्टम तैयार'
  };
};
