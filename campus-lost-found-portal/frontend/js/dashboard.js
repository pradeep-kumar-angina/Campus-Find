import { apiRequest } from './api.js';
import { initHeaderAndSidebar, requireAuth } from './auth.js';
import { escapeHtml, formatDate, statusClass } from './config.js';

export async function initDashboardPage() {
  const user = await requireAuth();
  if (!user) return;
  await initHeaderAndSidebar('dashboard');

  const welcomeEl = document.getElementById('dashboard-welcome');
  if (welcomeEl) welcomeEl.textContent = `Welcome back, ${user.name}!`;

  try {
    const data = await apiRequest('/users/dashboard');
    const { summary, myItems, myClaims, recentNotifications } = data;

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val ?? 0);
    };
    setVal('kpi-total-reports', summary.totalReports);
    setVal('kpi-lost-items', summary.lostItems);
    setVal('kpi-found-items', summary.foundItems);
    setVal('kpi-pending-claims', summary.pendingClaims);
    setVal('kpi-approved-claims', summary.approvedClaims);

    const canvas = document.getElementById('dashboard-overview-chart');
    if (canvas && typeof window.Chart === 'function') {
      new window.Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ['Lost Reports', 'Found Reports', 'Pending Claims', 'Approved Claims'],
          datasets: [
            {
              data: [
                summary.lostItems || 0,
                summary.foundItems || 0,
                summary.pendingClaims || 0,
                summary.approvedClaims || 0,
              ],
              backgroundColor: ['#f87171', '#34d399', '#fbbf24', '#527da8'],
              borderColor: '#111925',
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: '#94a3b8', boxWidth: 12, padding: 14 },
            },
          },
        },
      });
    }

    const activityEl = document.getElementById('dashboard-recent-activity');
    if (activityEl) {
      if (recentNotifications.length === 0) {
        activityEl.innerHTML = '<p style="color:var(--text-secondary);margin:0;">No recent notifications yet. Report an item or track a claim to see updates here.</p>';
      } else {
        activityEl.innerHTML = recentNotifications
          .map(
            (n) => `
            <div class="activity-row">
              <div>
                <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(n.title)}</div>
                <div style="font-size:0.82rem;color:var(--text-secondary);">${escapeHtml(n.message)}</div>
              </div>
              <span class="mono" style="font-size:0.76rem;color:var(--text-secondary);white-space:nowrap;">${formatDate(n.createdAt)}</span>
            </div>`
          )
          .join('');
      }
    }

    const reportsBody = document.getElementById('dashboard-my-reports-body');
    if (reportsBody) {
      if (myItems.length === 0) {
        reportsBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-secondary);">You have not reported any items yet. <a href="/report-item.html" class="auth-link">Report an item</a></td></tr>';
      } else {
        reportsBody.innerHTML = myItems
          .map(
            (item) => `
            <tr>
              <td><a href="/item-details.html?id=${encodeURIComponent(item.id)}" class="auth-link">${escapeHtml(item.itemName)}</a></td>
              <td>${escapeHtml(item.listingType.toUpperCase())}</td>
              <td>${escapeHtml(item.campusLocation)}</td>
              <td class="mono">${formatDate(item.dateLostOrFound)}</td>
              <td><span class="item-status-text ${statusClass(item.status)}">${escapeHtml(item.status)}</span></td>
            </tr>`
          )
          .join('');
      }
    }

    const claimsBody = document.getElementById('dashboard-my-claims-body');
    if (claimsBody) {
      if (myClaims.length === 0) {
        claimsBody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-secondary);">You have not submitted any claims yet.</td></tr>';
      } else {
        claimsBody.innerHTML = myClaims
          .map(
            (c) => `
            <tr>
              <td>${escapeHtml(c.item?.itemName || 'Item')}</td>
              <td>${escapeHtml(c.status)}</td>
              <td class="mono">${formatDate(c.createdAt)}</td>
              <td>${escapeHtml(c.adminResponse || 'Awaiting review')}</td>
            </tr>`
          )
          .join('');
      }
    }
  } catch (err) {
    console.error(err);
  }
}
