/* ============================================================
   StudentHub Admin — adminNav.js
   Auth guard + sidebar/topbar wiring shared by every admin page.
   ============================================================ */

(function () {
  const ADMIN_ONLY_PAGES = ['dashboard.html', 'users.html', 'support.html'];

  document.addEventListener('DOMContentLoaded', async () => {
    const admin = await AdminSession.ready;
    if (!admin) {
      window.location.href = 'login.html';
      return;
    }
    const isSemiAdmin = admin.role === 'semi_admin';
    const file = currentFile();
    if (isSemiAdmin && ADMIN_ONLY_PAGES.includes(file)) {
      window.location.href = 'resources.html';
      return;
    }
    if (isSemiAdmin) applyStaffRestrictions();
    initActiveLinks();
    initSidebarCollapse();
    initMobileNav();
    injectAdminProfile(admin);
    StudentHub.attachRippleAll('.btn, .icon-btn');
  });

  /** Hides Admin-only nav links and controls for Semi-Admins. Backend
   *  enforces the real boundary (requireAdmin on those routes) — this is
   *  just keeping the UI from offering buttons that would 403. */
  function applyStaffRestrictions() {
    document.querySelectorAll('.sidebar-link[data-page="dashboard.html"], .sidebar-link[data-page="users.html"]')
      .forEach((el) => el.remove());
    document.querySelectorAll('[data-admin-only]').forEach((el) => el.remove());
    const badge = document.querySelector('.admin-badge');
    if (badge) badge.lastChild.textContent = 'Staff';

    // If removing admin-only tabs left no active tab, activate the first remaining one.
    const tabs = document.querySelectorAll('.content-tab');
    if (tabs.length && !document.querySelector('.content-tab.active')) {
      tabs[0].classList.add('active');
      const panel = document.getElementById(tabs[0].dataset.panel);
      if (panel) panel.classList.remove('hidden');
    }
  }

  function currentFile() {
    return window.location.pathname.split('/').pop() || 'dashboard.html';
  }

  function initActiveLinks() {
    const file = currentFile();
    document.querySelectorAll('.sidebar-link[data-page]').forEach((link) => {
      if (link.getAttribute('data-page') === file) link.classList.add('active');
    });
  }

  function initSidebarCollapse() {
    const shell = document.querySelector('.app-shell');
    const toggle = document.querySelector('.sidebar-toggle');
    if (!shell || !toggle) return;
    const collapsed = localStorage.getItem('sh_admin_sidebar_collapsed') === '1';
    if (collapsed) shell.classList.add('sidebar-collapsed');
    toggle.addEventListener('click', () => {
      shell.classList.toggle('sidebar-collapsed');
      localStorage.setItem('sh_admin_sidebar_collapsed', shell.classList.contains('sidebar-collapsed') ? '1' : '0');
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

  function injectAdminProfile(admin) {
    document.querySelectorAll('[data-ghost-avatar]').forEach((el) => {
      const size = parseInt(el.getAttribute('data-ghost-avatar')) || 32;
      el.innerHTML = StudentHub.ghostAvatarSVG(admin.username, size);
    });
    document.querySelectorAll('[data-ghost-name]').forEach((el) => { el.textContent = admin.username; });
  }

  window.logoutAdmin = () => AdminSession.logout();
})();
