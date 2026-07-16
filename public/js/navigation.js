/* ============================================================
   StudentHub — navigation.js
   Sidebar collapse, mobile drawer, active-link state,
   breadcrumb rendering, topbar profile injection.
   ============================================================ */

(function () {
  document.addEventListener('DOMContentLoaded', async () => {
    const user = await Session.ready;
    if (!user) {
      window.location.href = 'login.html';
      return;
    }
    const file = currentFile();
    if (!user.onboarded && user.role !== 'admin' && file !== 'onboarding.html') {
      window.location.href = 'onboarding.html';
      return;
    }
    initActiveLinks();
    initSidebarCollapse();
    initMobileNav();
    injectTopbarProfile(user);
    updateInboxBadge();
    StudentHub.attachRippleAll('.btn, .tile:not(.tile-locked), .chapter-card, .icon-btn');
    document.dispatchEvent(new CustomEvent('sh:session-ready', { detail: user }));
  });

  async function updateInboxBadge() {
    const badge = document.getElementById('inbox-badge');
    if (!badge || typeof DataService === 'undefined') return;
    try {
      const { count } = await DataService.getUnreadCount();
      badge.style.display = count > 0 ? 'block' : 'none';
    } catch (e) { /* non-critical */ }
  }

  function currentFile() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    return path;
  }

  function initActiveLinks() {
    const file = currentFile();
    document.querySelectorAll('.sidebar-link[data-page]').forEach((link) => {
      const page = link.getAttribute('data-page');
      if (page === file) link.classList.add('active');
    });
  }

  function initSidebarCollapse() {
    const shell = document.querySelector('.app-shell');
    const toggle = document.querySelector('.sidebar-toggle');
    if (!shell || !toggle) return;
    const collapsed = localStorage.getItem('sh_sidebar_collapsed') === '1';
    if (collapsed) shell.classList.add('sidebar-collapsed');
    toggle.addEventListener('click', () => {
      shell.classList.toggle('sidebar-collapsed');
      localStorage.setItem('sh_sidebar_collapsed', shell.classList.contains('sidebar-collapsed') ? '1' : '0');
    });
  }

  function initMobileNav() {
    const sidebar = document.querySelector('.sidebar');
    const menuBtn = document.querySelector('.mobile-menu-btn');
    let scrim = document.querySelector('.mobile-nav-scrim');
    if (!scrim) {
      scrim = document.createElement('div');
      scrim.className = 'mobile-nav-scrim';
      document.body.appendChild(scrim);
    }
    if (!sidebar || !menuBtn) return;
    const open = () => { sidebar.classList.add('mobile-open'); scrim.classList.add('show'); };
    const close = () => { sidebar.classList.remove('mobile-open'); scrim.classList.remove('show'); };
    menuBtn.addEventListener('click', open);
    scrim.addEventListener('click', close);
    sidebar.querySelectorAll('.sidebar-link').forEach((l) => l.addEventListener('click', close));
  }

  function injectTopbarProfile(user) {
    document.querySelectorAll('[data-ghost-avatar]').forEach((el) => {
      const size = parseInt(el.getAttribute('data-ghost-avatar')) || 32;
      el.innerHTML = StudentHub.ghostAvatarSVG(user.username, size);
    });
    document.querySelectorAll('[data-ghost-name]').forEach((el) => {
      el.textContent = user.username;
    });
  }

  /* ---------------- Breadcrumbs ----------------
     items: [{label, href}] — last item rendered as current (no link)
  ------------------------------------------------ */
  window.renderBreadcrumbs = function (items) {
    const el = document.querySelector('.breadcrumbs');
    if (!el) return;
    const parts = items.map((item, i) => {
      const isLast = i === items.length - 1;
      if (isLast) return `<span class="current">${item.label}</span>`;
      return `<a href="${item.href}">${item.label}</a><span class="sep">${StudentHub.icon('chevron-right')}</span>`;
    });
    el.innerHTML = parts.join('');
  };
})();
