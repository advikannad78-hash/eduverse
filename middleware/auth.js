/* ============================================================
   StudentHub — middleware/auth.js
   ============================================================ */

const jwt = require('jsonwebtoken');
const { db } = require('../db/connection');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function signToken(user) {
  return jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '30d' });
}

function getTokenFromRequest(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return null;
}

/** Attaches req.user if a valid token is present; does not block the request. */
function optionalAuth(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.id);
    if (user && user.status !== 'banned') req.user = user;
  } catch (e) { /* ignore invalid token */ }
  next();
}

/** Requires a valid token; 401 otherwise. */
function requireAuth(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    if (user.status === 'banned') return res.status(403).json({ error: 'This account has been banned' });
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

/** Requires an authenticated admin. */
function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    next();
  });
}

/** Requires an authenticated admin OR semi-admin — for content-management
 *  routes (chapters, quizzes, resource moderation). User management,
 *  class management, and analytics stay behind requireAdmin specifically. */
function requireStaff(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin' && req.user.role !== 'semi_admin') {
      return res.status(403).json({ error: 'Staff access required' });
    }
    next();
  });
}

module.exports = { signToken, requireAuth, requireAdmin, requireStaff, optionalAuth, JWT_SECRET };
