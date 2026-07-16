/* ============================================================
   StudentHub Admin — resources.js  (resources.html)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const admin = await AdminSession.ready;
  if (!admin) return;

  const tbody = document.getElementById('resources-tbody');
  const statusFilter = document.getElementById('filter-status');
  const categoryFilter = document.getElementById('filter-category');

  const FILE_ICON = { pdf: 'file-text', img: 'image', doc: 'clipboard' };

  async function load() {
    tbody.innerHTML = `<tr class="table-loading-row"><td colspan="7">Loading resources…</td></tr>`;
    const params = new URLSearchParams();
    if (statusFilter.value) params.set('status', statusFilter.value);
    if (categoryFilter.value) params.set('category', categoryFilter.value);

    try {
      const rows = await AdminApi.get(`/admin/resources?${params.toString()}`);
      if (!rows.length) {
        tbody.innerHTML = `<tr class="table-loading-row"><td colspan="7">Nothing here.</td></tr>`;
        return;
      }
      tbody.innerHTML = rows.map(rowHtml).join('');
      wireRowActions();
    } catch (err) {
      tbody.innerHTML = `<tr class="table-loading-row"><td colspan="7">${err.message}</td></tr>`;
    }
  }

  function rowHtml(r) {
    return `
      <tr data-id="${r.id}" data-status="${r.status}">
        <td>
          <div class="flex items-center gap-8">
            <span class="resource-filetype" style="width:26px;height:26px;">${StudentHub.icon(FILE_ICON[r.fileType] || 'file-text')}</span>
            <span class="cell-primary">${r.title}${r.pinned ? ' 📌' : ''}</span>
          </div>
        </td>
        <td class="mono">${r.uploader}</td>
        <td>${r.class}<br><span class="text-muted" style="font-size:11.5px;">${r.chapter}</span></td>
        <td>${DataServiceCategoryLabel(r.category)}</td>
        <td><span class="status-pill ${r.status}">${r.status}</span></td>
        <td class="mono">${r.downloads}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn view-btn" title="View file">${StudentHub.icon('eye')}</button>
            ${r.status !== 'approved' ? `<button class="icon-btn approve-btn" title="Approve">${StudentHub.icon('check')}</button>` : ''}
            ${r.status !== 'rejected' ? `<button class="icon-btn reject-btn" title="Reject">${StudentHub.icon('x')}</button>` : ''}
            <button class="icon-btn pin-btn ${r.pinned ? 'active' : ''}" title="${r.pinned ? 'Unpin' : 'Pin'}">${StudentHub.icon('pin')}</button>
            <button class="icon-btn delete-btn" title="Delete">${StudentHub.icon('trash')}</button>
          </div>
        </td>
      </tr>`;
  }

  function DataServiceCategoryLabel(cat) {
    return { notes: 'Notes', questionBank: 'Question Bank', formulaSheet: 'Formula Sheet', previousTests: 'Previous Tests' }[cat] || cat;
  }

  function wireRowActions() {
    tbody.querySelectorAll('tr[data-id]').forEach((row) => {
      const id = row.dataset.id;

      row.querySelector('.view-btn')?.addEventListener('click', async () => {
        try {
          const token = AdminApi.getToken();
          const res = await fetch(`/api/resources/${id}/download`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || 'Could not open file');
          }
          const blob = await res.blob();
          window.open(URL.createObjectURL(blob), '_blank');
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });

      row.querySelector('.approve-btn')?.addEventListener('click', async () => {
        try {
          await AdminApi.patch(`/admin/resources/${id}`, { status: 'approved' });
          StudentHub.toast('Resource approved', { icon: 'check' });
          load();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });

      row.querySelector('.reject-btn')?.addEventListener('click', async () => {
        try {
          await AdminApi.patch(`/admin/resources/${id}`, { status: 'rejected' });
          StudentHub.toast('Resource rejected', { icon: 'x' });
          load();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });

      row.querySelector('.pin-btn')?.addEventListener('click', async () => {
        const currentlyPinned = row.querySelector('.pin-btn').classList.contains('active');
        try {
          await AdminApi.patch(`/admin/resources/${id}`, { pinned: !currentlyPinned });
          StudentHub.toast(currentlyPinned ? 'Unpinned' : 'Pinned', { icon: 'pin' });
          load();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });

      row.querySelector('.delete-btn')?.addEventListener('click', async () => {
        const ok = await AdminModal.confirm({ title: 'Delete this resource?', message: 'The file and all its likes/bookmarks will be permanently removed.', confirmLabel: 'Delete permanently' });
        if (!ok) return;
        try {
          await AdminApi.del(`/resources/${id}`);
          StudentHub.toast('Resource deleted', { icon: 'trash' });
          load();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  document.getElementById('refresh-resources').addEventListener('click', load);
  statusFilter.addEventListener('change', load);
  categoryFilter.addEventListener('change', load);

  load();
});
