/* ============================================================
   StudentHub — onboarding.js  (onboarding.html)
   Runs standalone (no navigation.js) so it can gate itself:
   already-onboarded users get sent straight to the dashboard.
   ============================================================ */

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) { window.location.href = 'login.html'; return; }
  if (user.onboarded) { window.location.href = 'dashboard.html'; return; }

  let selectedClassId = null;
  const ratings = {}; // subjectId -> 'weak' | 'average' | 'strong'

  const classGrid = document.getElementById('class-pick-grid');
  const ratingList = document.getElementById('rating-list');
  const step1Next = document.getElementById('step1-next');
  const step2Next = document.getElementById('step2-next');
  const step2Back = document.getElementById('step2-back');
  const finishBtn = document.getElementById('finish-btn');
  const routinePreview = document.getElementById('routine-preview');

  StudentHub.attachRippleAll('.btn');

  function goToStep(n) {
    document.querySelectorAll('.onboarding-step').forEach((el) => el.classList.toggle('active', el.dataset.step === String(n)));
    document.querySelectorAll('.step-dot').forEach((dot) => {
      const step = Number(dot.dataset.stepDot);
      dot.classList.toggle('active', step === n);
      dot.classList.toggle('done', step < n);
    });
  }

  /* ---------------- Step 1: class picker ---------------- */
  const classes = await DataService.getClasses();
  classGrid.innerHTML = classes.map((c) => `
    <button type="button" class="class-pick-option ${c.status !== 'active' ? 'locked' : ''}" data-id="${c.id}" ${c.status !== 'active' ? 'disabled' : ''}>
      ${c.name}
    </button>`).join('');

  classGrid.querySelectorAll('.class-pick-option:not(.locked)').forEach((btn) => {
    btn.addEventListener('click', () => {
      classGrid.querySelectorAll('.class-pick-option').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedClassId = btn.dataset.id;
      step1Next.disabled = false;
    });
  });

  step1Next.addEventListener('click', () => goToStep(2));
  step2Back.addEventListener('click', () => goToStep(1));

  /* ---------------- Step 2: subject ratings ---------------- */
  const subjects = await DataService.getSubjectCatalog();
  subjects.forEach((s) => { ratings[s.id] = 'average'; });

  ratingList.innerHTML = subjects.map((s) => `
    <div class="rating-row" data-subject="${s.id}">
      <div class="subject-name">${s.name} ${s.isCore ? '<span class="core-tag">Core</span>' : ''}</div>
      <div class="rating-pills">
        <button type="button" class="rating-pill" data-level="weak">Weak</button>
        <button type="button" class="rating-pill selected" data-level="average">Average</button>
        <button type="button" class="rating-pill" data-level="strong">Strong</button>
      </div>
    </div>`).join('');

  ratingList.querySelectorAll('.rating-row').forEach((row) => {
    const subjectId = row.dataset.subject;
    row.querySelectorAll('.rating-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        row.querySelectorAll('.rating-pill').forEach((p) => p.classList.remove('selected'));
        pill.classList.add('selected');
        ratings[subjectId] = pill.dataset.level;
      });
    });
  });

  /* ---------------- Step 2 -> 3: submit + generate routine ---------------- */
  step2Next.addEventListener('click', async () => {
    step2Next.classList.add('loading');
    step2Next.disabled = true;
    try {
      const { routine } = await DataService.submitRatings(selectedClassId, ratings);
      renderRoutinePreview(routine);
      goToStep(3);
    } catch (err) {
      StudentHub.toast(err.message, { icon: 'x' });
    } finally {
      step2Next.classList.remove('loading');
      step2Next.disabled = false;
    }
  });

  function renderRoutinePreview(routineByDay) {
    routinePreview.innerHTML = routineByDay.map((items, day) => {
      if (!items.length) return '';
      const summary = items.map((it) => `<b>${it.subject}</b> (${it.durationMins}m)`).join(', ');
      return `<div class="routine-day-row"><span class="day-label">${DAY_NAMES[day]}</span><span class="day-items">${summary}</span></div>`;
    }).join('') || `<p class="text-muted">Your routine will appear here.</p>`;
  }

  finishBtn.addEventListener('click', () => { window.location.href = 'dashboard.html'; });
});
