/* ============================================================
   StudentHub Admin — modal.js
   Promise-based confirm dialog used for destructive actions.
   ============================================================ */

const AdminModal = (() => {
  function confirm({ title, message, confirmLabel = 'Confirm', danger = true }) {
    return new Promise((resolve) => {
      const scrim = document.createElement('div');
      scrim.className = 'modal-scrim';
      scrim.innerHTML = `
        <div class="modal-box">
          <h3>${title}</h3>
          <p>${message}</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" data-action="cancel">Cancel</button>
            <button class="btn btn-primary" data-action="confirm" style="${danger ? 'background:linear-gradient(135deg,#e0777a,#9c4245);color:#fff;' : ''}">${confirmLabel}</button>
          </div>
        </div>`;
      document.body.appendChild(scrim);
      requestAnimationFrame(() => scrim.classList.add('show'));

      function close(result) {
        scrim.classList.remove('show');
        setTimeout(() => scrim.remove(), 200);
        resolve(result);
      }
      scrim.querySelector('[data-action="cancel"]').addEventListener('click', () => close(false));
      scrim.addEventListener('click', (e) => { if (e.target === scrim) close(false); });
      scrim.querySelector('[data-action="confirm"]').addEventListener('click', () => close(true));
    });
  }
  return { confirm };
})();
