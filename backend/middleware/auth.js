const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
if (!process.env.JWT_SECRET) console.warn('Warning: JWT_SECRET is not set in .env — using an insecure development secret.');

const signToken = (user) => jwt.sign({ sub: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: '7d' });

// Reads "Authorization: Bearer <token>", loads the user from the database (so deleted users / changed roles take effect at once).
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Please login first' });
    let payload;
    try { payload = jwt.verify(token, JWT_SECRET); } catch (e) { return res.status(401).json({ error: 'Your session expired. Please login again' }); }
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ error: 'Account not found. Please login again' });
    req.user = user;
    next();
  } catch (err) { next(err); }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
}

// Tiny in-memory limiter for login/register (per IP). Disabled while running tests.
function rateLimit({ windowMs = 15 * 60 * 1000, max = 20 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test') return next();
    const now = Date.now(), key = req.ip;
    const entry = hits.get(key) && hits.get(key).reset > now ? hits.get(key) : { count: 0, reset: now + windowMs };
    entry.count += 1; hits.set(key, entry);
    if (entry.count > max) return res.status(429).json({ error: 'Too many attempts. Please try again later' });
    next();
  };
}

module.exports = { signToken, requireAuth, requireAdmin, rateLimit };
