/* ============================================================
   StudentHub Admin — settings.js  (settings.html)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const admin = await AdminSession.ready;
  if (!admin) return;

  const form = document.getElementById('password-form');
  const message = document.getElementById('password-message');
  const submitBtn = document.getElementById('password-submit');

  function showMessage(text, isError) {
    message.textContent = text;
    message.style.color = isError ? 'var(--danger)' : 'var(--success)';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showMessage('', false);

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (newPassword !== confirmPassword) {
      showMessage('New passwords do not match', true);
      return;
    }
    if (newPassword.length < 4) {
      showMessage('New password must be at least 4 characters', true);
      return;
    }

    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
      await AdminApi.post('/admin/change-password', { currentPassword, newPassword });
      showMessage('Password updated successfully', false);
      form.reset();
      StudentHub.toast('Password updated', { icon: 'check' });
    } catch (err) {
      showMessage(err.message, true);
    } finally {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  });
});
