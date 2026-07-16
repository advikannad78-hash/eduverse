/* ============================================================
   StudentHub — server.js
   Single Express server: REST API + student frontend (/) +
   admin dashboard (/admin). SQLite via better-sqlite3, no
   external database service required.
   ============================================================ */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { seed } = require('./db/seed');
const { requireAuth, requireStaff } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const classesRoutes = require('./routes/classes');
const chaptersRoutes = require('./routes/chapters');
const resourcesRoutes = require('./routes/resources');
const subjectsRoutes = require('./routes/subjects');
const quizzesRoutes = require('./routes/quizzes');
const usersRoutes = require('./routes/users');
const leaderboardRoutes = require('./routes/leaderboard');
const notificationsRoutes = require('./routes/notifications');
const liveClassesRoutes = require('./routes/liveClasses');
const supportRoutes = require('./routes/support');
const adminRoutes = require('./routes/admin');

// Make sure the DB exists and is seeded before the server starts handling requests.
seed();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet({
  // The frontend is plain HTML/CSS/JS with inline styles and a couple of
  // inline event handlers (admin logout button) plus a Google Fonts import —
  // a strict default CSP would break those without a larger rework, so it's
  // switched off here while keeping helmet's other protections
  // (X-Content-Type-Options, X-Frame-Options, HSTS, etc.) turned on.
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(compression());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Slow down brute-force login/register attempts without affecting normal use.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts — please wait a few minutes and try again.' },
});

// ---------------- API ----------------
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/classes', classesRoutes, liveClassesRoutes);
app.use('/api/chapters', chaptersRoutes); // direct chapter lookup by numeric id
app.use('/api/subjects', subjectsRoutes); // fixed rating catalog (Maths/Science/...) — not related to chapters
app.use('/api', resourcesRoutes); // exposes /api/classes/:id/resources (upload), /api/chapters/:id/resources (list), /api/resources/:id/*
app.use('/api', quizzesRoutes); // exposes /api/chapters/:id/quizzes, /api/quizzes/:id, /api/quizzes/:id/attempt
app.use('/api/users', usersRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/notifications', requireAuth, notificationsRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/admin', requireStaff, adminRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// ---------------- Static frontends ----------------
app.use('/admin', express.static(path.join(__dirname, 'admin')));
app.use(express.static(path.join(__dirname, 'public')));

// SPA-ish fallbacks: unmatched /admin/* -> admin login; everything else -> student index
app.get('/admin/*', (req, res) => res.sendFile(path.join(__dirname, 'admin', 'index.html')));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------------- Error handler ----------------
app.use((err, req, res, next) => {
  console.error(err);
  if (err.message && err.message.includes('Only PDF')) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  console.log(`\n  StudentHub server running:`);
  console.log(`  → Student site:  http://localhost:${PORT}`);
  console.log(`  → Admin console: http://localhost:${PORT}/admin\n`);
});
