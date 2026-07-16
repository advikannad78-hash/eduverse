/* ============================================================
   StudentHub — api.js
   Thin fetch wrapper around the real backend (server.js).
   Handles JWT storage and consistent error handling.
   ============================================================ */

const Api = (() => {
  const TOKEN_KEY = 'sh_token';

  function getToken() { return localStorage.getItem(TOKEN_KEY); }
  function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
  function clearToken() { localStorage.removeItem(TOKEN_KEY); }
  function isAuthed() { return !!getToken(); }

  async function request(path, opts = {}) {
    const headers = opts.headers || {};
    const isForm = opts.body instanceof FormData;
    if (!isForm && opts.body && typeof opts.body !== 'string') {
      opts.body = JSON.stringify(opts.body);
    }
    if (!isForm) headers['Content-Type'] = 'application/json';
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let res;
    try {
      res = await fetch(`/api${path}`, { ...opts, headers });
    } catch (networkErr) {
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
    get: (path) => request(path),
    post: (path, body) => request(path, { method: 'POST', body }),
    patch: (path, body) => request(path, { method: 'PATCH', body }),
    del: (path) => request(path, { method: 'DELETE' }),
    upload: (path, formData) => request(path, { method: 'POST', body: formData }),
  };
})();
