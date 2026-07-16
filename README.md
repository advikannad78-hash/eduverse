# EduVerse

A complete learning ecosystem for Classes 6–12 (plus Olympiad) — real
Express + SQLite backend, vanilla HTML/CSS/JS frontend, and a full admin
console with three permission tiers. No React, no Bootstrap, no AI for
the routine engine — a small, readable Node app plus a deterministic
rules engine.

Flow: **Class → Chapter → Notes / Quizzes**, plus **Live & Recorded
Classes**, a **fixed personalized study routine**, and **Support
Tickets**. After creating an account, every student picks their class
and self-rates each subject as weak/average/strong — that instantly
generates a weekly study routine (rule-based, not AI) with Maths and
Science always guaranteed a foundation slot.

## Run it

Requires [Node.js](https://nodejs.org) 18+.

```bash
cd EduVerse
npm install
npm start
```

Then open:

- **Student site:** http://localhost:5000
- **Admin console:** http://localhost:5000/admin

> **Upgrading from an older copy of this project?** The schema changed
> again (new tables for live classes and support tickets, plus a
> `semi_admin` role). Delete your old `data/studenthub.db` before
> starting this version.

The database starts **empty** apart from structural data (Classes 6–12
+ Olympiad, the subject-rating catalog, and the admin account) — no
demo students, no demo content.

### Default admin login

```
username: admin
password: admin123
```

**Change this immediately** — either edit `.env` (copy `.env.example`
first) before the first run, or log in and change it from Admin
Console → Settings.

## Configuration

Copy `.env.example` to `.env` to override any of:

```
PORT=5000
JWT_SECRET=replace-with-a-long-random-string   # change in production
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

## Three permission tiers

| | Student | Semi-Admin | Admin |
|---|---|---|---|
| Notes, quizzes, routine, live classes | ✅ (as a learner) | ✅ | ✅ |
| Create/edit chapters, quizzes, questions | ❌ | ✅ | ✅ |
| Moderate resources (approve/reject/pin/delete) | ❌ | ✅ | ✅ |
| Schedule live/recorded classes | ❌ | ✅ | ✅ |
| Delete quizzes / chapters | ❌ | ❌ | ✅ |
| User management (ban/promote/delete) | ❌ | ❌ | ✅ |
| Class management (create/toggle active) | ❌ | ❌ | ✅ |
| Analytics dashboard | ❌ | ❌ | ✅ |
| Reply to support tickets | ❌ | ❌ | ✅ |

Promote a student to Semi-Admin (or an existing Semi-Admin to full
Admin) from Admin Console → Users. The backend enforces every boundary
above with middleware (`requireAdmin` / `requireStaff`) — the admin UI
just hides buttons a Semi-Admin can't use; it isn't the real security
layer.

## Light / dark theme

Every color in the CSS is a custom property (`--bg`, `--text-primary`,
etc.), so the whole app reskins from one `data-theme="light"` attribute
on `<html>` — see the token overrides in `public/css/style.css`. Toggle
from the sun/moon icon in any topbar, or the labeled switch in Settings.
Preference is saved to `localStorage` and applied via a tiny blocking
script in each page's `<head>` so there's no flash of the wrong theme.

## Project structure

```
server.js                 Express app: mounts the API + serves both frontends
db/schema.sql               SQLite table definitions
db/connection.js             Opens/creates data/studenthub.db
db/seed.js                   Seeds classes, subject catalog, admin account only
db/notify.js                 Inbox notifications + credit-point awarding
db/routine.js                 The fixed (non-AI) routine generator
middleware/auth.js            JWT auth (requireAuth / requireStaff / requireAdmin)
middleware/upload.js          Multer config for resource file uploads
routes/                       REST API (auth, classes, chapters, resources,
                              subjects/ratings, quizzes, live classes, support,
                              users, admin)
uploads/                       Uploaded resource files land here
public/                        Student-facing site (served at /)
admin/                         Admin console (served at /admin)
seed/                          Source JSON used only to seed classes
```

## Onboarding & the fixed routine

Right after creating an account, a student picks their class (6–12) and
rates Mathematics, Science, English, Hindi, Social Science, Sanskrit,
and Computer as **Weak / Average / Strong**. `db/routine.js` then
applies fixed rules — no AI call, same ratings always produce the same
shape of plan:

| Rating | Sessions/week | Duration | Intent |
|---|---|---|---|
| Weak | 2 | 45 min | Deep focus, revisit basics |
| Average | 1 | 30 min | Steady practice |
| Strong | 1 | 20 min | Light revision, stay sharp |
| Foundation (Maths/Science, if not already "weak") | +1 | 25 min | Guaranteed core-subject upkeep |

Check off today's items from the dashboard's "Today's Focus" widget or
the full week at `/routine.html` — each check-in earns points and builds
a daily streak.

## Credit points, streaks, levels & Inbox

- **+10** for sharing a note, **+5** more if an admin publishes it.
- **+3** per correct quiz answer, **+5** for completing a quiz.
- **+2** for checking off a routine item, which also bumps the streak.
- Reputation converts to a **Level** (`level = reputation / 100`), shown
  with a progress bar on the dashboard and profile.
- All of the above post to the **Inbox**, alongside a personalized
  routine tip every 5th contribution.

## What the admin console can do

- **Dashboard** (Admin only) — students, active-in-7-days, resources,
  pending review, downloads, quizzes created, Olympiad participants,
  open support tickets, a 14-day uploads/signups chart, top chapters.
- **Users** (Admin only) — search/filter, ban/unban, promote to
  Semi-Admin or Admin, demote, delete accounts.
- **Resources** (Staff) — moderation queue: view the file before
  deciding, approve/reject, pin/unpin, delete.
- **Content** (Staff for Chapters; Admin only for Classes) — toggle a
  class active/coming-soon, add/rename/delete chapters.
- **Quizzes** (Staff create/edit; Admin deletes) — pick a class →
  chapter, create a quiz, add multiple-choice questions with the
  correct answer marked.
- **Live Classes** (Staff schedule; Admin deletes) — add a live session
  or a recording link per class; students see it under Live Classes.
- **Support** (Admin only) — view every ticket, reply, change status.
- **Settings** — change the admin password, toggle theme.

## API overview

All endpoints are under `/api`. Auth is a JWT bearer token
(`Authorization: Bearer <token>`) returned from `/api/auth/login` or
`/api/auth/register`.

```
POST   /api/auth/register            { password, handle? }
POST   /api/auth/login               { username, password }
GET    /api/auth/me

GET    /api/classes
GET    /api/classes/:id/chapters
POST   /api/classes/:id/chapters            { name }
GET    /api/chapters/:id
GET    /api/classes/:id/live-classes

GET    /api/chapters/:chapterId/resources?category=notes
GET    /api/chapters/:chapterId/resources/stats
POST   /api/classes/:classId/resources
       (multipart: file, title, category, anonymous, chapterName — finds-or-creates the chapter)
GET    /api/resources/:id
POST   /api/resources/:id/like
POST   /api/resources/:id/bookmark
GET    /api/resources/:id/download
DELETE /api/resources/:id                     (owner, Semi-Admin, or Admin)

GET    /api/subjects                          (fixed rating catalog)
GET    /api/users/me/ratings
POST   /api/users/me/ratings                  { classId, ratings: { [subjectId]: level } }
GET    /api/users/me/routine
GET    /api/users/me/routine/today
POST   /api/users/me/routine/regenerate
POST   /api/users/me/routine/items/:id/check

GET    /api/chapters/:chapterId/quizzes
GET    /api/quizzes/:id
POST   /api/quizzes/:id/attempt               { answers: { [questionId]: 'A'|'B'|'C'|'D' } }

GET    /api/support/tickets                   (mine)
POST   /api/support/tickets                   { subject, message }
GET    /api/support/tickets/:id
POST   /api/support/tickets/:id/replies       { message }

GET    /api/users/me/profile
PATCH  /api/users/me/settings
POST   /api/users/me/regenerate               (new random Ghost ID)
GET    /api/leaderboard

GET    /api/notifications
GET    /api/notifications/unread-count
PATCH  /api/notifications/:id/read
POST   /api/notifications/read-all

# staff-only (Admin or Semi-Admin):
GET|PATCH             /api/admin/resources[/:id]
GET|POST|PATCH        /api/admin/chapters[/:id]
GET|POST|PATCH        /api/admin/quizzes[/:id], /api/admin/quizzes/:id/questions
DELETE                /api/admin/questions/:id
GET|POST              /api/admin/live-classes

# admin-only:
GET    /api/admin/stats
GET|PATCH|DELETE       /api/admin/users[/:id]
GET|POST|PATCH|DELETE  /api/admin/classes[/:id]
DELETE                 /api/admin/chapters/:id, /api/admin/quizzes/:id, /api/admin/live-classes/:id
GET|POST|PATCH         /api/admin/support/tickets[/:id]
POST   /api/admin/change-password
```

## Notes / known limitations

- SQLite (`better-sqlite3`) — no separate database server to install.
  Swap in Postgres later by replacing `db/connection.js` if you outgrow it.
- Uploaded files are stored on local disk under `/uploads` (not
  committed; not served directly — downloads go through
  `/api/resources/:id/download` so pending/rejected files stay gated).
- Community messaging/discussions is intentionally not built in this
  pass — the rest of this spec (real-time chat vs. a message board) is
  a large enough decision to warrant its own pass.
- Basic hardening is in place (helmet, gzip compression, rate-limited
  auth endpoints, JSON 404s) but there's still no email verification —
  there's no email at all, by design.
