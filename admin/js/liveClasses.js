/* ============================================================
   EduVerse Admin — liveClasses.js  (live-classes.html)
   Staff (Admin + Semi-Admin) can schedule; only Admin deletes.
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const admin = await AdminSession.ready;
  if (!admin) return;
  const isAdmin = admin.role === 'admin';

  const classSelect = document.getElementById('lc-class');
  const list = document.getElementById('live-class-list');

  async function loadClasses() {
    const classes = await AdminApi.get('/admin/classes');
    classSelect.innerHTML = classes.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
    loadList();
  }

  function formatWhen(iso) {
    return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  async function loadList() {
    const rows = await AdminApi.get(`/admin/live-classes?classId=${classSelect.value}`);
    list.innerHTML = rows.map((r) => `
      <div class="quiz-card" data-id="${r.id}">
        <div>
          <div class="quiz-card-title">${r.title} <span class="chip ${r.type === 'live' ? 'chip-accent' : ''}" style="margin-left:6px;">${r.type}</span></div>
          <div class="quiz-card-meta">${formatWhen(r.scheduled_at)} · ${r.duration_mins} min · <a href="${r.link_url}" target="_blank" rel="noopener" class="text-accent">link</a></div>
        </div>
        ${isAdmin ? `<button class="icon-btn delete-lc-btn" title="Delete">${StudentHub.icon('trash')}</button>` : ''}
      </div>`).join('') || `<div class="empty-state">${StudentHub.icon('calendar')}<h3>Nothing scheduled</h3><p>Add a live or recorded class above for this class.</p></div>`;

    list.querySelectorAll('.delete-lc-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('[data-id]').dataset.id;
        const ok = await AdminModal.confirm({ title: 'Delete this class?', confirmLabel: 'Delete permanently' });
        if (!ok) return;
        try {
          await AdminApi.del(`/admin/live-classes/${id}`);
          StudentHub.toast('Deleted', { icon: 'trash' });
          loadList();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  classSelect.addEventListener('change', loadList);

  document.getElementById('form-add-class').addEventListener('submit', async (e) => {
    e.preventDefault();
    const when = document.getElementById('lc-when').value;
    if (!when) { StudentHub.toast('Pick a date and time', { icon: 'x' }); return; }
    try {
      await AdminApi.post('/admin/live-classes', {
        classId: classSelect.value,
        title: document.getElementById('lc-title').value.trim(),
        description: document.getElementById('lc-description').value.trim(),
        type: document.getElementById('lc-type').value,
        linkUrl: document.getElementById('lc-link').value.trim(),
        scheduledAt: new Date(when).toISOString(),
        durationMins: Number(document.getElementById('lc-duration').value) || 45,
      });
      StudentHub.toast('Class scheduled', { icon: 'check' });
      e.target.reset();
      document.getElementById('lc-description').value = '';
      loadList();
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  await loadClasses();
});
