/* ============================================================
   StudentHub — login.js
   Real login/register against the backend, then the
   "Welcome Back" overlay before redirecting to the dashboard.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const tabs = document.querySelectorAll('.auth-tab');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const errorNote = document.getElementById('login-error');
  const overlay = document.getElementById('welcome-overlay');
  const welcomeName = document.getElementById('welcome-name');
  const welcomeGhost = document.getElementById('welcome-ghost');
  const welcomeLabel = document.getElementById('welcome-label');

  StudentHub.attachRippleAll('.btn');

  // If already logged in, skip straight to the right place.
  if (Api.isAuthed()) {
    Api.get('/users/me/profile')
      .then((res) => { window.location.href = res.onboarded ? 'dashboard.html' : 'onboarding.html'; })
      .catch(() => Api.clearToken());
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const isLogin = tab.dataset.tab === 'login';
      loginForm.classList.toggle('hidden', !isLogin);
      registerForm.classList.toggle('hidden', isLogin);
      showError('');
    });
  });

  document.querySelectorAll('.toggle-visibility[data-toggle-for]').forEach((btn) => {
    btn.innerHTML = StudentHub.icon('eye');
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.toggleFor);
      const showing = target.type === 'text';
      target.type = showing ? 'password' : 'text';
      btn.innerHTML = StudentHub.icon(showing ? 'eye' : 'unlock');
    });
  });

  function showError(msg) {
    errorNote.textContent = msg;
    errorNote.classList.toggle('error', !!msg);
  }

  function showWelcomeAndRedirect(username, label, onboarded) {
    welcomeGhost.innerHTML = StudentHub.ghostAvatarSVG(username, 96);
    welcomeName.textContent = username;
    welcomeLabel.textContent = label;
    overlay.classList.add('show');
    setTimeout(() => {
      overlay.classList.add('fade-out');
      setTimeout(() => { window.location.href = onboarded ? 'dashboard.html' : 'onboarding.html'; }, 480);
    }, 2400);
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError('');
    const btn = document.getElementById('login-btn');
    if (btn.classList.contains('loading')) return;
    btn.classList.add('loading');

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const res = await Api.post('/auth/login', { username, password });
      Api.setToken(res.token);
      showWelcomeAndRedirect(res.user.username, 'Welcome Back', res.user.onboarded);
    } catch (err) {
      showError(err.message);
      btn.classList.remove('loading');
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError('');
    const btn = document.getElementById('register-btn');
    if (btn.classList.contains('loading')) return;

    const handle = document.getElementById('register-handle').value.trim();
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;

    if (password !== confirm) { showError('Passwords do not match'); return; }

    btn.classList.add('loading');
    try {
      const res = await Api.post('/auth/register', { handle: handle || undefined, password });
      Api.setToken(res.token);
      showWelcomeAndRedirect(res.user.username, 'Welcome to StudentHub', res.user.onboarded);
    } catch (err) {
      showError(err.message);
      btn.classList.remove('loading');
    }
  });
});
