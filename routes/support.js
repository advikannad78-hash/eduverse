/* ============================================================
   EduVerse — routes/support.js
   Student-facing customer support tickets. Admin-facing listing
   and replies live in routes/admin.js (only full Admins reply,
   per the Semi-Admin permission boundary).
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function ticketToJson(t) {
  return { id: t.id, subject: t.subject, message: t.message, status: t.status, createdAt: t.created_at };
}
function replyToJson(r) {
  return { id: r.id, message: r.message, isStaff: !!r.is_staff, createdAt: r.created_at };
}

// GET /api/support/tickets — my tickets
router.get('/tickets', (req, res) => {
  const rows = db.prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json(rows.map(ticketToJson));
});

// POST /api/support/tickets  { subject, message }
router.post('/tickets', (req, res) => {
  const { subject, message } = req.body || {};
  if (!subject || !subject.trim()) return res.status(400).json({ error: 'Subject is required' });
  if (!message || !message.trim()) return res.status(400).json({ error: 'Message is required' });
  const info = db.prepare('INSERT INTO support_tickets (user_id, subject, message) VALUES (?, ?, ?)')
    .run(req.user.id, subject.trim(), message.trim());
  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(ticketToJson(ticket));
});

// GET /api/support/tickets/:id — thread (must be mine)
router.get('/tickets/:id', (req, res) => {
  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const replies = db.prepare('SELECT * FROM support_ticket_replies WHERE ticket_id = ? ORDER BY created_at').all(ticket.id);
  res.json({ ...ticketToJson(ticket), replies: replies.map(replyToJson) });
});

// POST /api/support/tickets/:id/replies  { message } — student replying on their own open ticket
router.post('/tickets/:id/replies', (req, res) => {
  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  if (ticket.status === 'closed') return res.status(400).json({ error: 'This ticket is closed' });
  const { message } = req.body || {};
  if (!message || !message.trim()) return res.status(400).json({ error: 'Message is required' });

  db.prepare('INSERT INTO support_ticket_replies (ticket_id, sender_id, message, is_staff) VALUES (?, ?, ?, 0)')
    .run(ticket.id, req.user.id, message.trim());
  db.prepare(`UPDATE support_tickets SET status = 'open' WHERE id = ?`).run(ticket.id); // re-open on new student message
  res.status(201).json({ created: true });
});

module.exports = router;
