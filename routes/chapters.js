/* ============================================================
   StudentHub — routes/chapters.js
   Direct chapter lookup by its numeric id — used by chapter.html
   once it already knows which chapter to open.
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');

const router = express.Router();

// GET /api/chapters/:id
router.get('/:id', (req, res) => {
  const chapter = db.prepare('SELECT * FROM chapters WHERE id = ?').get(req.params.id);
  if (!chapter) return res.status(404).json({ error: 'Chapter not found' });

  const cls = db.prepare('SELECT * FROM classes WHERE id = ?').get(chapter.class_id);
  const stats = db.prepare(`SELECT COUNT(*) AS total FROM resources WHERE chapter_id = ? AND status = 'approved'`).get(chapter.id);
  const quizCount = db.prepare('SELECT COUNT(*) AS n FROM quizzes WHERE chapter_id = ?').get(chapter.id).n;

  res.json({
    id: chapter.id,
    name: chapter.name,
    classId: chapter.class_id,
    className: cls ? cls.name : chapter.class_id,
    resourceCount: stats.total || 0,
    quizCount,
  });
});

module.exports = router;
