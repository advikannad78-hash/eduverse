/* ============================================================
   StudentHub — routes/resources.js
   ============================================================ */

const express = require('express');
const fs = require('fs');
const path = require('path');
const { db } = require('../db/connection');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { upload, fileTypeFromMime } = require('../middleware/upload');
const { awardUploadCredit } = require('../db/notify');

const router = express.Router();
const ALLOWED_CATEGORIES = new Set(['notes', 'questionBank', 'formulaSheet', 'previousTests']);

function resourceToJson(r, userId) {
  const liked = userId ? !!db.prepare('SELECT 1 FROM resource_likes WHERE user_id = ? AND resource_id = ?').get(userId, r.id) : false;
  const bookmarked = userId ? !!db.prepare('SELECT 1 FROM resource_bookmarks WHERE user_id = ? AND resource_id = ?').get(userId, r.id) : false;
  const likeCount = db.prepare('SELECT COUNT(*) AS n FROM resource_likes WHERE resource_id = ?').get(r.id).n;
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    user: r.username,
    date: r.created_at.slice(0, 10),
    rating: r.rating_count > 0 ? Math.round((r.rating_sum / r.rating_count) * 10) / 10 : null,
    downloads: r.downloads,
    pages: r.pages,
    fileType: r.file_type,
    pinned: !!r.pinned,
    status: r.status,
    liked, bookmarked, likeCount,
  };
}

function loadChapterOr404(req, res) {
  const chapter = db.prepare('SELECT * FROM chapters WHERE id = ?').get(req.params.chapterId);
  if (!chapter) { res.status(404).json({ error: 'Chapter not found' }); return null; }
  return chapter;
}

// GET /api/chapters/:chapterId/resources?category=notes
router.get('/chapters/:chapterId/resources', optionalAuth, (req, res) => {
  const chapter = loadChapterOr404(req, res);
  if (!chapter) return;
  const category = req.query.category;
  const isAdmin = req.user && req.user.role === 'admin';
  const statusFilter = isAdmin ? '' : `AND r.status = 'approved'`;

  let sql = `
    SELECT r.*, u.username FROM resources r
    JOIN users u ON u.id = r.uploader_id
    WHERE r.chapter_id = ? ${statusFilter}
  `;
  const params = [chapter.id];
  if (category && category !== 'pinned') {
    sql += ' AND r.category = ?';
    params.push(category);
  }
  if (category === 'pinned') sql += ' AND r.pinned = 1';
  sql += ' ORDER BY r.created_at DESC';

  const rows = db.prepare(sql).all(...params);
  res.json(rows.map((r) => resourceToJson(r, req.user && req.user.id)));
});

// GET /api/chapters/:chapterId/resources/stats
router.get('/chapters/:chapterId/resources/stats', (req, res) => {
  const chapter = loadChapterOr404(req, res);
  if (!chapter) return;
  const rows = db.prepare(`SELECT * FROM resources WHERE chapter_id = ? AND status = 'approved'`).all(chapter.id);
  const totalDownloads = rows.reduce((s, r) => s + r.downloads, 0);
  const rated = rows.filter((r) => r.rating_count > 0);
  const avgRating = rated.length
    ? Math.round((rated.reduce((s, r) => s + r.rating_sum / r.rating_count, 0) / rated.length) * 10) / 10
    : null;
  const contributors = new Set(rows.map((r) => r.uploader_id)).size;
  const byCategory = { notes: 0, questionBank: 0, formulaSheet: 0, previousTests: 0 };
  rows.forEach((r) => { byCategory[r.category] = (byCategory[r.category] || 0) + 1; });
  const pinned = rows.filter((r) => r.pinned).length;
  res.json({ total: rows.length, totalDownloads, avgRating, contributors, byCategory, pinned });
});

