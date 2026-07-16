/* ============================================================
   StudentHub — db/notify.js
   Shared helper: send an inbox notification to a user, and
   award/track credit points (reputation) for contributions.
   Used by routes/resources.js (on upload) and routes/admin.js
   (on approve/reject).
   ============================================================ */

const { db } = require('./connection');

function notify(userId, type, title, message) {
  db.prepare(`
    INSERT INTO notifications (user_id, type, title, message)
    VALUES (?, ?, ?, ?)
  `).run(userId, type, title, message);
}

const ROUTINE_TIPS = [
  'Revise one chapter a day and take a 10-question self-quiz every third day.',
  'Re-read your own uploaded notes once a week — teaching sticks better than reading.',
  'Pair a Notes read-through with the matching Question Bank the same evening.',
  'Bookmark 3 resources from classmates and review them before your next test.',
  'Alternate subjects daily instead of cramming one — spaced revision beats marathons.',
];

/** Awards +10 credit points for a new upload and, every 5th contribution,
 *  drops a personalized routine tip into the user's inbox. */
function awardUploadCredit(userId, resourceTitle, chapterName) {
  db.prepare('UPDATE users SET contributions = contributions + 1, reputation = reputation + 10 WHERE id = ?').run(userId);
  notify(
    userId,
    'credit',
    '+10 credit points earned',
    `Thanks for sharing "${resourceTitle}" — it's awaiting admin review before it goes live.`
  );

  const user = db.prepare('SELECT contributions FROM users WHERE id = ?').get(userId);
  if (user && user.contributions > 0 && user.contributions % 5 === 0) {
    const tip = ROUTINE_TIPS[(user.contributions / 5 - 1) % ROUTINE_TIPS.length];
    notify(
      userId,
      'routine',
      `${user.contributions} contributions — here's a routine suggestion`,
      chapterName ? `Since you've been active in ${chapterName}: ${tip}` : tip
    );
  }
}

/** Awards a bonus +5 points when an admin publishes (approves) a resource. */
function awardPublishBonus(userId, resourceTitle) {
  db.prepare('UPDATE users SET reputation = reputation + 5 WHERE id = ?').run(userId);
  notify(
    userId,
    'published',
    'Note published — +5 bonus points',
    `"${resourceTitle}" was approved by an admin and is now live for your class.`
  );
}

function notifyRejected(userId, resourceTitle) {
  notify(
    userId,
    'rejected',
    'Note not approved',
    `"${resourceTitle}" wasn't approved for publishing. You can upload a clearer version any time.`
  );
}

module.exports = { notify, awardUploadCredit, awardPublishBonus, notifyRejected };
