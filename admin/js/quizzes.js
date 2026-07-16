/* ============================================================
   StudentHub Admin — quizzes.js  (quizzes.html)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const admin = await AdminSession.ready;
  if (!admin) return;

  const classSelect = document.getElementById('filter-class');
  const chapterSelect = document.getElementById('filter-chapter');
  const quizList = document.getElementById('quiz-list');
  const questionEditor = document.getElementById('question-editor');
  const questionList = document.getElementById('question-list');
  const editorTitle = document.getElementById('editor-quiz-title');

  let activeQuizId = null;
  const isAdmin = admin.role === 'admin';

  async function loadClasses() {
    const classes = await AdminApi.get('/admin/classes');
    classSelect.innerHTML = classes.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
    await loadChapters();
  }

  async function loadChapters() {
    const chapters = await AdminApi.get(`/admin/chapters?classId=${classSelect.value}`);
    chapterSelect.innerHTML = chapters.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')
      || '<option value="">No chapters in this class yet</option>';
    await loadQuizzes();
  }

  async function loadQuizzes() {
    questionEditor.classList.add('hidden');
    activeQuizId = null;
    if (!chapterSelect.value) { quizList.innerHTML = ''; return; }
    const quizzes = await AdminApi.get(`/admin/quizzes?chapterId=${chapterSelect.value}`);
    quizList.innerHTML = quizzes.map((q) => `
      <div class="quiz-card" data-id="${q.id}">
        <div>
          <div class="quiz-card-title">${q.title}</div>
          <div class="quiz-card-meta">${q.questionCount} question${q.questionCount === 1 ? '' : 's'}</div>
        </div>
        <div class="row-actions">
          <button class="btn btn-secondary btn-sm manage-btn">Manage questions</button>
          ${isAdmin ? `<button class="icon-btn delete-quiz-btn" title="Delete">${StudentHub.icon('trash')}</button>` : ''}
        </div>
      </div>`).join('') || `<div class="empty-state">${StudentHub.icon('award')}<h3>No quizzes yet</h3><p>Create one above for this chapter.</p></div>`;

    quizList.querySelectorAll('.quiz-card').forEach((card) => {
      const id = card.dataset.id;
      card.querySelector('.manage-btn').addEventListener('click', () => openEditor(id, card.querySelector('.quiz-card-title').textContent));
      card.querySelector('.delete-quiz-btn')?.addEventListener('click', async () => {
        const ok = await AdminModal.confirm({ title: 'Delete this quiz?', message: 'All its questions and student attempts will be removed too.', confirmLabel: 'Delete permanently' });
        if (!ok) return;
        try {
          await AdminApi.del(`/admin/quizzes/${id}`);
          StudentHub.toast('Quiz deleted', { icon: 'trash' });
          loadQuizzes();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  async function openEditor(quizId, title) {
    activeQuizId = quizId;
    editorTitle.textContent = `Questions — ${title}`;
    questionEditor.classList.remove('hidden');
    await loadQuestions();
    questionEditor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function loadQuestions() {
    const questions = await AdminApi.get(`/admin/quizzes/${activeQuizId}/questions`);
    questionList.innerHTML = questions.map((q) => `
      <div class="question-row" data-id="${q.id}">
        <div>
          <div class="question-text">${q.question}</div>
          <div class="question-options">
            A: ${q.correct === 'A' ? `<b>${q.optionA} ✓</b>` : q.optionA} &nbsp;·&nbsp;
            B: ${q.correct === 'B' ? `<b>${q.optionB} ✓</b>` : q.optionB} &nbsp;·&nbsp;
            C: ${q.correct === 'C' ? `<b>${q.optionC} ✓</b>` : q.optionC} &nbsp;·&nbsp;
            D: ${q.correct === 'D' ? `<b>${q.optionD} ✓</b>` : q.optionD}
          </div>
        </div>
        <button class="icon-btn delete-question-btn" title="Delete">${StudentHub.icon('trash')}</button>
      </div>`).join('') || `<p class="text-muted" style="font-size:12.5px;">No questions yet — add the first one below.</p>`;

    questionList.querySelectorAll('.delete-question-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('.question-row').dataset.id;
        try {
          await AdminApi.del(`/admin/questions/${id}`);
          loadQuestions();
          loadQuizzes();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  classSelect.addEventListener('change', loadChapters);
  chapterSelect.addEventListener('change', loadQuizzes);

  document.getElementById('form-add-quiz').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!chapterSelect.value) { StudentHub.toast('Pick a chapter first', { icon: 'x' }); return; }
    try {
      await AdminApi.post('/admin/quizzes', {
        chapterId: chapterSelect.value,
        title: document.getElementById('quiz-title-input').value.trim(),
      });
      StudentHub.toast('Quiz created', { icon: 'check' });
      e.target.reset();
      loadQuizzes();
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  document.getElementById('form-add-question').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await AdminApi.post(`/admin/quizzes/${activeQuizId}/questions`, {
        question: document.getElementById('q-text').value.trim(),
        optionA: document.getElementById('q-a').value.trim(),
        optionB: document.getElementById('q-b').value.trim(),
        optionC: document.getElementById('q-c').value.trim(),
        optionD: document.getElementById('q-d').value.trim(),
        correct: document.getElementById('q-correct').value,
      });
      StudentHub.toast('Question added', { icon: 'check' });
      e.target.reset();
      loadQuestions();
      loadQuizzes();
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  await loadClasses();
});
