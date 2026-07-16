/* ============================================================
   EduVerse — theme.js
   Instant light/dark theme toggle. The actual switch is a single
   `data-theme` attribute on <html> — every color in the CSS is a
   custom property, so nothing else needs to change per-component.
   A tiny inline script in <head> (see any page's <head>) applies
   the saved preference before first paint to avoid a flash.
   ============================================================ */

const Theme = (() => {
  const KEY = 'eduverse_theme';

  function get() {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
  }

  function apply(theme) {
    if (theme === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.innerHTML = StudentHub.icon(theme === 'light' ? 'moon' : 'sun');
      btn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    });
    document.querySelectorAll('[data-theme-label]').forEach((el) => {
      el.textContent = theme === 'light' ? 'Light' : 'Dark';
    });
    document.querySelectorAll('[data-theme-switch]').forEach((el) => {
      el.classList.toggle('on', theme === 'light');
    });
  }

  function set(theme) {
    localStorage.setItem(KEY, theme);
    apply(theme);
  }

  function toggle() {
    set(get() === 'light' ? 'dark' : 'light');
  }

  document.addEventListener('DOMContentLoaded', () => {
    apply(get());
    document.querySelectorAll('[data-theme-toggle], [data-theme-switch]').forEach((el) => {
      el.addEventListener('click', toggle);
    });
  });

  return { get, set, toggle };
})();
