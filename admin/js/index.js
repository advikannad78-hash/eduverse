/* ============================================================
   StudentHub Admin — index.js  (index.html)
   ============================================================ */

(async () => {
  if (!AdminApi.isAuthed()) { window.location.replace('login.html'); return; }
  try {
    const res = await AdminApi.get('/auth/me');
    window.location.replace(res.user && res.user.role === 'admin' ? 'dashboard.html' : 'login.html');
  } catch (e) {
    AdminApi.clearToken();
    window.location.replace('login.html');
  }
})();
