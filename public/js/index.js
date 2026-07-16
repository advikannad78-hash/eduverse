/* ============================================================
   StudentHub — index.js  (index.html)
   Entry point: sends returning ghosts to the dashboard and
   first-time visitors to the login screen.
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  if (!Api.isAuthed()) { window.location.replace('login.html'); return; }
  try {
    await Api.get('/users/me/profile');
    window.location.replace('dashboard.html');
  } catch (e) {
    Api.clearToken();
    window.location.replace('login.html');
  }
});
