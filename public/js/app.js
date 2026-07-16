/* ============================================================
   StudentHub — app.js
   Core utilities shared across every page: icons, Ghost ID
   avatar generator, session handling, toasts, ripple effect.
   ============================================================ */

const StudentHub = (() => {

  /* ---------------- Icon library ----------------
     Minimal, hand-built stroke icons (24x24 viewBox).
     Usage: Icons.render('search', {class: 'my-class'})
  ------------------------------------------------- */
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.4" y2="16.4"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.15-1.45l2-1.55-2-3.46-2.35 1a7 7 0 0 0-2.5-1.45L13.6 2h-3.2l-.4 2.09a7 7 0 0 0-2.5 1.45l-2.35-1-2 3.46 2 1.55A7 7 0 0 0 5 12a7 7 0 0 0 .15 1.45l-2 1.6 2 3.46 2.35-1a7 7 0 0 0 2.5 1.45l.4 2.04h3.2l.4-2.04a7 7 0 0 0 2.5-1.45l2.35 1 2-3.46-2-1.6A7 7 0 0 0 19 12Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h5v-6h2v6h5V10"/>',
    grid: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
    upload: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4Z"/>',
    heart: '<path d="M12 20s-7-4.4-9.5-9C1 7.5 3 4 6.5 4c2 0 3.5 1.3 4.5 2.8C12 5.3 13.5 4 15.5 4 19 4 21 7.5 20.5 11 18 15.6 12 20 12 20Z"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.4-2"/>',
    'chevron-left': '<polyline points="15 4 7 12 15 20"/>',
    'chevron-right': '<polyline points="9 4 17 12 9 20"/>',
    'chevron-down': '<polyline points="4 8 12 16 20 8"/>',
    star: '<path d="M12 3l2.6 5.8 6.2.6-4.7 4.2 1.4 6.2L12 16.9 6.5 19.8l1.4-6.2-4.7-4.2 6.2-.6Z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13 13l-4.5 2.5L11 11Z"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3L14 9V3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 4 6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-6-4-9s1.5-6.4 4-9Z"/>',
    cpu: '<rect x="7" y="7" width="10" height="10" rx="1"/><rect x="3" y="10" width="2" height="4"/><rect x="19" y="10" width="2" height="4"/><rect x="10" y="3" width="4" height="2"/><rect x="10" y="19" width="4" height="2"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h6v18H6a2 2 0 0 0-2 2Z"/><path d="M12 3h6a2 2 0 0 1 2 2v16a2 2 0 0 0-2-2h-6"/>',
    feather: '<path d="M20 4 9 15"/><path d="M20 4c1 5-1 10-5 13-3 2-7 2-9 1l14-14Z"/><path d="M4 20l4-4"/>',
    scroll: '<path d="M6 3h12v14a3 3 0 0 1-3 3H8"/><path d="M6 3a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3"/><path d="M9 8h6"/><path d="M9 12h6"/>',
    'file-text': '<path d="M7 3h7l4 4v14H7Z"/><path d="M14 3v4h4"/><path d="M9.5 13h5"/><path d="M9.5 16.5h5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5.5-5.5L4 20"/>',
    clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M9 14.5 7 21l5-2.5L17 21l-2-6.5"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 5H4v2a4 4 0 0 0 4 4"/><path d="M16 5h4v2a4 4 0 0 1-4 4"/><path d="M12 13v4"/><path d="M8 21h8"/><path d="M9 17h6v2a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2Z"/>',
    x: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
    check: '<polyline points="4 12 9 18 20 6"/>',
    plus: '<line x1="12" y1="4" x2="12" y2="20"/><line x1="4" y1="12" x2="20" y2="12"/>',
    sliders: '<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="7" cy="18" r="2"/>',
    menu: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>',
    'log-out': '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><polyline points="15 16 20 12 15 8"/><line x1="20" y1="12" x2="9" y2="12"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16Z"/>',
    trash: '<path d="M5 7h14"/><path d="M9 7V4h6v3"/><path d="M7 7l1 13h8l1-13"/>',
    folder: '<path d="M4 6a1 1 0 0 1 1-1h5l2 2h7a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"/>',
    layers: '<path d="M12 3 3 8l9 5 9-5Z"/><path d="M3 13l9 5 9-5"/>',
    'bar-chart': '<line x1="5" y1="20" x2="5" y2="12"/><line x1="12" y1="20" x2="12" y2="6"/><line x1="19" y1="20" x2="19" y2="15"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M15.5 5a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14c2.2.5 3.5 2.2 3.5 5.5"/>',
    shield: '<path d="M12 3 4 6v6c0 4.5 3.2 7.7 8 9 4.8-1.3 8-4.5 8-9V6Z"/>',
    zap: '<path d="M12 2 4 14h6l-1 8 9-13h-6Z"/>',
    ghost: '<path d="M4 20V11a8 8 0 0 1 16 0v9l-2.5-2-2 2-2-2-2 2-2-2Z"/><circle cx="9" cy="11" r="1"/><circle cx="15" cy="11" r="1"/>',
    filter: '<path d="M4 5h16l-6 8v6l-4-2v-4Z"/>',
    'log-in': '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><polyline points="9 8 4 12 9 16"/><line x1="4" y1="12" x2="15" y2="12"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/>',
    pin: '<path d="M12 2a5 5 0 0 0-5 5c0 4 5 11 5 11s5-7 5-11a5 5 0 0 0-5-5Z"/><circle cx="12" cy="7" r="2"/>',
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5"/><path d="M12 19.5V22"/><path d="M4.2 4.2l1.8 1.8"/><path d="M18 18l1.8 1.8"/><path d="M2 12h2.5"/><path d="M19.5 12H22"/><path d="M4.2 19.8l1.8-1.8"/><path d="M18 6l1.8-1.8"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
  };

  function iconMarkup(name) {
    return ICONS[name] || ICONS['file-text'];
  }

  function icon(name, opts = {}) {
    const cls = opts.class ? ` class="${opts.class}"` : '';
    return `<svg${cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${iconMarkup(name)}</svg>`;
  }

  /* ---------------- Deterministic hashing / PRNG ---------------- */
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- Ghost ID avatar ----------------
     A procedurally generated, deterministic abstract
     "ghost blob" avatar — the platform's signature visual
     for anonymous identity. Same seed = same ghost, always.
  --------------------------------------------------- */
  function ghostAvatarSVG(seed, size = 40) {
    const rand = mulberry32(hashString(String(seed)));
    const hue1 = Math.floor(rand() * 360);
    const hue2 = (hue1 + 28 + Math.floor(rand() * 30)) % 360;
    const c1 = `hsl(${hue1}, 70%, 62%)`;
    const c2 = `hsl(${hue2}, 65%, 42%)`;

    const cx = 50, cy = 54, baseR = 34;
    const points = 10;
    const pathPts = [];
    for (let i = 0; i < points; i++) {
      const angle = (Math.PI * 2 * i) / points;
      const wobble = 0.78 + rand() * 0.32;
      const r = baseR * wobble;
      pathPts.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r * 0.92]);
    }
    // smooth closed path through points using quadratic mid-point technique
    let d = `M ${(pathPts[0][0] + pathPts[points - 1][0]) / 2} ${(pathPts[0][1] + pathPts[points - 1][1]) / 2} `;
    for (let i = 0; i < points; i++) {
      const p = pathPts[i];
      const next = pathPts[(i + 1) % points];
      const mid = [(p[0] + next[0]) / 2, (p[1] + next[1]) / 2];
      d += `Q ${p[0]} ${p[1]} ${mid[0]} ${mid[1]} `;
    }
    d += 'Z';

    const eyeDX = 7 + rand() * 3;
    const eyeY = cy - 4 + rand() * 4;
    const gid = `gg-${hashString(String(seed))}`;

    return `
      <svg viewBox="0 0 100 100" width="${size}" height="${size}" class="ghost-avatar" role="img" aria-label="Ghost ID ${seed}">
        <defs>
          <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${c1}"/>
            <stop offset="1" stop-color="${c2}"/>
          </linearGradient>
        </defs>
        <rect width="100" height="100" rx="20" fill="#14161d"/>
        <path d="${d}" fill="url(#${gid})"/>
        <circle cx="${cx - eyeDX}" cy="${eyeY}" r="3.4" fill="#0a0b0f"/>
        <circle cx="${cx + eyeDX}" cy="${eyeY}" r="3.4" fill="#0a0b0f"/>
      </svg>`;
  }

  /* ---------------- Anonymous username generation (client-side preview only;
     the server assigns the real handle on registration) ---------------- */
  function generateGhostUsername() {
    const n = 1000 + Math.floor(Math.random() * 9000);
    return `ghost-${n}`;
  }

  /* ---------------- Toast notifications ---------------- */
  function ensureToastStack() {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }
    return stack;
  }

  function toast(message, opts = {}) {
    const stack = ensureToastStack();
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${icon(opts.icon || 'check')}<span>${message}</span>`;
    stack.appendChild(el);
    const life = opts.duration || 2600;
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 320);
    }, life);
  }

  /* ---------------- Ripple effect ---------------- */
  function attachRipple(el) {
    el.addEventListener('click', function (e) {
      const rect = el.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height) * 1.4;
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      el.style.position = el.style.position || 'relative';
      el.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    });
  }

  function attachRippleAll(selector = '.btn, .tile, .chapter-card') {
    document.querySelectorAll(selector).forEach(attachRipple);
  }

  /* ---------------- Misc helpers ---------------- */
  function qs(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const days = Math.floor(diff / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    return `${months}mo ago`;
  }

  return {
    icon, iconMarkup, hashString, mulberry32, ghostAvatarSVG,
    generateGhostUsername,
    toast, attachRipple, attachRippleAll, qs, formatDate, timeAgo,
  };
})();
