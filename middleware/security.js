/**
 * middleware/security.js — Production-grade security middleware
 * Applies: rate limiting, HTTP security headers, input validation, HTTPS enforcement
 */
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { body, validationResult } from 'express-validator';

// ─── 1. HTTPS Redirect (production behind reverse proxy only) ─────────────────
export function httpsRedirect(req, res, next) {
  const proto = req.headers['x-forwarded-proto'];
  if (process.env.NODE_ENV === 'production' && proto && proto !== 'https') {
    return res.redirect(301, `https://${req.headers.host}${req.url}`);
  }
  next();
}

// ─── 2. Helmet — Security Headers ────────────────────────────────────────────
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      connectSrc: [
        "'self'",
        'https://*.solana.com',
        'https://*.helius.dev',
        'https://api.devnet.solana.com',
        'https://api.mainnet-beta.solana.com',
        'https://polygon-rpc.com',
        'https://api.polygonscan.com',
        'https://image.pollinations.ai',
        'blob:'
      ]
    }
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
});

// ─── 3. Rate Limiting ─────────────────────────────────────────────────────────

/** General API rate limit: 60 req/min per IP */
export const readLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_READ) || 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' }
});

/** Mint rate limit: 10 req/min per IP (prevents spam minting) */
export const mintLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MINT) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Mint rate limit exceeded. Maximum 10 mints per minute per IP.' },
  handler: (req, res, next, options) => {
    console.warn(`[RATE LIMIT] Mint limit exceeded for IP: ${req.ip}`);
    res.status(429).json(options.message);
  }
});

/** Image generation rate limit: 20 req/min per IP */
export const generateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_GENERATE) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Image generation rate limit exceeded. Please wait a moment.' }
});

// ─── 4. Input Validation Schema (mint endpoint) ───────────────────────────────
export const mintValidationRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 1, max: 128 }).withMessage('Title must be 1–128 characters'),

  body('artist')
    .trim()
    .notEmpty().withMessage('Artist name is required')
    .isLength({ min: 1, max: 64 }).withMessage('Artist name must be 1–64 characters'),

  body('prompt')
    .optional()
    .isLength({ max: 1000 }).withMessage('Prompt must not exceed 1000 characters'),

  body('aiRatio')
    .optional()
    .isFloat({ min: 0, max: 100 }).withMessage('aiRatio must be 0–100')
    .toFloat(),

  body('originalityScore')
    .optional()
    .isFloat({ min: 0, max: 100 }).withMessage('originalityScore must be 0–100')
    .toFloat(),

  body('isPublicPrompt')
    .optional()
    .isBoolean()
    .toBoolean(),

  body('imageBase64')
    .optional()
    .custom((value) => {
      if (!value) return true;
      if (value.startsWith('data:image/') || value.startsWith('http') || value.startsWith('/')) return true;
      throw new Error('imageBase64 must be a valid data URL or http URL');
    }),

  body('finalImageBase64')
    .optional()
    .custom((value) => {
      if (!value) return true;
      if (value.startsWith('data:image/') || value.startsWith('http') || value.startsWith('/')) return true;
      throw new Error('finalImageBase64 must be a valid data URL or http URL');
    })
];

/**
 * Middleware to run after validation rules — returns 422 with errors if invalid.
 */
export function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map(e => ({ field: e.path, message: e.msg }));
    console.warn('[VALIDATION] Request rejected:', formatted);
    return res.status(422).json({ error: 'Validation failed', details: formatted });
  }
  next();
}

// ─── 5. Request Audit Logger ──────────────────────────────────────────────────
export function auditLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 400 ? '⚠️ ' : '✅';
    console.log(`${level} [${new Date().toISOString()}] ${req.method} ${req.path} → ${res.statusCode} (${duration}ms) [${req.ip}]`);
  });
  next();
}
