-- ============================================================
-- StudentHub — Database Schema (SQLite)
-- Class -> Chapter -> Notes (no Section layer).
-- Plus: subject self-ratings, generated study routines, quizzes.
-- ============================================================

CREATE TABLE IF NOT EXISTS classes (
  id          TEXT PRIMARY KEY,       -- e.g. 'class8'
  name        TEXT NOT NULL,
  short_label TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'coming_soon', -- 'active' | 'coming_soon'
  gradient_from TEXT NOT NULL DEFAULT '#3A3F51',
  gradient_to   TEXT NOT NULL DEFAULT '#22242E',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  username       TEXT UNIQUE NOT NULL,          -- ghost handle, e.g. ghost-3391
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'student', -- 'student' | 'admin'
  status         TEXT NOT NULL DEFAULT 'active',  -- 'active' | 'banned'
  class_id       TEXT REFERENCES classes(id),      -- the student's own class
  reputation     INTEGER NOT NULL DEFAULT 0,
  contributions  INTEGER NOT NULL DEFAULT 0,
  streak_count   INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,                            -- 'YYYY-MM-DD', drives the streak
  onboarded      INTEGER NOT NULL DEFAULT 0,        -- has completed the weak/avg/strong picker
  show_on_leaderboard INTEGER NOT NULL DEFAULT 1,
  notifications_enabled INTEGER NOT NULL DEFAULT 1,
  default_anonymous INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at  TEXT
);

-- Chapters now live directly under a Class — no Section, no Subject.
-- Created by an admin (Content page) or automatically the first time a
-- student uploads a note under a new chapter name.
CREATE TABLE IF NOT EXISTS chapters (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(class_id, name)
);

CREATE TABLE IF NOT EXISTS resources (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id     INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  uploader_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  category       TEXT NOT NULL,        -- 'notes' | 'questionBank' | 'formulaSheet' | 'previousTests'
  file_path      TEXT NOT NULL,
  file_type      TEXT NOT NULL DEFAULT 'pdf', -- 'pdf' | 'img' | 'doc'
  file_size      INTEGER NOT NULL DEFAULT 0,
  pages          INTEGER NOT NULL DEFAULT 1,
  is_anonymous   INTEGER NOT NULL DEFAULT 1,
  status         TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected'
  pinned         INTEGER NOT NULL DEFAULT 0,
  rating_sum     INTEGER NOT NULL DEFAULT 0,
  rating_count   INTEGER NOT NULL DEFAULT 0,
  downloads      INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS resource_likes (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, resource_id)
);

CREATE TABLE IF NOT EXISTS resource_bookmarks (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, resource_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL DEFAULT 'info', -- 'credit' | 'published' | 'rejected' | 'routine' | 'quiz' | 'info'
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  read        INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------
-- Self-rating + fixed routine engine
-- ---------------------------------------------------------------

-- Fixed reference catalog of subjects used only for self-rating and
-- routine generation (independent of chapters/uploads).
CREATE TABLE IF NOT EXISTS subjects (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name  TEXT UNIQUE NOT NULL,
  is_core INTEGER NOT NULL DEFAULT 0 -- core subjects (Maths/Science) always get a foundation slot
);

CREATE TABLE IF NOT EXISTS user_subject_ratings (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  level      TEXT NOT NULL DEFAULT 'average', -- 'weak' | 'average' | 'strong'
  PRIMARY KEY (user_id, subject_id)
);

-- The generated fixed routine, persisted per user (not recomputed on every
-- page view — only when ratings change or the student regenerates it).
CREATE TABLE IF NOT EXISTS routine_items (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week   INTEGER NOT NULL,   -- 0=Sunday ... 6=Saturday
  subject_id    INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  focus_level   TEXT NOT NULL,      -- 'weak' | 'average' | 'strong' | 'foundation'
  duration_mins INTEGER NOT NULL,
  tip           TEXT NOT NULL,
  generated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS routine_checks (
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  routine_item_id INTEGER NOT NULL REFERENCES routine_items(id) ON DELETE CASCADE,
  checked_date TEXT NOT NULL, -- 'YYYY-MM-DD' — lets the same weekly slot be checked off each week
  PRIMARY KEY (user_id, routine_item_id, checked_date)
);

-- ---------------------------------------------------------------
-- Quizzes — admin-authored, per chapter
-- ---------------------------------------------------------------

CREATE TABLE IF NOT EXISTS quizzes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id  INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id      INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  question     TEXT NOT NULL,
  option_a     TEXT NOT NULL,
  option_b     TEXT NOT NULL,
  option_c     TEXT NOT NULL,
  option_d     TEXT NOT NULL,
  correct      TEXT NOT NULL,       -- 'A' | 'B' | 'C' | 'D'
  order_index  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id      INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score        INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  completed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------
-- Live & recorded classes
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS live_classes (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  type          TEXT NOT NULL DEFAULT 'live', -- 'live' | 'recorded'
  link_url      TEXT NOT NULL,
  scheduled_at  TEXT NOT NULL,
  duration_mins INTEGER NOT NULL DEFAULT 45,
  created_by    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------
-- Customer support tickets
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS support_tickets (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject     TEXT NOT NULL,
  message     TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open', -- 'open' | 'in_progress' | 'closed'
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS support_ticket_replies (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id   INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message     TEXT NOT NULL,
  is_staff    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_resources_chapter ON resources(chapter_id);
CREATE INDEX IF NOT EXISTS idx_resources_status ON resources(status);
CREATE INDEX IF NOT EXISTS idx_chapters_class ON chapters(class_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_routine_items_user ON routine_items(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON quiz_questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON quiz_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_chapter ON quizzes(chapter_id);
CREATE INDEX IF NOT EXISTS idx_live_classes_class ON live_classes(class_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_replies_ticket ON support_ticket_replies(ticket_id);
