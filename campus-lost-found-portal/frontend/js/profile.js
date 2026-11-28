import { apiRequest } from './api.js';
import { initHeaderAndSidebar, requireAuth, showToast } from './auth.js';
import { escapeHtml, formatDate, statusClass } from './config.js';

export async function initProfilePage() {
  const user = await requireAuth();
  if (!user) return;
  await initHeaderAndSidebar('profile');

  document.getElementById('prof-name').value = user.name || '';
  document.getElementById('prof-email').value = user.email || '';
  document.getElementById('prof-student-id').value = user.studentId || '';
  document.getElementById('prof-phone').value = user.phone || '';
  document.getElementById('prof-dept').value = user.department || '';

  document.getElementById('profile-update-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('prof-name').value.trim();
    const phone = document.getElementById('prof-phone').value.trim();
    const department = document.getElementById('prof-dept').value.trim();
    try {
      const res = await apiRequest('/users/profile', {
        method: 'PUT',
        body: { name, phone, department },
      });
      showToast('Profile updated successfully.', 'success');
      document.getElementById('sidebar-user-name').textContent = res.user.name;
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('password-change-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('curr-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmNew = document.getElementById('confirm-new-password').value;

    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmNew) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    try {
      await apiRequest('/users/change-password', {
        method: 'PUT',
        body: { currentPassword, newPassword },
      });
      document.getElementById('password-change-form').reset();
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Load user's reports & claims summary
  try {
    const dash = await apiRequest('/users/dashboard');
    const reportsEl = document.getElementById('profile-reports-list');
    if (reportsEl) {
      reportsEl.innerHTML = dash.myItems.length
        ? dash.myItems
            .map(
              (i) => `
              <div class="activity-row">
                <div>
                  <a href="/item-details.html?id=${encodeURIComponent(i.id)}" class="auth-link">${escapeHtml(i.itemName)}</a>
                  <div style="font-size:0.8rem;color:var(--text-secondary);">${escapeHtml(i.listingType.toUpperCase())} · ${escapeHtml(i.campusLocation)}</div>
                </div>
                <span class="item-status-text ${statusClass(i.status)}">${escapeHtml(i.status)}</span>
              </div>`
            )
            .join('')
        : '<p style="color:var(--text-secondary);margin:0;">No reports yet.</p>';
    }

    const claimsEl = document.getElementById('profile-claims-list');
    if (claimsEl) {
      claimsEl.innerHTML = dash.myClaims.length
        ? dash.myClaims
            .map(
              (c) => `
              <div class="activity-row">
                <div>
                  <strong>${escapeHtml(c.item?.itemName || 'Item')}</strong>
                  <div style="font-size:0.8rem;color:var(--text-secondary);">${escapeHtml(c.status)} · ${formatDate(c.createdAt)}</div>
                </div>
              </div>`
            )
            .join('')
        : '<p style="color:var(--text-secondary);margin:0;">No claims submitted yet.</p>';
    }
  } catch {
    // Non-blocking
  }
}
