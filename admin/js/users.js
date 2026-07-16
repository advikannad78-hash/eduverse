/* ============================================================
   StudentHub Admin — users.js  (users.html)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const admin = await AdminSession.ready;
  if (!admin) return;

  const tbody = document.getElementById('users-tbody');
  const searchInput = document.getElementById('user-search');
  const statusFilter = document.getElementById('filter-status');
  const roleFilter = document.getElementById('filter-role');

  async function load() {
    tbody.innerHTML = `<tr class="table-loading-row"><td colspan="7">Loading users…</td></tr>`;
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    if (statusFilter.value) params.set('status', statusFilter.value);
    if (roleFilter.value) params.set('role', roleFilter.value);

    try {
      const users = await AdminApi.get(`/admin/users?${params.toString()}`);
      if (!users.length) {
        tbody.innerHTML = `<tr class="table-loading-row"><td colspan="7">No users match these filters.</td></tr>`;
        return;
      }
      tbody.innerHTML = users.map(rowHtml).join('');
      wireRowActions();
    } catch (err) {
      tbody.innerHTML = `<tr class="table-loading-row"><td colspan="7">${err.message}</td></tr>`;
    }
  }

  function rowHtml(u) {
    const actions = {
      student: `
        <button class="icon-btn ban-btn" title="${u.status === 'banned' ? 'Unban' : 'Ban'}">${StudentHub.icon(u.status === 'banned' ? 'unlock' : 'lock')}</button>
        <button class="icon-btn promote-btn" data-role="semi_admin" title="Promote to Semi-Admin">${StudentHub.icon('shield')}</button>
        <button class="icon-btn delete-btn" title="Delete user">${StudentHub.icon('trash')}</button>`,
      semi_admin: `
        <button class="icon-btn ban-btn" title="${u.status === 'banned' ? 'Unban' : 'Ban'}">${StudentHub.icon(u.status === 'banned' ? 'unlock' : 'lock')}</button>
        <button class="icon-btn promote-btn" data-role="admin" title="Promote to Admin">${StudentHub.icon('shield')}</button>
        <button class="icon-btn demote-btn" title="Demote to Student">${StudentHub.icon('log-out')}</button>
        <button class="icon-btn delete-btn" title="Delete user">${StudentHub.icon('trash')}</button>`,
      admin: `<span class="text-muted mono" style="font-size:11px;">protected</span>`,
    };
    return `
      <tr data-id="${u.id}" data-role="${u.role}" data-status="${u.status}">
        <td class="cell-user">
          <span style="width:22px;height:22px;display:inline-block;">${StudentHub.ghostAvatarSVG(u.username, 22)}</span>
          <span class="cell-primary">${u.username}</span>
        </td>
        <td><span class="status-pill ${u.role}">${u.role.replace('_', '-')}</span></td>
        <td><span class="status-pill ${u.status}">${u.status}</span></td>
        <td class="mono">${u.reputation}</td>
        <td class="mono">${u.uploads}</td>
        <td>${StudentHub.formatDate(u.created_at)}</td>
        <td>
          <div class="row-actions">
            ${actions[u.role] || actions.student}
          </div>
        </td>
      </tr>`;
  }

  function wireRowActions() {
    tbody.querySelectorAll('tr[data-id]').forEach((row) => {
      const id = row.dataset.id;
      const status = row.dataset.status;

      row.querySelector('.ban-btn')?.addEventListener('click', async () => {
        const nextStatus = status === 'banned' ? 'active' : 'banned';
        const ok = nextStatus === 'banned'
          ? await AdminModal.confirm({ title: 'Ban this user?', message: 'They will be unable to log in or upload until unbanned.', confirmLabel: 'Ban user' })
          : true;
        if (!ok) return;
        try {
          await AdminApi.patch(`/admin/users/${id}`, { status: nextStatus });
          StudentHub.toast(nextStatus === 'banned' ? 'User banned' : 'User unbanned', { icon: 'check' });
          load();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });

      row.querySelector('.promote-btn')?.addEventListener('click', async (e) => {
        const targetRole = e.currentTarget.dataset.role;
        const label = targetRole === 'admin' ? 'Admin' : 'Semi-Admin';
        const ok = await AdminModal.confirm({
          title: `Promote to ${label}?`,
          message: targetRole === 'admin'
            ? 'This grants full access to the admin console, including user management.'
            : 'This lets them manage chapters, quizzes, and resource moderation — not users or classes.',
          confirmLabel: 'Promote', danger: false,
        });
        if (!ok) return;
        try {
          await AdminApi.patch(`/admin/users/${id}`, { role: targetRole });
          StudentHub.toast(`User promoted to ${label}`, { icon: 'shield' });
          load();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });

      row.querySelector('.demote-btn')?.addEventListener('click', async () => {
        const ok = await AdminModal.confirm({ title: 'Demote to Student?', message: 'They will lose access to the admin console.', confirmLabel: 'Demote' });
        if (!ok) return;
        try {
          await AdminApi.patch(`/admin/users/${id}`, { role: 'student' });
          StudentHub.toast('User demoted to Student', { icon: 'check' });
          load();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });

      row.querySelector('.delete-btn')?.addEventListener('click', async () => {
        const ok = await AdminModal.confirm({ title: 'Delete this user?', message: 'This permanently removes their account and all uploaded resources. This cannot be undone.', confirmLabel: 'Delete permanently' });
        if (!ok) return;
        try {
          await AdminApi.del(`/admin/users/${id}`);
          StudentHub.toast('User deleted', { icon: 'trash' });
          load();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  document.getElementById('refresh-users').addEventListener('click', load);
  searchInput.addEventListener('input', debounce(load, 300));
  statusFilter.addEventListener('change', load);
  roleFilter.addEventListener('change', load);

  function debounce(fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  load();
});
