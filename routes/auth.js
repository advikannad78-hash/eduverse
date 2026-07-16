/* ============================================================
   StudentHub — routes/auth.js
   ============================================================ */

const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db/connection');
const { signToken, requireAuth } = require('../middleware/auth');
const { notify } = require('../db/notify');

const router = express.Router();

function generateGhostUsername() {
  for (let i = 0; i < 20; i++) {
    const candidate = `ghost-${1000 + Math.floor(Math.random() * 9000)}`;
    const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(candidate);
    if (!exists) return candidate;
  }
  return `ghost-${Date.now().toString().slice(-6)}`;
}

function publicUser(u) {
  return {
    username: u.username,
    role: u.role,
    reputation: u.reputation,
    contributions: u.contributions,
    joined: u.created_at,
    classId: u.class_id,
    onboarded: !!u.onboarded,
    showOnLeaderboard: !!u.show_on_leaderboard,
    notificationsEnabled: !!u.notifications_enabled,
    defaultAnonymous: !!u.default_anonymous,
  };
}

// POST /api/auth/register  { password, handle? }
router.post('/register', (req, res) => {
  const { password, handle } = req.body || {};
  if (!password || password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  }

  let username = (handle || '').trim().toLowerCase();
  if (username) {
    if (!/^[a-z0-9_-]{3,20}$/.test(username)) {
      return res.status(400).json({ error: 'Handle must be 3-20 characters (letters, numbers, - or _)' });
    }
    const taken = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (taken) return res.status(409).json({ error: 'That handle is already taken' });
  } else {
    username = generateGhostUsername();
  }

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(`
    INSERT INTO users (username, password_hash, reputation, contributions)
    VALUES (?, ?, 0, 0)
  `).run(username, hash);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  notify(user.id, 'info', `Welcome, ${user.username}!`, 'Share your first note to start earning credit points and unlock personalized routine tips.');
  const token = signToken(user);
  res.status(201).json({ token, user: publicUser(user) });
});

// POST /api/auth/login  { username, password }
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required' });

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username.trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Incorrect username or password' });
  }
  if (user.status === 'banned') return res.status(403).json({ error: 'This account has been banned' });

  db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(user.id);
  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
