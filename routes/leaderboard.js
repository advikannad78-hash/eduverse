/* ============================================================
   StudentHub — routes/leaderboard.js
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');

const router = express.Router();

// GET /api/leaderboard?limit=10
router.get('/', (req, res) => {
  const limit = Math.min(50, Number(req.query.limit) || 10);
  const rows = db.prepare(`
    SELECT username, reputation, contributions FROM users
    WHERE show_on_leaderboard = 1 AND role != 'admin'
    ORDER BY reputation DESC, contributions DESC
    LIMIT ?
  `).all(limit);
  res.json(rows.map((r) => ({ name: r.username, points: r.reputation * 5 + r.contributions })));
});

module.exports = router;
