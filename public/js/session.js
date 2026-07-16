/* ============================================================
   StudentHub — session.js
   Wraps Api with the current user's profile. Every protected
   page calls Session.requireLogin() before rendering.
   ============================================================ */

const Session = (() => {
  let current = null;

  async function fetchCurrent() {
    if (!Api.isAuthed()) { current = null; return null; }
    try {
      current = await Api.get('/users/me/profile');
      return current;
    } catch (e) {
      Api.clearToken();
      current = null;
      return null;
    }
  }

  // Kick off immediately so navigation.js and the page's own script can
  // both `await Session.ready` and share a single network request.
  const ready = fetchCurrent();

  function getCached() { return current; }

  function logout() {
    Api.clearToken();
    current = null;
    window.location.href = 'login.html';
  }

  return { ready, fetchCurrent, getCached, logout };
})();