// POST /api/classes/:classId/resources
// Multipart: file, title, category, anonymous, chapterName
// Finds-or-creates the chapter by name within that class, then uploads into it.
router.post('/classes/:classId/resources', requireAuth, upload.single('file'), (req, res) => {
  const cls = db.prepare('SELECT * FROM classes WHERE id = ?').get(req.params.classId);
  if (!cls) return res.status(404).json({ error: 'Class not found' });

  const { title, category } = req.body;
  const chapterName = (req.body.chapterName || '').trim();
  const anonymous = req.body.anonymous !== 'false';

  if (!req.file) return res.status(400).json({ error: 'A file is required' });
  if (!title || !title.trim()) return res.status(400).json({ error: 'Title is required' });
  if (!chapterName) return res.status(400).json({ error: 'Chapter name is required' });
  if (!ALLOWED_CATEGORIES.has(category)) return res.status(400).json({ error: 'Invalid category' });

  let chapter = db.prepare('SELECT * FROM chapters WHERE class_id = ? AND name = ? COLLATE NOCASE')
    .get(cls.id, chapterName);
  if (!chapter) {
    const info = db.prepare('INSERT INTO chapters (class_id, name) VALUES (?, ?)')
      .run(cls.id, chapterName);
    chapter = db.prepare('SELECT * FROM chapters WHERE id = ?').get(info.lastInsertRowid);
  }

  const fileType = fileTypeFromMime(req.file.mimetype);
  const pages = fileType === 'pdf' ? Math.max(1, Math.round(req.file.size / 45000)) : 1;

  const info = db.prepare(`
    INSERT INTO resources (chapter_id, uploader_id, title, category, file_path, file_type, file_size, pages, is_anonymous, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(chapter.id, req.user.id, title.trim(), category, req.file.filename, fileType, req.file.size, pages, anonymous ? 1 : 0);

  awardUploadCredit(req.user.id, title.trim(), chapter.name);

  const row = db.prepare(`
    SELECT r.*, u.username FROM resources r JOIN users u ON u.id = r.uploader_id WHERE r.id = ?
  `).get(info.lastInsertRowid);
  res.status(201).json({ ...resourceToJson(row, req.user.id), chapterId: chapter.id, chapterName: chapter.name });
});

// GET /api/resources/:id
router.get('/resources/:id', optionalAuth, (req, res) => {
  const row = db.prepare(`
    SELECT r.*, u.username FROM resources r JOIN users u ON u.id = r.uploader_id WHERE r.id = ?
  `).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Resource not found' });
  res.json(resourceToJson(row, req.user && req.user.id));
});

// POST /api/resources/:id/like — toggle
router.post('/resources/:id/like', requireAuth, (req, res) => {
  const resource = db.prepare('SELECT id FROM resources WHERE id = ?').get(req.params.id);
  if (!resource) return res.status(404).json({ error: 'Resource not found' });
  const existing = db.prepare('SELECT 1 FROM resource_likes WHERE user_id = ? AND resource_id = ?').get(req.user.id, resource.id);
  if (existing) {
    db.prepare('DELETE FROM resource_likes WHERE user_id = ? AND resource_id = ?').run(req.user.id, resource.id);
  } else {
    db.prepare('INSERT INTO resource_likes (user_id, resource_id) VALUES (?, ?)').run(req.user.id, resource.id);
  }
  const likeCount = db.prepare('SELECT COUNT(*) AS n FROM resource_likes WHERE resource_id = ?').get(resource.id).n;
  res.json({ liked: !existing, likeCount });
});

// POST /api/resources/:id/bookmark — toggle
router.post('/resources/:id/bookmark', requireAuth, (req, res) => {
  const resource = db.prepare('SELECT id FROM resources WHERE id = ?').get(req.params.id);
  if (!resource) return res.status(404).json({ error: 'Resource not found' });
  const existing = db.prepare('SELECT 1 FROM resource_bookmarks WHERE user_id = ? AND resource_id = ?').get(req.user.id, resource.id);
  if (existing) {
    db.prepare('DELETE FROM resource_bookmarks WHERE user_id = ? AND resource_id = ?').run(req.user.id, resource.id);
  } else {
    db.prepare('INSERT INTO resource_bookmarks (user_id, resource_id) VALUES (?, ?)').run(req.user.id, resource.id);
  }
  res.json({ bookmarked: !existing });
});

// GET /api/resources/:id/download
router.get('/resources/:id/download', optionalAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM resources WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Resource not found' });
  const isOwnerOrAdmin = req.user && (req.user.id === row.uploader_id || req.user.role === 'admin' || req.user.role === 'semi_admin');
  if (row.status !== 'approved' && !isOwnerOrAdmin) {
    return res.status(403).json({ error: 'This resource is still awaiting approval' });
  }
  if (!row.file_path) return res.status(404).json({ error: 'No file attached to this demo resource' });

  const filePath = path.join(__dirname, '..', 'uploads', row.file_path);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File missing on server' });

  db.prepare('UPDATE resources SET downloads = downloads + 1 WHERE id = ?').run(row.id);
  res.download(filePath, `${row.title}${path.extname(row.file_path)}`);
});

// DELETE /api/resources/:id — owner or admin
router.delete('/resources/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM resources WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Resource not found' });
  if (row.uploader_id !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'semi_admin') {
    return res.status(403).json({ error: 'Not allowed to delete this resource' });
  }
  if (row.file_path) {
    const filePath = path.join(__dirname, '..', 'uploads', row.file_path);
    fs.unlink(filePath, () => {});
  }
  db.prepare('DELETE FROM resources WHERE id = ?').run(row.id);
  res.json({ deleted: true });
});

module.exports = router;
