/* ============================================================
   StudentHub — routes/classes.js
   Classes -> Chapters (no Section, no Subject browsing layer).
   Chapters are created by an admin (Admin Console -> Content)
   or automatically the first time a student uploads a note
   under a new chapter name within a class.
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');

const router = express.Router();

function classToJson(c, memberCount) {
  return {
    id: c.id,
    name: c.name,
    shortLabel: c.short_label,
    status: c.status,
    gradient: [c.gradient_from, c.gradient_to],
    members: memberCount || 0,
  };
}

function chapterToJson(ch) {
  const stats = db.prepare(`SELECT COUNT(*) AS total FROM resources WHERE chapter_id = ? AND status = 'approved'`).get(ch.id);
  return {
    id: ch.id,
    name: ch.name,
    resourceCount: stats.total || 0,
    progress: Math.min(100, (stats.total || 0) * 9),
  };
}

// GET /api/classes
router.get('/', (req, res) => {
  const classes = db.prepare('SELECT * FROM classes ORDER BY sort_order').all();
  res.json(classes.map((c) => {
    const members = db.prepare(`SELECT COUNT(*) AS n FROM users WHERE class_id = ? AND role != 'admin'`).get(c.id).n;
    return classToJson(c, members);
  }));
});

// GET /api/classes/:id
router.get('/:id', (req, res) => {
  const c = db.prepare('SELECT * FROM classes WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Class not found' });
  const members = db.prepare(`SELECT COUNT(*) AS n FROM users WHERE class_id = ? AND role != 'admin'`).get(c.id).n;
  res.json(classToJson(c, members));
});

// GET /api/classes/:id/chapters
router.get('/:id/chapters', (req, res) => {
  const cls = db.prepare('SELECT * FROM classes WHERE id = ?').get(req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  const chapters = db.prepare('SELECT * FROM chapters WHERE class_id = ? ORDER BY name').all(cls.id);
  res.json(chapters.map(chapterToJson));
});

// POST /api/classes/:id/chapters  { name }
// Admin can call this directly; the upload flow also calls it (find-or-create).
router.post('/:id/chapters', (req, res) => {
  const cls = db.prepare('SELECT * FROM classes WHERE id = ?').get(req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Chapter name is required' });

  const existing = db.prepare('SELECT * FROM chapters WHERE class_id = ? AND name = ? COLLATE NOCASE')
    .get(cls.id, name);
  if (existing) return res.status(200).json(chapterToJson(existing));

  const info = db.prepare('INSERT INTO chapters (class_id, name) VALUES (?, ?)').run(cls.id, name);
  const chapter = db.prepare('SELECT * FROM chapters WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(chapterToJson(chapter));
});

module.exports = router;
