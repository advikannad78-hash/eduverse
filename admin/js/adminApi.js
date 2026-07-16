/* ============================================================
   StudentHub Admin — adminApi.js
   Separate token from the student session so an admin can be
   logged into both the student site and admin console at once.
   ============================================================ */

const AdminApi = (() => {
  const TOKEN_KEY = 'sh_admin_token';

  function getToken() { return localStorage.getItem(TOKEN_KEY); }
  function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
  function clearToken() { localStorage.removeItem(TOKEN_KEY); }
  function isAuthed() { return !!getToken(); }

  async function request(path, opts = {}) {
    const headers = opts.headers || {};
    if (opts.body && typeof opts.body !== 'string') {
      opts.body = JSON.stringify(opts.body);
      headers['Content-Type'] = 'application/json';
    }
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let res;
    try {
      res = await fetch(`/api${path}`, { ...opts, headers });
    } catch (e) {
      throw new Error('Could not reach the server. Is it running?');
    }
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : null;
    if (!res.ok) {
      if (res.status === 401) clearToken();
      throw new Error((data && data.error) || `Request failed (${res.status})`);
    }
    return data;
  }

  return {
    getToken, setToken, clearToken, isAuthed,
    get: (p) => request(p),
    post: (p, b) => request(p, { method: 'POST', body: b }),
    patch: (p, b) => request(p, { method: 'PATCH', body: b }),
    del: (p) => request(p, { method: 'DELETE' }),
  };
})();
