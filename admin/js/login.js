/* ============================================================
   StudentHub Admin — login.js
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('admin-login-form');
  const errorNote = document.getElementById('admin-login-error');
  const btn = document.getElementById('admin-login-btn');
  const passwordInput = document.getElementById('admin-password');
  const toggleBtn = document.getElementById('toggle-password');

  StudentHub.attachRippleAll('.btn');
  toggleBtn.innerHTML = StudentHub.icon('eye');
  toggleBtn.addEventListener('click', () => {
    const showing = passwordInput.type === 'text';
    passwordInput.type = showing ? 'password' : 'text';
    toggleBtn.innerHTML = StudentHub.icon(showing ? 'eye' : 'unlock');
  });

  if (AdminApi.isAuthed()) {
    AdminApi.get('/auth/me').then((res) => {
      if (res.user && (res.user.role === 'admin' || res.user.role === 'semi_admin')) window.location.href = 'dashboard.html';
      else AdminApi.clearToken();
    }).catch(() => AdminApi.clearToken());
  }

  function showError(msg) {
    errorNote.textContent = msg;
    errorNote.classList.toggle('error', !!msg);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError('');
    if (btn.classList.contains('loading')) return;
    btn.classList.add('loading');

    const username = document.getElementById('admin-username').value.trim();
    const password = passwordInput.value;

    try {
      const res = await AdminApi.post('/auth/login', { username, password });
      if (res.user.role !== 'admin' && res.user.role !== 'semi_admin') {
        showError('This account does not have admin or staff access');
        btn.classList.remove('loading');
        return;
      }
      AdminApi.setToken(res.token);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showError(err.message);
      btn.classList.remove('loading');
    }
  });
});
