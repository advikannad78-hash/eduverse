/* ============================================================
   StudentHub — profile.js  (profile.html)
   ============================================================ */

const BADGES = [
  { id: 'first-upload', label: 'First Upload', icon: 'upload', min: (s) => s.uploads >= 1 },
  { id: 'contributor', label: 'Contributor', icon: 'award', min: (s) => s.contributions >= 5 },
  { id: 'top-100', label: 'Top 100', icon: 'trophy', min: (s) => s.rank <= 100 },
  { id: 'trusted', label: 'Trusted Ghost', icon: 'shield', min: (s) => s.reputation >= 200 },
  { id: 'streak', label: '7-Day Streak', icon: 'zap', min: (s) => s.streak >= 7 },
  { id: 'veteran', label: 'Veteran', icon: 'clock', min: () => false },
];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  document.getElementById('profile-avatar').innerHTML = StudentHub.ghostAvatarSVG(user.username, 88);
  document.getElementById('profile-username').textContent = user.username;
  document.getElementById('profile-joined').textContent = `Joined ${StudentHub.formatDate(user.joined)}`;
  document.getElementById('profile-class').textContent = user.classId ? user.classId.replace('class', 'Class ') : 'No class set';
  document.getElementById('profile-streak').textContent = user.streak;
  document.getElementById('profile-level').textContent = `Level ${user.level}`;

  document.getElementById('stat-contributions').textContent = user.contributions;
  document.getElementById('stat-reputation').textContent = user.reputation;
  document.getElementById('stat-uploads').textContent = user.uploads;
  document.getElementById('stat-rank').textContent = `#${user.rank}`;

  const badgeGrid = document.getElementById('badge-grid');
  badgeGrid.innerHTML = BADGES.map((b) => {
    const unlocked = b.min(user);
    return `
      <div class="badge-item ${unlocked ? '' : 'locked'}">
        <div class="badge-icon">${StudentHub.icon(b.icon)}</div>
        <div class="badge-label">${b.label}</div>
      </div>`;
  }).join('');

  const leaderboard = document.getElementById('leaderboard-preview');
  const rows = await DataService.getLeaderboard(10);
  leaderboard.innerHTML = rows.map((entry, i) => `
    <div class="leaderboard-row rank-${i + 1}">
      <div class="leaderboard-rank">${i + 1}</div>
      <div style="width:26px;height:26px;">${StudentHub.ghostAvatarSVG(entry.name, 26)}</div>
      <div class="leaderboard-name">${entry.name}${entry.name === user.username ? ' <span class="chip chip-accent" style="margin-left:6px;">You</span>' : ''}</div>
      <div class="leaderboard-points mono">${entry.points.toLocaleString('en-IN')} pts</div>
    </div>`).join('') || `<div class="empty-state">${StudentHub.icon('trophy')}<h3>No leaderboard data yet</h3><p>Start contributing to appear here.</p></div>`;
});
