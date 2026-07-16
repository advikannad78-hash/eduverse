/* ============================================================
   EduVerse — routes/admin.js
   Mounted behind requireStaff in server.js, so both Admins and
   Semi-Admins reach these handlers. Routes reserved for full
   Admins only (user management, class management, deleting
   quizzes/chapters, analytics) apply requireAdmin again here.
   ============================================================ */

const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db/connection');
const { requireAdmin } = require('../middleware/auth');
const { awardPublishBonus, notifyRejected } = require('../db/notify');

const router = express.Router();

/* ---------------------------------------------------------- *
 * Dashboard stats & analytics — Admin only
 * ---------------------------------------------------------- */
router.get('/stats', requireAdmin, (req, res) => {
  const totalUsers = db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role != 'admin'`).get().n;
  const totalResources = db.prepare('SELECT COUNT(*) AS n FROM resources').get().n;
  const pendingResources = db.prepare(`SELECT COUNT(*) AS n FROM resources WHERE status = 'pending'`).get().n;
  const totalDownloads = db.prepare('SELECT COALESCE(SUM(downloads),0) AS n FROM resources').get().n;
  const bannedUsers = db.prepare(`SELECT COUNT(*) AS n FROM users WHERE status = 'banned'`).get().n;
  const activeUsers = db.prepare(`
    SELECT COUNT(*) AS n FROM users WHERE role != 'admin' AND last_active_date >= date('now', '-7 days')
  `).get().n;
  const totalQuizzes = db.prepare('SELECT COUNT(*) AS n FROM quizzes').get().n;
  const olympiadParticipants = db.prepare(`
    SELECT COUNT(DISTINCT uploader_id) AS n FROM resources r
    JOIN chapters c ON c.id = r.chapter_id WHERE c.class_id = 'olympiad'
  `).get().n;
  const openTickets = db.prepare(`SELECT COUNT(*) AS n FROM support_tickets WHERE status != 'closed'`).get().n;
  const totalTickets = db.prepare('SELECT COUNT(*) AS n FROM support_tickets').get().n;

  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  const usersByDay = db.prepare(`
    SELECT date(created_at) AS d, COUNT(*) AS n FROM users
    WHERE created_at >= date('now', '-14 days') GROUP BY d
  `).all();
  const uploadsByDay = db.prepare(`
    SELECT date(created_at) AS d, COUNT(*) AS n FROM resources
    WHERE created_at >= date('now', '-14 days') GROUP BY d
  `).all();
  const uMap = Object.fromEntries(usersByDay.map((r) => [r.d, r.n]));
  const rMap = Object.fromEntries(uploadsByDay.map((r) => [r.d, r.n]));

  const topChapters = db.prepare(`
    SELECT c.name AS name, cl.name AS class_name, COUNT(r.id) AS n
    FROM resources r
    JOIN chapters c ON c.id = r.chapter_id
    JOIN classes cl ON cl.id = c.class_id
    GROUP BY c.id ORDER BY n DESC LIMIT 6
  `).all();

  res.json({
    totalUsers, totalResources, pendingResources, totalDownloads, bannedUsers,
    activeUsers, totalQuizzes, olympiadParticipants, openTickets, totalTickets,
    newUsersByDay: days.map((d) => ({ date: d, count: uMap[d] || 0 })),
    uploadsByDay: days.map((d) => ({ date: d, count: rMap[d] || 0 })),
    topChapters: topChapters.map((c) => ({ name: c.name, count: c.n })),
  });
});

/* ---------------------------------------------------------- *
 * User management
 * ---------------------------------------------------------- */
router.get('/users', requireAdmin, (req, res) => {
  const { search = '', status = '', role = '' } = req.query;
  let sql = `SELECT id, username, role, status, reputation, contributions, created_at, last_login_at,
             (SELECT COUNT(*) FROM resources WHERE uploader_id = users.id) AS uploads
             FROM users WHERE 1=1`;
  const params = [];
  if (search) { sql += ' AND username LIKE ?'; params.push(`%${search}%`); }
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (role) { sql += ' AND role = ?'; params.push(role); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

router.patch('/users/:id', requireAdmin, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'admin' && req.body.status === 'banned') {
    return res.status(400).json({ error: 'Cannot ban an admin account' });
  }
  const fields = [];
  const values = [];
  if (req.body.status && ['active', 'banned'].includes(req.body.status)) { fields.push('status = ?'); values.push(req.body.status); }
  if (req.body.role && ['student', 'semi_admin', 'admin'].includes(req.body.role)) { fields.push('role = ?'); values.push(req.body.role); }
  if (!fields.length) return res.status(400).json({ error: 'Nothing to update' });
  values.push(user.id);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  res.json({ updated: true });
});

router.delete('/users/:id', requireAdmin, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ error: 'Cannot delete an admin account' });
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  res.json({ deleted: true });
});

/* ---------------------------------------------------------- *
 * Resource moderation
 * ---------------------------------------------------------- */
router.get('/resources', (req, res) => {
  const { status = '', category = '', classId = '' } = req.query;
  let sql = `
    SELECT r.*, u.username, cl.name AS class_name, c.name AS chapter_name
    FROM resources r
    JOIN users u ON u.id = r.uploader_id
    JOIN chapters c ON c.id = r.chapter_id
    JOIN classes cl ON cl.id = c.class_id
    WHERE 1=1
  `;
  const params = [];
  if (status) { sql += ' AND r.status = ?'; params.push(status); }
  if (category) { sql += ' AND r.category = ?'; params.push(category); }
  if (classId) { sql += ' AND cl.id = ?'; params.push(classId); }
  sql += ' ORDER BY r.created_at DESC LIMIT 300';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map((r) => ({
    id: r.id, title: r.title, category: r.category, status: r.status, pinned: !!r.pinned,
    fileType: r.file_type, downloads: r.downloads, createdAt: r.created_at,
    uploader: r.username, class: r.class_name, chapter: r.chapter_name,
  })));
});

router.patch('/resources/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM resources WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Resource not found' });
  const fields = [];
  const values = [];
  const statusChanging = req.body.status && ['pending', 'approved', 'rejected'].includes(req.body.status) && req.body.status !== row.status;
  if (req.body.status && ['pending', 'approved', 'rejected'].includes(req.body.status)) {
    fields.push('status = ?'); values.push(req.body.status);
  }
  if (typeof req.body.pinned === 'boolean') { fields.push('pinned = ?'); values.push(req.body.pinned ? 1 : 0); }
  if (!fields.length) return res.status(400).json({ error: 'Nothing to update' });
  values.push(row.id);
  db.prepare(`UPDATE resources SET ${fields.join(', ')} WHERE id = ?`).run(...values);

  if (statusChanging && req.body.status === 'approved') awardPublishBonus(row.uploader_id, row.title);
  if (statusChanging && req.body.status === 'rejected') notifyRejected(row.uploader_id, row.title);

  res.json({ updated: true });
});

/* ---------------------------------------------------------- *
 * Content management — classes
 * ---------------------------------------------------------- */
router.get('/classes', (req, res) => {
  res.json(db.prepare('SELECT * FROM classes ORDER BY sort_order').all());
});
router.post('/classes', requireAdmin, (req, res) => {
  const { id, name, shortLabel, status = 'coming_soon', gradientFrom = '#3A3F51', gradientTo = '#22242E' } = req.body;
  if (!id || !name || !shortLabel) return res.status(400).json({ error: 'id, name and shortLabel are required' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order),-1) AS n FROM classes').get().n;
  db.prepare(`INSERT INTO classes (id, name, short_label, status, gradient_from, gradient_to, sort_order) VALUES (?,?,?,?,?,?,?)`)
    .run(id, name, shortLabel, status, gradientFrom, gradientTo, maxOrder + 1);
  res.status(201).json({ created: true });
});
router.patch('/classes/:id', requireAdmin, (req, res) => {
  const c = db.prepare('SELECT * FROM classes WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Class not found' });
  const { name, shortLabel, status, gradientFrom, gradientTo } = req.body;
  db.prepare(`UPDATE classes SET name=COALESCE(?,name), short_label=COALESCE(?,short_label),
    status=COALESCE(?,status), gradient_from=COALESCE(?,gradient_from), gradient_to=COALESCE(?,gradient_to) WHERE id=?`)
    .run(name, shortLabel, status, gradientFrom, gradientTo, req.params.id);
  res.json({ updated: true });
});
router.delete('/classes/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM classes WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

/* ---------------------------------------------------------- *
 * Content management — chapters (scoped to class only)
 * ---------------------------------------------------------- */
router.get('/chapters', (req, res) => {
  const { classId } = req.query;
  let sql = `
    SELECT ch.*, cl.name AS class_name
    FROM chapters ch
    JOIN classes cl ON cl.id = ch.class_id
    WHERE 1=1
  `;
  const params = [];
  if (classId) { sql += ' AND ch.class_id = ?'; params.push(classId); }
  sql += ' ORDER BY cl.sort_order, ch.name';
  res.json(db.prepare(sql).all(...params));
});
router.post('/chapters', (req, res) => {
  const { classId, name } = req.body;
  if (!classId || !name) return res.status(400).json({ error: 'classId and name are required' });
  try {
    db.prepare('INSERT INTO chapters (class_id, name) VALUES (?,?)').run(classId, name.trim());
    res.status(201).json({ created: true });
  } catch (e) { res.status(409).json({ error: 'That chapter name already exists for this class' }); }
});
router.patch('/chapters/:id', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  db.prepare('UPDATE chapters SET name = ? WHERE id = ?').run(name.trim(), req.params.id);
  res.json({ updated: true });
});
router.delete('/chapters/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM chapters WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

/* ---------------------------------------------------------- *
 * Quizzes — admin authoring (per chapter)
 * ---------------------------------------------------------- */
router.get('/quizzes', (req, res) => {
  const { chapterId } = req.query;
  let sql = `
    SELECT q.*, c.name AS chapter_name, cl.name AS class_name
    FROM quizzes q
    JOIN chapters c ON c.id = q.chapter_id
    JOIN classes cl ON cl.id = c.class_id
    WHERE 1=1
  `;
  const params = [];
  if (chapterId) { sql += ' AND q.chapter_id = ?'; params.push(chapterId); }
  sql += ' ORDER BY q.created_at DESC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map((q) => {
    const count = db.prepare('SELECT COUNT(*) AS n FROM quiz_questions WHERE quiz_id = ?').get(q.id).n;
    return { id: q.id, title: q.title, chapterId: q.chapter_id, chapterName: q.chapter_name, className: q.class_name, questionCount: count };
  }));
});
router.post('/quizzes', (req, res) => {
  const { chapterId, title } = req.body;
  if (!chapterId || !title) return res.status(400).json({ error: 'chapterId and title are required' });
  const info = db.prepare('INSERT INTO quizzes (chapter_id, title) VALUES (?, ?)').run(chapterId, title.trim());
  res.status(201).json({ id: info.lastInsertRowid, created: true });
});
router.delete('/quizzes/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM quizzes WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

router.get('/quizzes/:id/questions', (req, res) => {
  const rows = db.prepare('SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY order_index, id').all(req.params.id);
  res.json(rows.map((q) => ({
    id: q.id, question: q.question, optionA: q.option_a, optionB: q.option_b,
    optionC: q.option_c, optionD: q.option_d, correct: q.correct,
  })));
});
router.post('/quizzes/:id/questions', (req, res) => {
  const { question, optionA, optionB, optionC, optionD, correct } = req.body;
  if (!question || !optionA || !optionB || !optionC || !optionD || !['A', 'B', 'C', 'D'].includes(correct)) {
    return res.status(400).json({ error: 'question, all four options, and a valid correct option (A-D) are required' });
  }
  const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index),-1) AS n FROM quiz_questions WHERE quiz_id = ?').get(req.params.id).n;
  db.prepare(`
    INSERT INTO quiz_questions (quiz_id, question, option_a, option_b, option_c, option_d, correct, order_index)
    VALUES (?,?,?,?,?,?,?,?)
  `).run(req.params.id, question.trim(), optionA, optionB, optionC, optionD, correct, maxOrder + 1);
  res.status(201).json({ created: true });
});
router.delete('/questions/:id', (req, res) => {
  db.prepare('DELETE FROM quiz_questions WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

/* ---------------------------------------------------------- *
 * Live & recorded classes — staff can create/edit, admin deletes
 * ---------------------------------------------------------- */
router.get('/live-classes', (req, res) => {
  const { classId } = req.query;
  let sql = `SELECT lc.*, cl.name AS class_name FROM live_classes lc JOIN classes cl ON cl.id = lc.class_id WHERE 1=1`;
  const params = [];
  if (classId) { sql += ' AND lc.class_id = ?'; params.push(classId); }
  sql += ' ORDER BY lc.scheduled_at DESC';
  res.json(db.prepare(sql).all(...params));
});
router.post('/live-classes', (req, res) => {
  const { classId, title, description = '', type = 'live', linkUrl, scheduledAt, durationMins = 45 } = req.body;
  if (!classId || !title || !linkUrl || !scheduledAt) {
    return res.status(400).json({ error: 'classId, title, linkUrl and scheduledAt are required' });
  }
  db.prepare(`
    INSERT INTO live_classes (class_id, title, description, type, link_url, scheduled_at, duration_mins, created_by)
    VALUES (?,?,?,?,?,?,?,?)
  `).run(classId, title.trim(), description.trim(), type, linkUrl.trim(), scheduledAt, durationMins, req.user.id);
  res.status(201).json({ created: true });
});
router.delete('/live-classes/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM live_classes WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

/* ---------------------------------------------------------- *
 * Support tickets — Admin only (Semi-Admins cannot reply)
 * ---------------------------------------------------------- */
router.get('/support/tickets', requireAdmin, (req, res) => {
  const { status = '' } = req.query;
  let sql = `SELECT t.*, u.username FROM support_tickets t JOIN users u ON u.id = t.user_id WHERE 1=1`;
  const params = [];
  if (status) { sql += ' AND t.status = ?'; params.push(status); }
  sql += ' ORDER BY t.created_at DESC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map((t) => ({
    id: t.id, subject: t.subject, message: t.message, status: t.status,
    createdAt: t.created_at, username: t.username,
  })));
});
router.get('/support/tickets/:id', requireAdmin, (req, res) => {
  const ticket = db.prepare(`
    SELECT t.*, u.username FROM support_tickets t JOIN users u ON u.id = t.user_id WHERE t.id = ?
  `).get(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const replies = db.prepare(`
    SELECT r.*, u.username FROM support_ticket_replies r JOIN users u ON u.id = r.sender_id
    WHERE r.ticket_id = ? ORDER BY r.created_at
  `).all(ticket.id);
  res.json({
    id: ticket.id, subject: ticket.subject, message: ticket.message, status: ticket.status,
    createdAt: ticket.created_at, username: ticket.username,
    replies: replies.map((r) => ({ id: r.id, message: r.message, isStaff: !!r.is_staff, username: r.username, createdAt: r.created_at })),
  });
});
router.post('/support/tickets/:id/replies', requireAdmin, (req, res) => {
  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const { message } = req.body || {};
  if (!message || !message.trim()) return res.status(400).json({ error: 'Message is required' });
  db.prepare('INSERT INTO support_ticket_replies (ticket_id, sender_id, message, is_staff) VALUES (?, ?, ?, 1)')
    .run(ticket.id, req.user.id, message.trim());
  db.prepare(`UPDATE support_tickets SET status = 'in_progress' WHERE id = ?`).run(ticket.id);
  res.status(201).json({ created: true });
});
router.patch('/support/tickets/:id', requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['open', 'in_progress', 'closed'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE support_tickets SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ updated: true });
});

/* ---------------------------------------------------------- *
 * Admin account management (change own password)
 * ---------------------------------------------------------- */
router.post('/change-password', (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 4) return res.status(400).json({ error: 'New password must be at least 4 characters' });
  const admin = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(currentPassword || '', admin.password_hash)) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }
  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, admin.id);
  res.json({ updated: true });
});

module.exports = router;
