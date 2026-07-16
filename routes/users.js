/* ============================================================
   StudentHub — routes/users.js
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');
const { requireAuth } = require('../middleware/auth');
const { generateRoutine, getRoutine } = require('../db/routine');

const router = express.Router();

function getRank(userId) {
  const rows = db.prepare('SELECT id FROM users ORDER BY reputation DESC, contributions DESC').all();
  const idx = rows.findIndex((r) => r.id === userId);
  return idx === -1 ? rows.length : idx + 1;
}

function todayStr() { return new Date().toISOString().slice(0, 10); }

/** Bumps the daily streak: same day = no change, consecutive day = +1, gap = reset to 1. */
function touchStreak(userId) {
  const u = db.prepare('SELECT streak_count, last_active_date FROM users WHERE id = ?').get(userId);
  const today = todayStr();
  if (u.last_active_date === today) return u.streak_count;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextStreak = u.last_active_date === yesterday ? u.streak_count + 1 : 1;
  db.prepare('UPDATE users SET streak_count = ?, last_active_date = ? WHERE id = ?').run(nextStreak, today, userId);
  return nextStreak;
}

// GET /api/users/me/profile
router.get('/me/profile', requireAuth, (req, res) => {
  const u = req.user;
  const uploads = db.prepare('SELECT COUNT(*) AS n FROM resources WHERE uploader_id = ?').get(u.id).n;
  const streak = touchStreak(u.id);
  res.json({
    username: u.username,
    joined: u.created_at,
    classId: u.class_id,
    reputation: u.reputation,
    contributions: u.contributions,
    uploads,
    rank: getRank(u.id),
    streak,
    level: Math.floor(u.reputation / 100) + 1,
    levelProgress: u.reputation % 100,
    onboarded: !!u.onboarded,
    showOnLeaderboard: !!u.show_on_leaderboard,
    notificationsEnabled: !!u.notifications_enabled,
    defaultAnonymous: !!u.default_anonymous,
  });
});

// PATCH /api/users/me/settings  { notificationsEnabled?, showOnLeaderboard?, defaultAnonymous? }
router.patch('/me/settings', requireAuth, (req, res) => {
  const fields = [];
  const values = [];
  const map = {
    notificationsEnabled: 'notifications_enabled',
    showOnLeaderboard: 'show_on_leaderboard',
    defaultAnonymous: 'default_anonymous',
  };
  Object.entries(map).forEach(([key, col]) => {
    if (typeof req.body[key] === 'boolean') {
      fields.push(`${col} = ?`);
      values.push(req.body[key] ? 1 : 0);
    }
  });
  if (!fields.length) return res.status(400).json({ error: 'No valid settings provided' });
  values.push(req.user.id);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  res.json({ updated: true });
});

// POST /api/users/me/regenerate — new random ghost handle, same account
router.post('/me/regenerate', requireAuth, (req, res) => {
  let username;
  for (let i = 0; i < 20; i++) {
    const candidate = `ghost-${1000 + Math.floor(Math.random() * 9000)}`;
    if (!db.prepare('SELECT id FROM users WHERE username = ?').get(candidate)) { username = candidate; break; }
  }
  if (!username) return res.status(500).json({ error: 'Could not generate a new identity, try again' });
  db.prepare('UPDATE users SET username = ? WHERE id = ?').run(username, req.user.id);
  res.json({ username });
});

/* ---------------------------------------------------------- *
 * Onboarding: class + self-rated subjects -> fixed routine
 * ---------------------------------------------------------- */

// GET /api/users/me/ratings
router.get('/me/ratings', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT subject_id, level FROM user_subject_ratings WHERE user_id = ?').all(req.user.id);
  res.json({
    classId: req.user.class_id,
    ratings: Object.fromEntries(rows.map((r) => [r.subject_id, r.level])),
  });
});

// POST /api/users/me/ratings  { classId, ratings: { [subjectId]: 'weak'|'average'|'strong' } }
// Completes onboarding, saves the class + ratings, and generates the fixed routine.
router.post('/me/ratings', requireAuth, (req, res) => {
  const { classId, ratings } = req.body || {};
  if (!classId) return res.status(400).json({ error: 'classId is required' });
  const cls = db.prepare('SELECT id FROM classes WHERE id = ?').get(classId);
  if (!cls) return res.status(400).json({ error: 'Unknown class' });
  if (!ratings || typeof ratings !== 'object') return res.status(400).json({ error: 'ratings object is required' });

  const validLevels = new Set(['weak', 'average', 'strong']);
  const subjectIds = new Set(db.prepare('SELECT id FROM subjects').all().map((s) => s.id));

  const txn = db.transaction(() => {
    db.prepare('UPDATE users SET class_id = ?, onboarded = 1 WHERE id = ?').run(classId, req.user.id);
    db.prepare('DELETE FROM user_subject_ratings WHERE user_id = ?').run(req.user.id);
    const insert = db.prepare('INSERT INTO user_subject_ratings (user_id, subject_id, level) VALUES (?, ?, ?)');
    Object.entries(ratings).forEach(([subjectId, level]) => {
      const sid = Number(subjectId);
      if (subjectIds.has(sid) && validLevels.has(level)) insert.run(req.user.id, sid, level);
    });
  });
  txn();

  const routine = generateRoutine(req.user.id);
  res.json({ onboarded: true, routine });
});

// GET /api/users/me/routine — full week, grouped by day (0=Sun..6=Sat)
router.get('/me/routine', requireAuth, (req, res) => {
  res.json(getRoutine(req.user.id));
});

// POST /api/users/me/routine/regenerate — recompute from current ratings
router.post('/me/routine/regenerate', requireAuth, (req, res) => {
  res.json(generateRoutine(req.user.id));
});

// GET /api/users/me/routine/today — today's items + which are already checked off
router.get('/me/routine/today', requireAuth, (req, res) => {
  const today = todayStr();
  const dayOfWeek = new Date().getDay();
  const rows = db.prepare(`
    SELECT ri.*, s.name AS subject_name,
      (SELECT 1 FROM routine_checks rc WHERE rc.routine_item_id = ri.id AND rc.user_id = ? AND rc.checked_date = ?) AS checked
    FROM routine_items ri
    JOIN subjects s ON s.id = ri.subject_id
    WHERE ri.user_id = ? AND ri.day_of_week = ?
    ORDER BY ri.id
  `).all(req.user.id, today, req.user.id, dayOfWeek);

  res.json(rows.map((r) => ({
    id: r.id, subject: r.subject_name, focusLevel: r.focus_level,
    durationMins: r.duration_mins, tip: r.tip, checked: !!r.checked,
  })));
});

// POST /api/users/me/routine/items/:id/check — mark today's slot done, small reputation bump
router.post('/me/routine/items/:id/check', requireAuth, (req, res) => {
  const item = db.prepare('SELECT * FROM routine_items WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!item) return res.status(404).json({ error: 'Routine item not found' });
  const today = todayStr();
  const already = db.prepare('SELECT 1 FROM routine_checks WHERE user_id = ? AND routine_item_id = ? AND checked_date = ?')
    .get(req.user.id, item.id, today);
  if (already) return res.json({ alreadyChecked: true });

  db.prepare('INSERT INTO routine_checks (user_id, routine_item_id, checked_date) VALUES (?, ?, ?)')
    .run(req.user.id, item.id, today);
  db.prepare('UPDATE users SET reputation = reputation + 2 WHERE id = ?').run(req.user.id);
  const streak = touchStreak(req.user.id);
  res.json({ checked: true, pointsEarned: 2, streak });
});

module.exports = router;
