/* ============================================================
   StudentHub — chapter.js  (chapter.html)
   Top banner + stats + tabbed resource/quiz browser.
   Class -> Chapter (no Section, no Subject layer); chapter is
   looked up directly by its numeric id.
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  const classId = StudentHub.qs('class') || 'class8';
  const chapterId = StudentHub.qs('chapter');

  const chapter = chapterId ? await DataService.getChapterById(chapterId) : null;

  if (!chapter) {
    document.getElementById('chapter-title').textContent = 'Chapter not found';
    document.getElementById('chapter-eyebrow').textContent = 'This chapter may have been removed';
    return;
  }

  document.getElementById('chapter-title').textContent = chapter.name;
  document.getElementById('chapter-eyebrow').textContent = chapter.className;
  document.getElementById('upload-cta').href = `upload.html?class=${classId}&chapter=${encodeURIComponent(chapter.name)}`;

  renderBreadcrumbs([
    { label: 'Dashboard', href: 'dashboard.html' },
    { label: chapter.className, href: `class.html?class=${classId}` },
    { label: chapter.name },
  ]);

  const [resources, stats, quizzes] = await Promise.all([
    DataService.getResourcesFor(chapter.id),
    DataService.getChapterStats(chapter.id),
    DataService.getQuizzesForChapter(chapter.id),
  ]);

  const categories = {
    notes: resources.notes || [],
    questionBank: resources.questionBank || [],
    formulaSheet: resources.formulaSheet || [],
    previousTests: resources.previousTests || [],
  };
  const pinnedIds = new Set(resources.pinned || []);
  const allResources = Object.values(categories).flat();
  const pinnedResources = allResources.filter((r) => pinnedIds.has(r.id));

  document.getElementById('stat-total').textContent = stats.total ?? allResources.length;
  document.getElementById('stat-downloads').textContent = (stats.totalDownloads ?? 0).toLocaleString('en-IN');
  document.getElementById('stat-rating').textContent = stats.avgRating ?? '—';
  document.getElementById('stat-contributors').textContent = stats.contributors ?? 0;

  document.getElementById('count-notes').textContent = categories.notes.length;
  document.getElementById('count-qb').textContent = categories.questionBank.length;
  document.getElementById('count-fs').textContent = categories.formulaSheet.length;
  document.getElementById('count-pt').textContent = categories.previousTests.length;
  document.getElementById('count-pinned').textContent = pinnedResources.length;
  document.getElementById('count-quizzes').textContent = quizzes.length;

  const panel = document.getElementById('resource-panel');
  const tabButtons = document.querySelectorAll('.tab-btn');

  function renderResourceList(list) {
    if (!list.length) {
      panel.innerHTML = `<div class="empty-state">${StudentHub.icon('file-text')}<h3>Nothing here yet</h3><p>Be the first to upload a resource for this chapter.</p></div>`;
      return;
    }
    panel.innerHTML = `<div class="card-grid card-grid-wide">${list.map((r, i) => Cards.resourceCard(r, pinnedIds.has(r.id), i)).join('')}</div>`;
    Cards.wireResourceActions(panel);
  }

  function renderQuizList(list) {
    if (!list.length) {
      panel.innerHTML = `<div class="empty-state">${StudentHub.icon('award')}<h3>No quizzes yet</h3><p>An admin hasn't added a quiz for this chapter yet.</p></div>`;
      return;
    }
    panel.innerHTML = `<div class="card-grid card-grid-wide">${list.map((q, i) => `
      <div class="resource-card" style="animation-delay:${i * 35}ms">
        <div class="resource-top">
          <div class="resource-filetype">${StudentHub.icon('award')}</div>
        </div>
        <div class="resource-title">${q.title}</div>
        <div class="resource-author mono">${q.questionCount} question${q.questionCount === 1 ? '' : 's'}</div>
        <div class="resource-actions">
          <span class="spacer"></span>
          <a class="btn btn-primary btn-sm" href="quiz.html?quiz=${q.id}&class=${classId}&chapter=${chapter.id}">Take Quiz</a>
        </div>
      </div>`).join('')}</div>`;
  }

  const tabData = {
    notes: categories.notes,
    'question-bank': categories.questionBank,
    'formula-sheet': categories.formulaSheet,
    'previous-tests': categories.previousTests,
    pinned: pinnedResources,
    quizzes,
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const data = tabData[btn.dataset.tab] || [];
      if (btn.dataset.tab === 'quizzes') renderQuizList(data);
      else renderResourceList(data);
    });
  });

  renderResourceList(tabData.notes);
});
