/* ============================================================
   StudentHub — routes/subjects.js
   The fixed reference catalog of subjects (Mathematics, Science,
   English, ...) used only for the self-rating onboarding and the
   generated study routine. Not related to chapters/notes at all.
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');

const router = express.Router();

// GET /api/subjects
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, name, is_core FROM subjects ORDER BY id').all();
  res.json(rows.map((s) => ({ id: s.id, name: s.name, isCore: !!s.is_core })));
});

module.exports = router;
