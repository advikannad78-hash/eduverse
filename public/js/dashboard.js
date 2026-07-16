/* ============================================================
   StudentHub — dashboard.js
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return; // navigation.js handles the redirect to login

  const grid = document.getElementById('class-grid');

  document.getElementById('hero-username').textContent = user.username;
  document.getElementById('stat-contributions').textContent = user.contributions;
  document.getElementById('stat-reputation').textContent = user.reputation;
  document.getElementById('stat-rank').textContent = `#${user.rank}`;
  document.getElementById('streak-count').textContent = user.streak;
  document.getElementById('level-badge').textContent = `Level ${user.level}`;
  document.getElementById('level-bar-fill').style.width = `${user.levelProgress}%`;
  document.getElementById('level-progress-label').textContent = `${user.levelProgress}/100 to Level ${user.level + 1}`;

  grid.innerHTML = Cards.skeletonTiles(8);

  const classes = await DataService.getClasses();
  grid.innerHTML = classes.map((cls, i) => Cards.classTile(cls, i)).join('');

  StudentHub.attachRippleAll('.tile:not(.tile-locked)');

  grid.querySelectorAll('.tile-locked').forEach((tile) => {
    tile.addEventListener('click', (e) => {
      e.preventDefault();
      StudentHub.toast(`${tile.querySelector('.tile-title').textContent} is coming soon`, { icon: 'lock' });
    });
  });

  loadTodayFocus();
});

async function loadTodayFocus() {
  const box = document.getElementById('today-focus');
  const FOCUS_ICON = { weak: 'zap', average: 'book', strong: 'star', foundation: 'compass' };
  try {
    const items = await DataService.getTodayRoutine();
    if (!items.length) {
      box.innerHTML = `<div class="today-focus-empty">Nothing scheduled today — check <a href="routine.html" class="text-accent">My Routine</a> for the full week.</div>`;
      return;
    }
    box.innerHTML = items.map((it) => `
      <div class="today-focus-item">
        <div class="routine-item-icon">${StudentHub.icon(FOCUS_ICON[it.focusLevel] || 'book')}</div>
        <div class="routine-item-body">
          <div class="routine-item-subject">${it.subject} <span class="focus-tag">${it.focusLevel}</span></div>
          <div class="routine-item-tip">${it.tip} · ${it.durationMins} min</div>
        </div>
        <button class="icon-btn check-btn ${it.checked ? 'active' : ''}" data-id="${it.id}" title="Mark done">${StudentHub.icon('check')}</button>
      </div>`).join('');

    box.querySelectorAll('.check-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (btn.classList.contains('active')) return;
        try {
          const res = await DataService.checkRoutineItem(btn.dataset.id);
          if (!res.alreadyChecked) {
            btn.classList.add('active');
            StudentHub.toast(`+${res.pointsEarned} points · streak ${res.streak}`, { icon: 'zap' });
            document.getElementById('streak-count').textContent = res.streak;
          }
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  } catch (err) {
    box.innerHTML = `<div class="today-focus-empty">Complete onboarding to get your personalized routine.</div>`;
  }
}
