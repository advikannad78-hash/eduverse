/* ============================================================
   StudentHub — class.js  (class.html)
   Shows the chapters shared inside a class (Class -> Chapter,
   no Section, no Subject browsing layer). Chapters appear here
   once someone uploads the first note under that name, or an
   admin adds one directly.
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  const classId = StudentHub.qs('class') || (user.classId || 'class8');
  const list = document.getElementById('chapter-list');
  const uploadCta = document.getElementById('upload-cta');
  const searchInput = document.getElementById('chapter-search');

  list.innerHTML = Cards.skeletonRows(6);

  const cls = await DataService.getClassById(classId);
  const chapters = await DataService.getChaptersForClass(classId);

  if (!cls) {
    list.innerHTML = `<div class="empty-state">${StudentHub.icon('folder')}<h3>Class not found</h3><p>Head back to the dashboard and pick a class.</p></div>`;
    return;
  }

  document.getElementById('page-title').textContent = cls.name;
  document.getElementById('page-subtitle').textContent = chapters.length
    ? `${chapters.length} chapter${chapters.length === 1 ? '' : 's'} shared so far · ${cls.members.toLocaleString('en-IN')} members`
    : `No chapters yet — be the first to upload a note · ${cls.members.toLocaleString('en-IN')} members`;

  renderBreadcrumbs([
    { label: 'Dashboard', href: 'dashboard.html' },
    { label: cls.name },
  ]);

  uploadCta.href = `upload.html?class=${classId}`;

  function draw(items) {
    if (!items.length) {
      list.innerHTML = `<div class="empty-state">${StudentHub.icon('upload')}<h3>No chapters yet</h3><p>Upload the first note for this class — naming it creates the chapter automatically.</p></div>`;
      return;
    }
    list.innerHTML = items.map((ch, i) => Cards.chapterRow(ch, classId, i)).join('');
    StudentHub.attachRippleAll('.chapter-card');
  }

  draw(chapters);

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    draw(chapters.filter((ch) => ch.name.toLowerCase().includes(q)));
  });
});
