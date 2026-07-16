/* ============================================================
   EduVerse — routes/liveClasses.js
   Student-facing: list live & recorded classes for a Class.
   Admin authoring lives in routes/admin.js.
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');

const router = express.Router();

function toJson(c) {
  return {
    id: c.id,
    title: c.title,
    description: c.description,
    type: c.type,
    linkUrl: c.link_url,
    scheduledAt: c.scheduled_at,
    durationMins: c.duration_mins,
    isPast: new Date(c.scheduled_at).getTime() + c.duration_mins * 60000 < Date.now(),
  };
}

// GET /api/classes/:id/live-classes
router.get('/:id/live-classes', (req, res) => {
  const rows = db.prepare('SELECT * FROM live_classes WHERE class_id = ? ORDER BY scheduled_at DESC').all(req.params.id);
  res.json(rows.map(toJson));
});

module.exports = router;
