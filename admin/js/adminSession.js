/* ============================================================
   StudentHub Admin — adminSession.js
   ============================================================ */

const AdminSession = (() => {
  let current = null;

  async function fetchCurrent() {
    if (!AdminApi.isAuthed()) { current = null; return null; }
    try {
      const res = await AdminApi.get('/auth/me');
      if (!res.user || (res.user.role !== 'admin' && res.user.role !== 'semi_admin')) {
        AdminApi.clearToken();
        current = null;
        return null;
      }
      current = res.user;
      return current;
    } catch (e) {
      AdminApi.clearToken();
      current = null;
      return null;
    }
  }

  const ready = fetchCurrent();

  function getCached() { return current; }
  function logout() {
    AdminApi.clearToken();
    current = null;
    window.location.href = 'login.html';
  }

  return { ready, fetchCurrent, getCached, logout };
})();
