/* ============================================================
   StudentHub Admin — content.js  (content.html)
   CRUD for classes and chapters. No Section, no Subject layer —
   chapters live directly under a class.
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const admin = await AdminSession.ready;
  if (!admin) return;

  /* ---------------- Tabs ---------------- */
  document.querySelectorAll('.content-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.content-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.content-panel').forEach((p) => p.classList.add('hidden'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.panel).classList.remove('hidden');
    });
  });

  /* ---------------- Classes ---------------- */
  const isAdmin = AdminSession.getCached().role === 'admin';

  async function loadClasses() {
    const tbody = document.getElementById('classes-tbody');
    const classes = await AdminApi.get('/admin/classes');
    tbody.innerHTML = classes.map((c) => `
      <tr data-id="${c.id}" data-status="${c.status}">
        <td class="mono">${c.id}</td>
        <td class="cell-primary">${c.name}</td>
        <td class="mono">${c.short_label}</td>
        <td><span class="status-pill ${c.status === 'active' ? 'approved' : 'pending'}">${c.status === 'active' ? 'Active' : 'Coming soon'}</span></td>
        <td>
          <div class="row-actions">
            <button class="icon-btn toggle-status-btn" title="Toggle status">${StudentHub.icon(c.status === 'active' ? 'lock' : 'unlock')}</button>
            <button class="icon-btn delete-class-btn" title="Delete">${StudentHub.icon('trash')}</button>
          </div>
        </td>
      </tr>`).join('') || `<tr class="table-loading-row"><td colspan="5">No classes yet.</td></tr>`;

    tbody.querySelectorAll('tr[data-id]').forEach((row) => {
      const id = row.dataset.id;
      row.querySelector('.toggle-status-btn').addEventListener('click', async () => {
        const next = row.dataset.status === 'active' ? 'coming_soon' : 'active';
        try {
          await AdminApi.patch(`/admin/classes/${id}`, { status: next });
          StudentHub.toast(`${id} is now ${next === 'active' ? 'active' : 'coming soon'}`, { icon: 'check' });
          loadClasses(); populateClassSelects();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
      row.querySelector('.delete-class-btn').addEventListener('click', async () => {
        const ok = await AdminModal.confirm({ title: 'Delete this class?', message: 'All of its chapters and resources will be removed too.', confirmLabel: 'Delete permanently' });
        if (!ok) return;
        try {
          await AdminApi.del(`/admin/classes/${id}`);
          StudentHub.toast('Class deleted', { icon: 'trash' });
          loadClasses(); populateClassSelects();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  document.getElementById('form-add-class').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await AdminApi.post('/admin/classes', {
        id: document.getElementById('class-id').value.trim(),
        name: document.getElementById('class-name').value.trim(),
        shortLabel: document.getElementById('class-short').value.trim(),
      });
      StudentHub.toast('Class added', { icon: 'check' });
      e.target.reset();
      loadClasses(); populateClassSelects();
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  /* ---------------- Chapters (scoped to class only) ---------------- */
  async function populateClassSelects() {
    const classes = await AdminApi.get('/admin/classes');
    const options = classes.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
    document.getElementById('chapter-class').innerHTML = options;
  }

  async function loadChapters() {
    const tbody = document.getElementById('chapters-tbody');
    const chapters = await AdminApi.get('/admin/chapters');
    tbody.innerHTML = chapters.map((c) => `
      <tr data-id="${c.id}">
        <td class="mono">${c.class_name}</td>
        <td class="cell-primary">${c.name}</td>
        <td><div class="row-actions">${isAdmin ? `<button class="icon-btn delete-chapter-btn" title="Delete">${StudentHub.icon('trash')}</button>` : ''}</div></td>
      </tr>`).join('') || `<tr class="table-loading-row"><td colspan="3">No chapters yet — they'll also appear here automatically as students upload notes.</td></tr>`;

    tbody.querySelectorAll('.delete-chapter-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('tr').dataset.id;
        const ok = await AdminModal.confirm({ title: 'Delete this chapter?', message: 'All resources and quizzes attached to it will be removed too.', confirmLabel: 'Delete permanently' });
        if (!ok) return;
        try {
          await AdminApi.del(`/admin/chapters/${id}`);
          StudentHub.toast('Chapter deleted', { icon: 'trash' });
          loadChapters();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  document.getElementById('form-add-chapter').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await AdminApi.post('/admin/chapters', {
        classId: document.getElementById('chapter-class').value,
        name: document.getElementById('chapter-name-input').value.trim(),
      });
      StudentHub.toast('Chapter added', { icon: 'check' });
      e.target.reset();
      loadChapters();
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  /* ---------------- Init ---------------- */
  await populateClassSelects();
  loadClasses();
  loadChapters();
});
