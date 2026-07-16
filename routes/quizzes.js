/* ============================================================
   StudentHub — routes/quizzes.js
   Student-facing: list quizzes for a chapter, fetch questions
   (answers hidden), submit an attempt (scored server-side).
   Admin authoring lives in routes/admin.js.
   ============================================================ */

const express = require('express');
const { db } = require('../db/connection');
const { requireAuth } = require('../middleware/auth');
const { notify } = require('../db/notify');

const router = express.Router();

// GET /api/chapters/:chapterId/quizzes
router.get('/chapters/:chapterId/quizzes', (req, res) => {
  const quizzes = db.prepare('SELECT * FROM quizzes WHERE chapter_id = ? ORDER BY created_at DESC').all(req.params.chapterId);
  res.json(quizzes.map((q) => {
    const count = db.prepare('SELECT COUNT(*) AS n FROM quiz_questions WHERE quiz_id = ?').get(q.id).n;
    return { id: q.id, title: q.title, questionCount: count };
  }));
});

// GET /api/quizzes/:id — questions without the correct answer
router.get('/quizzes/:id', (req, res) => {
  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
  const questions = db.prepare('SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY order_index, id').all(quiz.id);
  res.json({
    id: quiz.id,
    title: quiz.title,
    chapterId: quiz.chapter_id,
    questions: questions.map((q) => ({
      id: q.id, question: q.question,
      options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
    })),
  });
});

// POST /api/quizzes/:id/attempt  { answers: { [questionId]: 'A'|'B'|'C'|'D' } }
router.post('/quizzes/:id/attempt', requireAuth, (req, res) => {
  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
  const questions = db.prepare('SELECT * FROM quiz_questions WHERE quiz_id = ?').all(quiz.id);
  const answers = (req.body && req.body.answers) || {};

  let score = 0;
  const results = questions.map((q) => {
    const given = answers[q.id];
    const isCorrect = given === q.correct;
    if (isCorrect) score += 1;
    return { questionId: q.id, correct: q.correct, given: given || null, isCorrect };
  });

  db.prepare('INSERT INTO quiz_attempts (quiz_id, user_id, score, total) VALUES (?, ?, ?, ?)')
    .run(quiz.id, req.user.id, score, questions.length);

  const pointsEarned = score * 3 + 5; // +3 per correct answer, +5 for completing it
  db.prepare('UPDATE users SET reputation = reputation + ? WHERE id = ?').run(pointsEarned, req.user.id);
  notify(
    req.user.id,
    'quiz',
    `Quiz complete: ${score}/${questions.length}`,
    `"${quiz.title}" — you scored ${score} out of ${questions.length} and earned +${pointsEarned} points.`
  );

  res.json({ score, total: questions.length, pointsEarned, results });
});

module.exports = router;
