/* ============================================================
   StudentHub — quiz.js  (quiz.html)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  const quizId = StudentHub.qs('quiz');
  const classId = StudentHub.qs('class') || 'class8';
  const chapterId = StudentHub.qs('chapter');

  const form = document.getElementById('quiz-form');
  const resultBox = document.getElementById('quiz-result');
  const backBtn = document.getElementById('back-to-chapter-btn');
  if (chapterId) backBtn.href = `chapter.html?class=${classId}&chapter=${chapterId}`;

  if (!quizId) {
    document.getElementById('quiz-title').textContent = 'Quiz not found';
    return;
  }

  let quiz;
  try {
    quiz = await DataService.getQuiz(quizId);
  } catch (err) {
    document.getElementById('quiz-title').textContent = 'Quiz not found';
    document.getElementById('quiz-subtitle').textContent = err.message;
    return;
  }

  document.getElementById('quiz-title').textContent = quiz.title;
  document.getElementById('quiz-subtitle').textContent = `${quiz.questions.length} question${quiz.questions.length === 1 ? '' : 's'}`;

  renderBreadcrumbs([
    { label: 'Dashboard', href: 'dashboard.html' },
    { label: 'Class', href: `class.html?class=${classId}` },
    { label: chapterId ? 'Chapter' : 'Quiz', href: chapterId ? `chapter.html?class=${classId}&chapter=${chapterId}` : '#' },
    { label: quiz.title },
  ]);

  form.innerHTML = quiz.questions.map((q, i) => `
    <div class="quiz-question-card" style="animation-delay:${i * 40}ms" data-question="${q.id}">
      <div class="q-number">Question ${i + 1} of ${quiz.questions.length}</div>
      <div class="q-text">${q.question}</div>
      <div class="quiz-options">
        ${Object.entries(q.options).map(([letter, text]) => `
          <label class="quiz-option" data-letter="${letter}">
            <input type="radio" name="q${q.id}" value="${letter}" style="display:none;">
            <span class="opt-letter">${letter}</span>
            <span>${text}</span>
          </label>`).join('')}
      </div>
    </div>`).join('') + `<button type="submit" class="btn btn-primary" style="align-self:flex-start;">Submit answers</button>`;

  form.querySelectorAll('.quiz-option').forEach((opt) => {
    opt.addEventListener('click', () => {
      const card = opt.closest('.quiz-question-card');
      card.querySelectorAll('.quiz-option').forEach((o) => o.classList.remove('selected'));
      opt.classList.add('selected');
      opt.querySelector('input').checked = true;
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const answers = {};
    quiz.questions.forEach((q) => {
      const checked = form.querySelector(`input[name="q${q.id}"]:checked`);
      if (checked) answers[q.id] = checked.value;
    });

    if (Object.keys(answers).length < quiz.questions.length) {
      StudentHub.toast('Answer every question before submitting', { icon: 'x' });
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
      const result = await DataService.submitQuizAttempt(quizId, answers);

      // Reveal correct/incorrect on each question
      result.results.forEach((r) => {
        const card = form.querySelector(`.quiz-question-card[data-question="${r.questionId}"]`);
        if (!card) return;
        card.querySelectorAll('.quiz-option').forEach((opt) => {
          if (opt.dataset.letter === r.correct) opt.classList.add('reveal-correct');
          else if (opt.dataset.letter === r.given && !r.isCorrect) opt.classList.add('reveal-wrong');
        });
      });

      document.getElementById('result-score').textContent = `${result.score}/${result.total}`;
      document.getElementById('result-points').textContent = `+${result.pointsEarned} points earned`;
      resultBox.classList.remove('hidden');
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      StudentHub.toast(err.message, { icon: 'x' });
    } finally {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  });

  document.getElementById('retry-btn').addEventListener('click', () => window.location.reload());
});
