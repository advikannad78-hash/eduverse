/* ============================================================
   StudentHub — search.js
   Live, instant-filtering global search over classes and
   chapters. Wires to any .topbar-search input.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const wrap = document.querySelector('.topbar-search');
  if (!wrap) return;
  const input = wrap.querySelector('input');
  if (!input) return;

  const results = document.createElement('div');
  results.className = 'search-results';
  wrap.appendChild(results);

  let index = null;

  async function buildIndex() {
    if (index) return index;
    index = [];
    const classes = await DataService.getClasses();
    const activeClasses = classes.filter((c) => c.status === 'active');

    for (const c of activeClasses) {
      index.push({ type: 'Class', label: c.name, icon: 'layers', href: `class.html?class=${c.id}` });
      const chapters = await DataService.getChaptersForClass(c.id);
      chapters.forEach((ch) => {
        index.push({ type: 'Chapter', label: `${ch.name} (${c.name})`, icon: 'file-text', href: `chapter.html?class=${c.id}&chapter=${ch.id}` });
      });
    }
    return index;
  }

  function render(list, query) {
    if (!query) { results.classList.remove('show'); return; }
    if (!list.length) {
      results.innerHTML = `<div class="search-empty">No matches for "${query}"</div>`;
      results.classList.add('show');
      return;
    }
    results.innerHTML = list.slice(0, 8).map((item) => `
      <a class="search-result-item" href="${item.href}">
        ${StudentHub.icon(item.icon)}
        <span>${item.label}</span>
        <span class="result-type">${item.type}</span>
      </a>`).join('');
    results.classList.add('show');
  }

  input.addEventListener('input', async () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { results.classList.remove('show'); return; }
    const idx = await buildIndex();
    const matches = idx.filter((item) => item.label.toLowerCase().includes(q));
    render(matches, q);
  });

  input.addEventListener('focus', () => { if (input.value.trim()) results.classList.add('show'); });
  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) results.classList.remove('show');
  });
});
