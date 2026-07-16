/* ============================================================
   EduVerse — support.js  (support.html)
   ============================================================ */

const FAQ_ITEMS = [
  { q: 'How do credit points work?', a: 'You earn +10 for sharing a note, +5 more when an admin approves it, +3 per correct quiz answer, and +2 for checking off a routine item.' },
  { q: 'Can I change my class after onboarding?', a: 'Not directly yet — raise a ticket here and support can update it for you.' },
  { q: 'Why was my upload rejected?', a: 'An admin reviews every upload before it goes live. If it was unclear, blurry, or off-topic, you can upload a clearer version any time.' },
  { q: 'Is this really anonymous?', a: 'Yes — your account is a randomly generated Ghost ID with no name, email, or phone number attached.' },
  { q: 'How do I join a live class?', a: 'Go to Live Classes in the sidebar, pick your class, and tap "Join now" on anything marked Live.' },
];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  const tabButtons = document.querySelectorAll('.tab-btn');
  const panels = { 'my-tickets': 'panel-my-tickets', 'new-ticket': 'panel-new-ticket', faq: 'panel-faq' };
  const ticketThread = document.getElementById('ticket-thread');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      Object.values(panels).forEach((id) => document.getElementById(id).classList.add('hidden'));
      document.getElementById(panels[btn.dataset.tab]).classList.remove('hidden');
      ticketThread.classList.add('hidden');
    });
  });

  document.getElementById('faq-list').innerHTML = FAQ_ITEMS.map((item) => `
    <div class="stat-block">
      <div style="font-weight:600;font-size:13.5px;margin-bottom:4px;">${item.q}</div>
      <div class="text-secondary" style="font-size:12.5px;">${item.a}</div>
    </div>`).join('');

  const STATUS_LABEL = { open: 'Open', in_progress: 'In Progress', closed: 'Closed' };

  async function loadTickets() {
    const list = document.getElementById('ticket-list');
    list.innerHTML = `<div class="chapter-card skeleton" style="height:60px;animation:none;opacity:1;"></div>`.repeat(2);
    const tickets = await DataService.getMyTickets();
    if (!tickets.length) {
      list.innerHTML = `<div class="empty-state">${StudentHub.icon('bell')}<h3>No tickets yet</h3><p>Raise one from the "Raise a Ticket" tab if you run into an issue.</p></div>`;
      return;
    }
    list.innerHTML = tickets.map((t) => `
      <div class="chapter-card" data-id="${t.id}">
        <div class="chapter-info">
          <div class="tile-title">${t.subject}</div>
          <div class="tile-meta">${StudentHub.timeAgo(t.createdAt)}</div>
        </div>
        <span class="chip ${t.status === 'closed' ? '' : 'chip-accent'}">${STATUS_LABEL[t.status]}</span>
        <span class="chapter-arrow">${StudentHub.icon('chevron-right')}</span>
      </div>`).join('');

    list.querySelectorAll('.chapter-card').forEach((row) => {
      row.addEventListener('click', () => openThread(row.dataset.id));
    });
  }

  let currentTicketId = null;
  async function openThread(id) {
    currentTicketId = id;
    const ticket = await DataService.getTicket(id);
    document.getElementById('thread-subject').textContent = ticket.subject;
    document.getElementById('thread-message').textContent = ticket.message;
    const statusEl = document.getElementById('thread-status');
    statusEl.textContent = STATUS_LABEL[ticket.status];
    statusEl.className = `chip mt-8 ${ticket.status === 'closed' ? '' : 'chip-accent'}`;

    const repliesBox = document.getElementById('thread-replies');
    repliesBox.innerHTML = ticket.replies.map((r) => `
      <div class="stat-block" style="${r.isStaff ? 'border-color:var(--accent);' : ''}">
        <div class="text-secondary mono" style="font-size:11px;margin-bottom:4px;">${r.isStaff ? 'Support team' : 'You'} · ${StudentHub.timeAgo(r.createdAt)}</div>
        <div style="font-size:13px;">${r.message}</div>
      </div>`).join('') || '<p class="text-muted" style="font-size:12.5px;">No replies yet.</p>';

    document.querySelectorAll('.support-panel').forEach((p) => p.classList.add('hidden'));
    ticketThread.classList.remove('hidden');
  }

  document.getElementById('back-to-tickets').addEventListener('click', () => {
    ticketThread.classList.add('hidden');
    document.getElementById('panel-my-tickets').classList.remove('hidden');
    loadTickets();
  });

  document.getElementById('reply-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('reply-input');
    if (!input.value.trim()) return;
    try {
      await DataService.replyToTicket(currentTicketId, input.value.trim());
      input.value = '';
      openThread(currentTicketId);
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  document.getElementById('ticket-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const subject = document.getElementById('ticket-subject').value.trim();
    const message = document.getElementById('ticket-message').value.trim();
    try {
      await DataService.createTicket(subject, message);
      StudentHub.toast('Ticket submitted — we\'ll get back to you soon', { icon: 'check' });
      e.target.reset();
      tabButtons[0].click();
      loadTickets();
    } catch (err) { StudentHub.toast(err.message, { icon: 'x' }); }
  });

  loadTickets();
});
