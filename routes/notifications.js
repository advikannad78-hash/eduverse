/* ============================================================
   StudentHub — routes/notifications.js
   Mounted with requireAuth already applied in server.js.
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');

const router = express.Router();

// GET /api/notifications
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50
  `).all(req.user.id);
  res.json(rows.map((n) => ({
    id: n.id, type: n.type, title: n.title, message: n.message,
    read: !!n.read, createdAt: n.created_at,
  })));
});

// GET /api/notifications/unread-count
router.get('/unread-count', (req, res) => {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0').get(req.user.id);
  res.json({ count: n });
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', (req, res) => {
  const row = db.prepare('SELECT * FROM notifications WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ error: 'Notification not found' });
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(row.id);
  res.json({ updated: true });
});

// POST /api/notifications/read-all
router.post('/read-all', (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ updated: true });
});

module.exports = router;
