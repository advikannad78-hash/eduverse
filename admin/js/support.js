/* ============================================================
   EduVerse Admin — support.js  (support.html)
   Admin only — Semi-Admins are redirected away by adminNav.js.
   ============================================================ */

const TICKET_PILL_CLASS = { open: 'pending', in_progress: 'admin', closed: 'student' };
const TICKET_LABEL = { open: 'Open', in_progress: 'In Progress', closed: 'Closed' };

document.addEventListener('DOMContentLoaded', async () => {
  const admin = await AdminSession.ready;
  if (!admin) return;

  const tbody = document.getElementById('tickets-tbody');
  const statusFilter = document.getElementById('filter-status');
  const ticketThread = document.getElementById('ticket-thread');
  let currentTicketId = null;

  async function loadList() {
    tbody.innerHTML = `<tr class="table-loading-row"><td colspan="5">Loading…</td></tr>`;
    const q = statusFilter.value ? `?status=${statusFilter.value}` : '';
    const rows = await AdminApi.get(`/admin/support/tickets${q}`);
    tbody.innerHTML = rows.map((t) => `
      <tr data-id="${t.id}">
        <td class="mono">${t.username}</td>
        <td class="cell-primary">${t.subject}</td>
        <td><span class="status-pill ${TICKET_PILL_CLASS[t.status]}">${TICKET_LABEL[t.status]}</span></td>
        <td>${StudentHub.formatDate(t.createdAt)}</td>
        <td><button class="btn btn-secondary btn-sm view-btn">View</button></td>
      </tr>`).join('') || `<tr class="table-loading-row"><td colspan="5">No tickets yet.</td></tr>`;

    tbody.querySelectorAll('.view-btn').forEach((btn) => {
      btn.addEventListener('click', () => openThread(btn.closest('tr').dataset.id));
    });
  }

  async function openThread(id) {
    currentTicketId = id;
    const ticket = await AdminApi.get(`/admin/support/tickets/${id}`);
    document.getElementById('thread-subject').textContent = ticket.subject;
    document.getElementById('thread-user').textContent = ticket.username;
    document.getElementById('thread-message').textContent = ticket.message;
    document.getElementById('thread-status-select').value = ticket.status;

    document.getElementById('thread-replies').innerHTML = ticket.replies.map((r) => `
      <div class="stat-block" style="${r.isStaff ? 'border-color:var(--accent);' : ''}">
        <div class="text-secondary mono" style="font-size:11px;margin-bottom:4px;">${r.isStaff ? 'You (staff)' : r.username} · ${StudentHub.timeAgo(r.createdAt)}</div>
        <div style="font-size:13px;">${r.message}</div>
      </div>`).join('') || '<p class="text-muted" style="font-size:12.5px;">No replies yet.</p>';

    document.querySelector('.data-table-wrap').classList.add('hidden');
    document.querySelector('.inline-form').classList.add('hidden');
    ticketThread.classList.remove('hidden');
  }

  document.getElementById('back-to-list').addEventListener('click', () => {
    ticketThread.classList.add('hidden');
    document.querySelector('.data-table-wrap').classList.remove('hidden');
    document.querySelector('.inline-form').classList.remove('hidden');
    loadList();
  });

  document.getElementById('thread-status-select').addEventListener('change', async (e) => {
    try {
      await AdminApi.patch(`/admin/support/tickets/${currentTicketId}`, { status: e.target.value });
      StudentHub.toast('Status updated', { icon: 'check' });
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  document.getElementById('reply-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('reply-input');
    if (!input.value.trim()) return;
    try {
      await AdminApi.post(`/admin/support/tickets/${currentTicketId}/replies`, { message: input.value.trim() });
      input.value = '';
      openThread(currentTicketId);
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  statusFilter.addEventListener('change', loadList);
  loadList();
});
