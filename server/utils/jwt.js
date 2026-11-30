// किसान साथी - Standard RFC 7519 JSON Web Token (JWT) Engine
// Zero-dependency native crypto implementation (OWASP compliant HMAC-SHA256).

import crypto from 'node:crypto';

let ephemeralDevSecret = null;

/**
 * Centralized JWT secret resolver (Single Source of Truth).
 * Fails closed in production if JWT_SECRET is not configured.
 */
export const getJwtSecret = () => {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (secret) return secret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('[CRITICAL SECURITY ERROR] JWT_SECRET is not configured in production environment.');
  }

  if (!ephemeralDevSecret) {
    console.warn('[SECURITY WARNING] JWT_SECRET not set; using ephemeral per-process dev secret.');
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
};

const base64UrlEncode = (str) =>
  Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

const base64UrlDecode = (str) => {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  return Buffer.from(base64, 'base64').toString('utf8');
};

/**
 * Sign payload into a standard JWT string
 * @param {Object} payload 
 * @param {string} secret 
 * @param {number} expiresInSeconds (Default 30 days)
 */
export const signJwt = (payload, secret, expiresInSeconds = 30 * 24 * 60 * 60) => {
  if (!secret || typeof secret !== 'string') {
    throw new Error('Cannot sign JWT without a valid secret');
  }
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + expiresInSeconds };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));

  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${encodedHeader}.${encodedPayload}.${signature}`;
};

/**
 * Verify and decode a JWT string
 * @param {string} token 
 * @param {string} secret 
 * @returns {Object|null} Decoded payload or null if invalid/expired
 */
export const verifyJwt = (token, secret) => {
  if (!token || typeof token !== 'string' || !secret || typeof secret !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, signature] = parts;

  try {
    const header = JSON.parse(base64UrlDecode(encodedHeader));
    if (!header || header.alg !== 'HS256' || (header.typ && header.typ !== 'JWT')) {
      return null;
    }
  } catch {
    return null;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null; // Expired token
    }
    return payload;
  } catch {
    return null;
  }
};
