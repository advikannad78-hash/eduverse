/* ============================================================
   EduVerse — live-classes.js  (live-classes.html)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  const classSelect = document.getElementById('class-select');
  const list = document.getElementById('class-list');
  const tabButtons = document.querySelectorAll('.tab-btn');
  let allClasses = [];

  const classes = await DataService.getClasses();
  allClasses = classes.filter((c) => c.status === 'active');
  classSelect.innerHTML = allClasses.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
  if (user.classId && allClasses.some((c) => c.id === user.classId)) classSelect.value = user.classId;

  function formatWhen(iso) {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function card(item) {
    const live = item.type === 'live' && !item.isPast;
    return `
      <div class="stat-block flex items-center gap-16" style="justify-content:space-between;">
        <div style="min-width:0;">
          <div class="flex items-center gap-8">
            <span class="tile-title" style="font-size:14.5px;">${item.title}</span>
            ${live ? '<span class="chip chip-accent"><span class="pulse-dot"></span> Live</span>' : ''}
            ${item.type === 'recorded' ? '<span class="chip">Recorded</span>' : ''}
          </div>
          <div class="text-secondary" style="font-size:12.5px;margin-top:4px;">${item.description || 'No description provided.'}</div>
          <div class="text-muted mono" style="font-size:11px;margin-top:6px;">${formatWhen(item.scheduledAt)} · ${item.durationMins} min</div>
        </div>
        <a href="${item.linkUrl}" target="_blank" rel="noopener" class="btn ${live ? 'btn-primary' : 'btn-secondary'} btn-sm" style="flex-shrink:0;">
          ${item.type === 'recorded' ? 'Watch' : (live ? 'Join now' : 'Details')}
        </a>
      </div>`;
  }

  let currentData = [];
  function render(tab) {
    const upcoming = currentData.filter((c) => c.type === 'live');
    const recorded = currentData.filter((c) => c.type === 'recorded');
    const items = tab === 'recorded' ? recorded : upcoming;
    if (!items.length) {
      list.innerHTML = `<div class="empty-state">${StudentHub.icon('calendar')}<h3>Nothing here yet</h3><p>Check back soon — new classes are added by teachers regularly.</p></div>`;
      return;
    }
    list.innerHTML = items.map(card).join('');
  }

  async function load() {
    list.innerHTML = `<div class="chapter-card skeleton" style="height:80px;animation:none;opacity:1;"></div>`.repeat(3);
    currentData = await DataService.getLiveClasses(classSelect.value);
    const cls = allClasses.find((c) => c.id === classSelect.value);
    document.getElementById('page-subtitle').textContent = `${cls ? cls.name : ''} — ${currentData.length} class${currentData.length === 1 ? '' : 'es'} scheduled`;
    const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
    render(activeTab);
  }

  classSelect.addEventListener('change', load);
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      render(btn.dataset.tab);
    });
  });

  load();
});
