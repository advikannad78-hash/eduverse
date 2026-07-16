/* ============================================================
   StudentHub — cards.js
   Reusable card-building functions shared by dashboard, class,
   class, and chapter pages.
   ============================================================ */

const Cards = (() => {

  function gradientStyle(gradient) {
    if (!gradient) return '';
    return `style="--tile-gradient: linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})"`;
  }

  /* ---------------- Class tile (dashboard) ---------------- */
  function classTile(cls, index) {
    const locked = cls.status !== 'active';
    const href = locked ? '#' : `class.html?class=${cls.id}`;
    const statusTag = locked
      ? `<span class="coming-soon-tag">${StudentHub.icon('lock')} Coming Soon</span>`
      : `<span class="active-tag"><span class="pulse-dot"></span> Active</span>`;
    return `
      <a href="${href}" class="tile ${locked ? 'tile-locked' : ''}" ${gradientStyle(cls.gradient)}
         style="animation-delay:${index * 45}ms; ${gradientStyle(cls.gradient).replace('style="', '')}"
         ${locked ? 'onclick="return false;" tabindex="0" aria-disabled="true"' : ''}>
        <div class="tile-icon">${StudentHub.icon(locked ? 'lock' : 'layers')}</div>
        <div class="tile-body">
          <div class="tile-title">${cls.name}</div>
          <div class="tile-meta">${locked ? 'Not yet available' : `${cls.members.toLocaleString('en-IN')} members`}</div>
        </div>
        <div class="tile-footer">${statusTag}</div>
      </a>`;
  }

  /* ---------------- Chapter row (class.html) ---------------- */
  function chapterRow(chapter, classId, index) {
    const progress = chapter.progress || 0;
    const circumference = 2 * Math.PI * 14;
    const offset = circumference * (1 - progress / 100);
    return `
      <a href="chapter.html?class=${classId}&chapter=${chapter.id}"
         class="chapter-card" style="animation-delay:${index * 40}ms">
        <div class="chapter-info">
          <div class="tile-title">${chapter.name}</div>
          <div class="tile-meta">${StudentHub.icon('file-text')} ${chapter.resourceCount} resources</div>
        </div>
        <svg class="progress-ring" viewBox="0 0 34 34">
          <circle class="ring-track" cx="17" cy="17" r="14"/>
          <circle class="ring-fill" cx="17" cy="17" r="14"
            stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"/>
        </svg>
        <span class="chapter-arrow">${StudentHub.icon('chevron-right')}</span>
      </a>`;
  }

  /* ---------------- Resource card (chapter.html) ---------------- */
  const FILETYPE_ICON = { pdf: 'file-text', img: 'image', doc: 'clipboard' };

  function resourceCard(resource, isPinned, index) {
    const ratingLabel = resource.rating != null ? resource.rating : 'New';
    return `
      <div class="resource-card" style="animation-delay:${index * 35}ms" data-resource-id="${resource.id}">
        ${isPinned ? `<span class="pinned-badge" title="Pinned">${StudentHub.icon('pin')}</span>` : ''}
        <div class="resource-top">
          <div class="resource-filetype">${StudentHub.icon(FILETYPE_ICON[resource.fileType] || 'file-text')}</div>
          <div class="ghost-avatar-wrap" title="${resource.user}">${StudentHub.ghostAvatarSVG(resource.user, 34)}</div>
        </div>
        <div class="resource-title">${resource.title}</div>
        <div class="resource-author mono">${resource.user} · ${StudentHub.timeAgo(resource.date)}</div>
        <div class="resource-stats">
          <span class="stat">${StudentHub.icon('star')} ${ratingLabel}</span>
          <span class="stat">${StudentHub.icon('download')} ${resource.downloads}</span>
          <span class="stat">${StudentHub.icon('heart')} ${resource.likeCount ?? 0}</span>
        </div>
        <div class="resource-actions">
          <button class="icon-btn bookmark-btn ${resource.bookmarked ? 'active' : ''}" title="Bookmark" aria-label="Bookmark">${StudentHub.icon('bookmark')}</button>
          <button class="icon-btn like-btn ${resource.liked ? 'active' : ''}" title="Like" aria-label="Like">${StudentHub.icon('heart')}</button>
          <span class="spacer"></span>
          <button class="icon-btn preview-btn" title="Preview" aria-label="Preview">${StudentHub.icon('eye')}</button>
          <button class="btn btn-secondary btn-sm open-btn">Open</button>
        </div>
      </div>`;
  }

  function skeletonTiles(n = 6) {
    return Array.from({ length: n }, () => `<div class="tile skeleton" style="animation:none;opacity:1;"></div>`).join('');
  }

  function skeletonRows(n = 6) {
    return Array.from({ length: n }, () => `<div class="chapter-card skeleton" style="animation:none;opacity:1;height:64px;"></div>`).join('');
  }

  function wireResourceActions(container) {
    container.querySelectorAll('.bookmark-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const id = btn.closest('[data-resource-id]').dataset.resourceId;
        try {
          const res = await DataService.toggleBookmark(id);
          btn.classList.toggle('active', res.bookmarked);
          StudentHub.toast(res.bookmarked ? 'Bookmarked' : 'Bookmark removed', { icon: 'bookmark' });
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
    container.querySelectorAll('.like-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const card = btn.closest('[data-resource-id]');
        const id = card.dataset.resourceId;
        try {
          const res = await DataService.toggleLike(id);
          btn.classList.toggle('active', res.liked);
          const countEl = card.querySelector('.resource-stats .stat:last-child');
          if (countEl) countEl.innerHTML = `${StudentHub.icon('heart')} ${res.likeCount}`;
          StudentHub.toast(res.liked ? 'Liked' : 'Like removed', { icon: 'heart' });
        } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
      });
    });
    container.querySelectorAll('.preview-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        StudentHub.toast('Preview is not available in this demo build', { icon: 'eye' });
      });
    });
    container.querySelectorAll('.open-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const id = btn.closest('[data-resource-id]').dataset.resourceId;
        window.open(`/api/resources/${id}/download`, '_blank');
      });
    });
  }

  return {
    classTile, chapterRow, resourceCard,
    skeletonTiles, skeletonRows, wireResourceActions,
  };
})();
