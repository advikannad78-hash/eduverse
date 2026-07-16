/* ============================================================
   StudentHub — settings.js  (settings.html)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  document.getElementById('settings-avatar').innerHTML = StudentHub.ghostAvatarSVG(user.username, 44);
  document.getElementById('settings-username').textContent = user.username;

  const toggles = {
    notifications: document.querySelector('[data-setting="notifications"]'),
    leaderboard: document.querySelector('[data-setting="leaderboard"]'),
    'anon-default': document.querySelector('[data-setting="anon-default"]'),
  };
  if (toggles.notifications) toggles.notifications.classList.toggle('on', user.notificationsEnabled);
  if (toggles.leaderboard) toggles.leaderboard.classList.toggle('on', user.showOnLeaderboard);
  if (toggles['anon-default']) toggles['anon-default'].classList.toggle('on', user.defaultAnonymous);

  const settingKeyMap = {
    notifications: 'notificationsEnabled',
    leaderboard: 'showOnLeaderboard',
    'anon-default': 'defaultAnonymous',
  };

  document.querySelectorAll('.toggle-switch[data-setting]').forEach((toggle) => {
    toggle.addEventListener('click', async () => {
      const willBeOn = !toggle.classList.contains('on');
      const key = settingKeyMap[toggle.dataset.setting];
      try {
        await Api.patch('/users/me/settings', { [key]: willBeOn });
        toggle.classList.toggle('on', willBeOn);
        StudentHub.toast(`${toggle.dataset.label || 'Setting'} ${willBeOn ? 'enabled' : 'disabled'}`, { icon: 'check' });
      } catch (err) {
        StudentHub.toast(err.message, { icon: 'x' });
      }
    });
  });

  document.getElementById('regenerate-identity')?.addEventListener('click', async () => {
    try {
      const res = await Api.post('/users/me/regenerate');
      document.getElementById('settings-avatar').innerHTML = StudentHub.ghostAvatarSVG(res.username, 44);
      document.getElementById('settings-username').textContent = res.username;
      StudentHub.toast('New anonymous identity generated', { icon: 'user' });
    } catch (err) {
      StudentHub.toast(err.message, { icon: 'x' });
    }
  });

  document.getElementById('logout-btn')?.addEventListener('click', () => {
    Session.logout();
  });
});
