/* ============================================================
   StudentHub Admin — dashboard.js  (dashboard.html)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const admin = await AdminSession.ready;
  if (!admin) return;

  try {
    const stats = await AdminApi.get('/admin/stats');

    document.getElementById('stat-cards').innerHTML = `
      <div class="stat-block"><div class="stat-value mono">${stats.totalUsers.toLocaleString('en-IN')}</div><div class="stat-label">Total students</div></div>
      <div class="stat-block"><div class="stat-value mono">${stats.activeUsers.toLocaleString('en-IN')}</div><div class="stat-label">Active (7d)</div></div>
      <div class="stat-block"><div class="stat-value mono">${stats.totalResources.toLocaleString('en-IN')}</div><div class="stat-label">Total resources</div></div>
      <div class="stat-block"><div class="stat-value mono text-accent">${stats.pendingResources}</div><div class="stat-label">Pending review</div></div>
      <div class="stat-block"><div class="stat-value mono">${stats.totalDownloads.toLocaleString('en-IN')}</div><div class="stat-label">Total downloads</div></div>
      <div class="stat-block"><div class="stat-value mono">${stats.totalQuizzes.toLocaleString('en-IN')}</div><div class="stat-label">Quizzes created</div></div>
      <div class="stat-block"><div class="stat-value mono">${stats.olympiadParticipants.toLocaleString('en-IN')}</div><div class="stat-label">Olympiad participants</div></div>
      <div class="stat-block"><div class="stat-value mono ${stats.openTickets > 0 ? 'text-accent' : ''}">${stats.openTickets} / ${stats.totalTickets}</div><div class="stat-label">Open support tickets</div></div>
    `;

    const pendingDot = document.getElementById('pending-dot');
    if (stats.pendingResources > 0) pendingDot.style.display = 'block';

    const uploadsTotal = stats.uploadsByDay.reduce((s, d) => s + d.count, 0);
    const usersTotal = stats.newUsersByDay.reduce((s, d) => s + d.count, 0);
    document.getElementById('uploads-total').textContent = uploadsTotal;
    document.getElementById('users-total').textContent = usersTotal;

    document.getElementById('uploads-chart').innerHTML = Charts.barChart(stats.uploadsByDay);
    document.getElementById('users-chart').innerHTML = Charts.barChart(stats.newUsersByDay);
    document.getElementById('top-chapters-list').innerHTML = Charts.barList(stats.topChapters);
  } catch (err) {
    StudentHub.toast(err.message, { icon: 'x' });
  }
});
