import { apiRequest } from './api.js';
import { initHeaderAndSidebar, requireAuth, showToast } from './auth.js';
import { escapeHtml, formatDate } from './config.js';

export async function initNotificationsPage() {
  const user = await requireAuth();
  if (!user) return;
  await initHeaderAndSidebar('notifications');

  const container = document.getElementById('notifications-list');

  async function loadNotifications() {
    try {
      const res = await apiRequest('/notifications');
      const items = res.notifications || [];
      if (!items.length) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>You are all caught up</h3>
            <p>Notifications about claim submissions, approvals, and item status changes appear here.</p>
          </div>`;
        return;
      }

      container.innerHTML = items
        .map(
          (n) => `
          <div class="panel-box" style="margin-bottom:0.85rem;${n.isRead ? 'opacity:0.75;' : 'border-color:var(--accent-blue);'}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;">
              <div>
                <div style="font-weight:600;font-size:0.98rem;">
                  ${escapeHtml(n.title)} ${n.isRead ? '' : '· Unread'}
                </div>
                <p style="margin:0.35rem 0 0;color:var(--text-secondary);font-size:0.9rem;">${escapeHtml(n.message)}</p>
                <div class="mono" style="margin-top:0.45rem;font-size:0.78rem;color:var(--text-secondary);">${formatDate(n.createdAt)}</div>
              </div>
              <div style="display:flex;gap:0.5rem;flex-shrink:0;">
                ${
                  n.relatedItemId
                    ? `<a href="/item-details.html?id=${encodeURIComponent(n.relatedItemId)}" class="btn btn-secondary btn-sm">View Item</a>`
                    : ''
                }
                ${
                  !n.isRead
                    ? `<button class="btn btn-primary btn-sm" data-mark-read="${escapeHtml(n.id)}">Mark Read</button>`
                    : ''
                }
              </div>
            </div>
          </div>`
        )
        .join('');

      container.querySelectorAll('[data-mark-read]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-mark-read');
          try {
            await apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
            loadNotifications();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  }

  document.getElementById('mark-all-read-btn')?.addEventListener('click', async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      showToast('All notifications marked as read.', 'success');
      loadNotifications();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  await loadNotifications();
}
