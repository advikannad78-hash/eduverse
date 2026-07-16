/* ============================================================
   StudentHub — db/seed.js
   Idempotent seed: safe to run every boot. Populates classes,
   the fixed subject-rating catalog, and the admin account.
   No demo students, no demo chapters, no demo resources.
   ============================================================ */

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { db } = require('./connection');

const SEED_DIR = path.join(__dirname, '..', 'seed');
const readJSON = (name) => JSON.parse(fs.readFileSync(path.join(SEED_DIR, `${name}.json`), 'utf8'));

function seedClasses() {
  const classes = readJSON('classes');
  const stmt = db.prepare(`
    INSERT INTO classes (id, name, short_label, status, gradient_from, gradient_to, sort_order)
    VALUES (@id, @name, @short_label, @status, @gradient_from, @gradient_to, @sort_order)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, short_label=excluded.short_label
  `);
  classes.forEach((c, i) => stmt.run({
    id: c.id, name: c.name, short_label: c.shortLabel, status: c.status,
    gradient_from: c.gradient[0], gradient_to: c.gradient[1], sort_order: i,
  }));
}

// Fixed catalog used only for self-rating + routine generation.
// Mathematics and Science are marked "core" — they always get a
// guaranteed foundation slot in the generated routine.
const SUBJECT_CATALOG = [
  { name: 'Mathematics', core: 1 },
  { name: 'Science', core: 1 },
  { name: 'English', core: 0 },
  { name: 'Hindi', core: 0 },
  { name: 'Social Science', core: 0 },
  { name: 'Sanskrit', core: 0 },
  { name: 'Computer', core: 0 },
];

function seedSubjects() {
  const stmt = db.prepare(`
    INSERT INTO subjects (name, is_core) VALUES (?, ?)
    ON CONFLICT(name) DO UPDATE SET is_core = excluded.is_core
  `);
  SUBJECT_CATALOG.forEach((s) => stmt.run(s.name, s.core));
}

function ensureAdmin() {
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(adminUser);
  if (existing) return;
  const hash = bcrypt.hashSync(adminPass, 10);
  db.prepare(`
    INSERT INTO users (username, password_hash, role, reputation, contributions, onboarded)
    VALUES (?, ?, 'admin', 0, 0, 1)
  `).run(adminUser, hash);
}

function seed() {
  const txn = db.transaction(() => {
    seedClasses();
    seedSubjects();
    ensureAdmin();
  });
  txn();
  console.log('[seed] Database seeded/verified (classes 1-12 + Olympiad, subject catalog, admin only).');
}

module.exports = { seed };

if (require.main === module) {
  seed();
  process.exit(0);
}
