/* ============================================================
   StudentHub — db/routine.js
   Generates a fixed, rule-based weekly study routine from a
   student's self-rated subjects. No AI/LLM involved — purely
   deterministic rules, same input always produces the same
   shape of output. Core subjects (Maths/Science) always get at
   least a foundation-building slot even if rated "strong".
   ============================================================ */

const { db } = require('./connection');

const RULES = {
  weak:       { sessions: 2, duration: 45, tip: 'Focus deeply — revisit the basics and solve extra practice problems.' },
  average:    { sessions: 1, duration: 30, tip: 'Steady practice — review your notes and attempt a mixed problem set.' },
  strong:     { sessions: 1, duration: 20, tip: 'Quick revision — a few problems to stay sharp, don\'t let it slip.' },
  foundation: { sessions: 1, duration: 25, tip: 'Foundation builder — a core subject, keep the basics rock solid.' },
};

/** Regenerates and persists a user's weekly routine from their current
 *  self-ratings. Replaces any previously generated routine for that user. */
function generateRoutine(userId) {
  const subjects = db.prepare('SELECT * FROM subjects ORDER BY id').all();
  const ratings = db.prepare('SELECT subject_id, level FROM user_subject_ratings WHERE user_id = ?').all(userId);
  const ratingMap = Object.fromEntries(ratings.map((r) => [r.subject_id, r.level]));

  // Build the flat list of sessions to schedule.
  const sessions = [];
  subjects.forEach((s) => {
    const level = ratingMap[s.id] || 'average'; // unrated subjects default to average
    const rule = RULES[level];
    for (let i = 0; i < rule.sessions; i++) {
      sessions.push({ subjectId: s.id, focusLevel: level, duration: rule.duration, tip: rule.tip });
    }
    // Core subjects (Maths/Science) always get a guaranteed foundation slot,
    // unless they're already being treated as "weak" (which is more intensive anyway).
    if (s.is_core && level !== 'weak') {
      sessions.push({ subjectId: s.id, focusLevel: 'foundation', duration: RULES.foundation.duration, tip: RULES.foundation.tip });
    }
  });

  // Put weak/foundation sessions first so they get spread across the week
  // rather than clumping on the same day as everything else.
  const order = { weak: 0, foundation: 1, average: 2, strong: 3 };
  sessions.sort((a, b) => order[a.focusLevel] - order[b.focusLevel]);

  // Round-robin across the 7 days of the week (0=Sunday ... 6=Saturday),
  // skipping Sunday as a lighter/rest day when there's enough to spread out.
  const dayCycle = [1, 2, 3, 4, 5, 6, 0]; // Mon..Sat, Sun last
  const items = sessions.map((session, i) => ({
    ...session,
    day: dayCycle[i % dayCycle.length],
  }));

  const txn = db.transaction(() => {
    db.prepare('DELETE FROM routine_items WHERE user_id = ?').run(userId);
    const insert = db.prepare(`
      INSERT INTO routine_items (user_id, day_of_week, subject_id, focus_level, duration_mins, tip)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    items.forEach((it) => insert.run(userId, it.day, it.subjectId, it.focusLevel, it.duration, it.tip));
  });
  txn();

  return getRoutine(userId);
}

/** Returns the persisted routine, grouped by day, with subject names joined in. */
function getRoutine(userId) {
  const rows = db.prepare(`
    SELECT ri.*, s.name AS subject_name
    FROM routine_items ri
    JOIN subjects s ON s.id = ri.subject_id
    WHERE ri.user_id = ?
    ORDER BY ri.day_of_week, ri.id
  `).all(userId);

  const byDay = Array.from({ length: 7 }, () => []);
  rows.forEach((r) => {
    byDay[r.day_of_week].push({
      id: r.id,
      subject: r.subject_name,
      focusLevel: r.focus_level,
      durationMins: r.duration_mins,
      tip: r.tip,
    });
  });
  return byDay;
}

module.exports = { generateRoutine, getRoutine };
