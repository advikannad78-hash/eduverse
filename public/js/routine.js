/* ============================================================
   StudentHub — routine.js  (routine.html)
   Full 7-day view of the generated fixed study routine.
   ============================================================ */

const DAY_NAMES_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FOCUS_ICON = { weak: 'zap', average: 'book', strong: 'star', foundation: 'compass' };

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  const container = document.getElementById('routine-week');
  const regenerateBtn = document.getElementById('regenerate-btn');
  const todayIndex = new Date().getDay();

  async function load() {
    container.innerHTML = `<div class="chapter-card skeleton" style="height:90px;animation:none;opacity:1;"></div>`.repeat(3);
    const [routine, todayItems] = await Promise.all([DataService.getRoutine(), DataService.getTodayRoutine()]);
    const checkedIds = new Set(todayItems.filter((i) => i.checked).map((i) => i.id));

    if (routine.every((day) => day.length === 0)) {
      container.innerHTML = `<div class="empty-state">${StudentHub.icon('compass')}<h3>No routine yet</h3><p>Complete onboarding to generate your personalized weekly plan.</p></div>`;
      return;
    }

    container.innerHTML = routine.map((items, day) => {
      if (!items.length) return '';
      const isToday = day === todayIndex;
      return `
        <div class="stat-block ${isToday ? 'routine-today' : ''}">
          <div class="flex items-center justify-between mt-8" style="margin-bottom:12px;">
            <h3 style="font-size:14.5px;">${DAY_NAMES_FULL[day]}</h3>
            ${isToday ? '<span class="chip chip-accent">Today</span>' : ''}
          </div>
          <div class="flex-col gap-8">
            ${items.map((it) => `
              <div class="routine-item-row focus-${it.focusLevel}">
                <div class="routine-item-icon">${StudentHub.icon(FOCUS_ICON[it.focusLevel] || 'book')}</div>
                <div class="routine-item-body">
                  <div class="routine-item-subject">${it.subject} <span class="focus-tag">${it.focusLevel}</span></div>
                  <div class="routine-item-tip">${it.tip} · ${it.durationMins} min</div>
                </div>
                ${isToday ? `<button class="icon-btn check-btn ${checkedIds.has(it.id) ? 'active' : ''}" data-id="${it.id}" title="Mark done">${StudentHub.icon('check')}</button>` : ''}
              </div>`).join('')}
          </div>
        </div>`;
    }).join('');

    container.querySelectorAll('.check-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (btn.classList.contains('active')) return;
        try {
          const res = await DataService.checkRoutineItem(btn.dataset.id);
          if (!res.alreadyChecked) {
            btn.classList.add('active');
            StudentHub.toast(`+${res.pointsEarned} points · streak ${res.streak}`, { icon: 'zap' });
          }
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  regenerateBtn.addEventListener('click', async () => {
    regenerateBtn.classList.add('loading');
    try {
      await DataService.regenerateRoutine();
      StudentHub.toast('Routine regenerated', { icon: 'check' });
      load();
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
    finally { regenerateBtn.classList.remove('loading'); }
  });

  load();
});
