const crypto = require('crypto');
const { AppError } = require('./errorMiddleware');

const ADMIN_COOKIE_NAME = 'hader_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim();
  if (!secret) {
    throw new AppError('متغير البيئة SESSION_SECRET غير مضبوط على الخادم', 500);
  }
  return secret;
}

function sha256Buffer(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest();
}

function verifyAdminPassword(inputPassword) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    throw new AppError('متغير البيئة ADMIN_PASSWORD غير مضبوط على الخادم', 500);
  }

  const inputDigest = sha256Buffer(inputPassword);
  const expectedDigest = sha256Buffer(expected);
  return crypto.timingSafeEqual(inputDigest, expectedDigest);
}

function signSessionToken() {
  const secret = getSessionSecret();
  const now = Date.now();
  const payload = {
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_MS
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    return false;
  }

  let secret;
  try {
    secret = getSessionSecret();
  } catch {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuffer = Buffer.from(signature, 'utf8');
  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

  if (sigBuffer.length !== expectedBuffer.length) {
    return false;
  }

  if (!crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    return (
      payload &&
      payload.role === 'admin' &&
      typeof payload.exp === 'number' &&
      Date.now() < payload.exp
    );
  } catch {
    return false;
  }
}

function getCookieOptions(req) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isHttps),
    maxAge: SESSION_TTL_MS,
    path: '/'
  };
}

function isAdminAuthenticated(req) {
  const token = req.cookies && req.cookies[ADMIN_COOKIE_NAME];
  return verifySessionToken(token);
}

function requireAdminAuth(req, res, next) {
  if (!isAdminAuthenticated(req)) {
    return res.status(401).json({
      success: false,
      message: 'غير مصرح لك بالوصول. يرجى تسجيل الدخول كمنظم أولاً.'
    });
  }
  return next();
}

function requireAdminPage(req, res, next) {
  if (!isAdminAuthenticated(req)) {
    return res.redirect('/admin-login.html');
  }
  return next();
}

module.exports = {
  ADMIN_COOKIE_NAME,
  verifyAdminPassword,
  signSessionToken,
  verifySessionToken,
  getCookieOptions,
  isAdminAuthenticated,
  requireAdminAuth,
  requireAdminPage
};
