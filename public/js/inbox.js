/* ============================================================
   StudentHub — inbox.js  (inbox.html)
   Credit-point notifications, publish/reject updates, and
   personalized routine tips.
   ============================================================ */

const NOTIF_ICON = { credit: 'zap', published: 'check', rejected: 'x', routine: 'compass', info: 'bell' };

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  const list = document.getElementById('notification-list');
  const markAllBtn = document.getElementById('mark-all-read');

  async function load() {
    list.innerHTML = `<div class="chapter-card skeleton" style="height:70px;animation:none;opacity:1;"></div>`.repeat(4);
    const notifications = await DataService.getNotifications();

    if (!notifications.length) {
      list.innerHTML = `<div class="empty-state">${StudentHub.icon('bell')}<h3>Nothing here yet</h3><p>Share a note to start earning credit points — updates will show up here.</p></div>`;
      return;
    }

    list.innerHTML = notifications.map((n, i) => `
      <div class="notification-item type-${n.type} ${n.read ? '' : 'unread'}" data-id="${n.id}" style="animation-delay:${i * 30}ms">
        <div class="notification-icon">${StudentHub.icon(NOTIF_ICON[n.type] || 'bell')}</div>
        <div class="notification-body">
          <div class="notification-title">${n.title}</div>
          <div class="notification-message">${n.message}</div>
          <div class="notification-time">${StudentHub.timeAgo(n.createdAt)}</div>
        </div>
        ${n.read ? '' : '<span class="unread-dot" title="Unread"></span>'}
      </div>`).join('');

    list.querySelectorAll('.notification-item.unread').forEach((el) => {
      el.addEventListener('click', async () => {
        try {
          await DataService.markNotificationRead(el.dataset.id);
          el.classList.remove('unread');
          el.querySelector('.unread-dot')?.remove();
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
  }

  markAllBtn.addEventListener('click', async () => {
    try {
      await DataService.markAllNotificationsRead();
      StudentHub.toast('All caught up', { icon: 'check' });
      load();
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  load();
});
