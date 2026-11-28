import { apiRequest } from './api.js';
import { initHeaderAndSidebar, requireAdmin, showToast } from './auth.js';
import { escapeHtml, ITEM_STATUSES } from './config.js';

const chartInstances = {};

function renderChart(canvasId, config) {
  const el = document.getElementById(canvasId);
  if (!el || typeof window.Chart !== 'function') return;
  if (chartInstances[canvasId]) {
    chartInstances[canvasId].destroy();
  }
  chartInstances[canvasId] = new window.Chart(el.getContext('2d'), config);
}

function askConfirmation(title, message) {
  const modal = document.getElementById('admin-confirm-modal');
  const titleEl = document.getElementById('admin-confirm-title');
  const msgEl = document.getElementById('admin-confirm-message');
  const okBtn = document.getElementById('admin-confirm-ok');
  const cancelBtn = document.getElementById('admin-confirm-cancel');

  if (!modal || !okBtn || !cancelBtn) {
    return Promise.resolve(true);
  }

  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = message;
  modal.classList.add('open');

  return new Promise((resolve) => {
    const cleanup = (result) => {
      modal.classList.remove('open');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
  });
}

export async function initAdminPage() {
  const admin = await requireAdmin();
  if (!admin) return;
  await initHeaderAndSidebar('admin');

  let claimStatusFilter = 'All';
  let allClaimsCache = [];

  function renderClaimsTable() {
    const claimsBody = document.getElementById('admin-claims-body');
    if (!claimsBody) return;
    const filtered =
      claimStatusFilter === 'All'
        ? allClaimsCache
        : allClaimsCache.filter((c) => c.status === claimStatusFilter);

    claimsBody.innerHTML = filtered.length
      ? filtered
          .map(
            (c) => `
            <tr>
              <td>${escapeHtml(c.item?.itemName || 'Item')}</td>
              <td>${escapeHtml(c.claimant?.name || 'Student')} <span class="mono" style="color:var(--text-secondary);font-size:0.78rem;">${escapeHtml(c.claimant?.studentId || '')}</span></td>
              <td>${escapeHtml(c.verificationDetails)}</td>
              <td><strong>${escapeHtml(c.status)}</strong></td>
              <td>
                ${
                  c.status === 'Pending'
                    ? `<div style="display:flex;gap:0.45rem;">
                        <button class="btn btn-primary btn-sm" data-admin-claim="${escapeHtml(c.id)}" data-decision="Approved">Approve</button>
                        <button class="btn btn-danger btn-sm" data-admin-claim="${escapeHtml(c.id)}" data-decision="Rejected">Reject</button>
                      </div>`
                    : `<span style="color:var(--text-secondary);font-size:0.8rem;">Reviewed</span>`
                }
              </td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan="5" style="text-align:center;color:var(--text-secondary);">No ${claimStatusFilter === 'All' ? '' : claimStatusFilter.toLowerCase()} claims recorded.</td></tr>`;

    claimsBody.querySelectorAll('[data-admin-claim]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-admin-claim');
        const status = btn.getAttribute('data-decision');
        if (status === 'Rejected') {
          const ok = await askConfirmation('Reject Ownership Claim', 'Are you sure you want to reject this verification claim? The claimant will be notified.');
          if (!ok) return;
        }
        try {
          await apiRequest(`/claims/${encodeURIComponent(id)}/review`, {
            method: 'PATCH',
            body: { status },
          });
          showToast(`Claim ${status.toLowerCase()}.`, 'success');
          loadAllAdminData();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  document.querySelectorAll('[data-admin-claim-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      claimStatusFilter = btn.getAttribute('data-admin-claim-filter') || 'All';
      document.querySelectorAll('[data-admin-claim-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      renderClaimsTable();
    });
  });

  async function loadAllAdminData() {
    try {
      const [analytics, usersRes, itemsRes, claimsRes, locRes] = await Promise.all([
        apiRequest('/admin/analytics'),
        apiRequest('/admin/users'),
        apiRequest('/admin/items?limit=50'),
        apiRequest('/admin/claims'),
        apiRequest('/items/locations'),
      ]);

      const s = analytics.summary;
      document.getElementById('admin-kpi-users').textContent = s.totalUsers;
      document.getElementById('admin-kpi-lost').textContent = s.totalLost;
      document.getElementById('admin-kpi-found').textContent = s.totalFound;
      document.getElementById('admin-kpi-pending').textContent = s.pendingClaims;
      document.getElementById('admin-kpi-returned').textContent = s.returnedItems;

      // 1. Lost vs Found Doughnut
      renderChart('chart-lost-found', {
        type: 'doughnut',
        data: {
          labels: ['Lost Items', 'Found Items'],
          datasets: [{
            data: [analytics.charts.lostVsFound.lost, analytics.charts.lostVsFound.found],
            backgroundColor: ['#f87171', '#34d399'],
            borderColor: '#111925',
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } },
        },
      });

      // 2. Items by Category Bar Chart
      const catEntries = Object.entries(analytics.charts.byCategory);
      renderChart('chart-categories', {
        type: 'bar',
        data: {
          labels: catEntries.map(([k]) => k),
          datasets: [{
            label: 'Items',
            data: catEntries.map(([, v]) => v),
            backgroundColor: '#527da8',
            borderRadius: 5,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.12)' } },
          },
          plugins: { legend: { display: false } },
        },
      });

      // 3. Claims by Status Pie
      renderChart('chart-claims-status', {
        type: 'pie',
        data: {
          labels: ['Pending', 'Approved', 'Rejected'],
          datasets: [{
            data: [
              analytics.charts.claimsByStatus.Pending,
              analytics.charts.claimsByStatus.Approved,
              analytics.charts.claimsByStatus.Rejected,
            ],
            backgroundColor: ['#fbbf24', '#34d399', '#f87171'],
            borderColor: '#111925',
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } },
        },
      });

      // 4. Monthly Reports Bar
      const monthly = analytics.charts.monthlyReports || [];
      renderChart('chart-monthly', {
        type: 'bar',
        data: {
          labels: monthly.map((m) => m.month),
          datasets: [
            { label: 'Lost', data: monthly.map((m) => m.lost), backgroundColor: '#f87171', borderRadius: 4 },
            { label: 'Found', data: monthly.map((m) => m.found), backgroundColor: '#527da8', borderRadius: 4 },
            { label: 'Returned', data: monthly.map((m) => m.returned), backgroundColor: '#34d399', borderRadius: 4 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.12)' } },
          },
          plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } },
        },
      });

      allClaimsCache = claimsRes.claims || [];
      renderClaimsTable();

      const itemsBody = document.getElementById('admin-items-body');
      if (itemsBody) {
        itemsBody.innerHTML = itemsRes.items
          .map(
            (i) => `
            <tr>
              <td><a href="/item-details.html?id=${encodeURIComponent(i.id)}" class="auth-link">${escapeHtml(i.itemName)}</a></td>
              <td>${escapeHtml(i.listingType.toUpperCase())}</td>
              <td>${escapeHtml(i.category)}</td>
              <td>${escapeHtml(i.campusLocation)}</td>
              <td>
                <select class="form-select" style="padding:0.35rem 0.5rem;min-width:130px;" data-item-status-select="${escapeHtml(i.id)}">
                  ${ITEM_STATUSES.map((st) => `<option value="${st}" ${i.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                </select>
              </td>
              <td>
                <button class="btn btn-danger btn-sm" data-admin-delete-item="${escapeHtml(i.id)}">Delete</button>
              </td>
            </tr>`
          )
          .join('');

        itemsBody.querySelectorAll('[data-item-status-select]').forEach((sel) => {
          sel.addEventListener('change', async () => {
            const id = sel.getAttribute('data-item-status-select');
            try {
              await apiRequest(`/admin/items/${encodeURIComponent(id)}/status`, {
                method: 'PATCH',
                body: { status: sel.value },
              });
              showToast('Item status updated.', 'success');
              loadAllAdminData();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        });

        itemsBody.querySelectorAll('[data-admin-delete-item]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-admin-delete-item');
            const ok = await askConfirmation('Delete Item Listing', 'Remove this listing permanently from the campus portal?');
            if (!ok) return;
            try {
              await apiRequest(`/admin/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
              showToast('Listing deleted.', 'success');
              loadAllAdminData();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        });
      }

      const usersBody = document.getElementById('admin-users-body');
      if (usersBody) {
        usersBody.innerHTML = usersRes.users
          .map(
            (u) => `
            <tr>
              <td>${escapeHtml(u.name)}</td>
              <td>${escapeHtml(u.email)}</td>
              <td class="mono">${escapeHtml(u.studentId)}</td>
              <td>${escapeHtml(u.role.toUpperCase())}</td>
              <td>${u.isActive !== false ? 'Active' : 'Suspended'}</td>
              <td>
                <button class="btn btn-secondary btn-sm" data-toggle-active="${escapeHtml(u.id)}" data-current="${u.isActive !== false}">
                  ${u.isActive !== false ? 'Suspend' : 'Activate'}
                </button>
              </td>
            </tr>`
          )
          .join('');

        usersBody.querySelectorAll('[data-toggle-active]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-toggle-active');
            const currentlyActive = btn.getAttribute('data-current') === 'true';
            try {
              await apiRequest(`/admin/users/${encodeURIComponent(id)}`, {
                method: 'PATCH',
                body: { isActive: !currentlyActive },
              });
              showToast('User status updated.', 'success');
              loadAllAdminData();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        });
      }

      const locList = document.getElementById('admin-locations-list');
      if (locList) {
        locList.innerHTML = (locRes.locations || [])
          .map(
            (loc) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:0.55rem 0;border-bottom:1px solid var(--border-color);">
              <span>${escapeHtml(loc.name)} ${loc.buildingCode ? `<span class="mono" style="color:var(--text-secondary);font-size:0.78rem;">(${escapeHtml(loc.buildingCode)})</span>` : ''}</span>
              ${loc.id ? `<button class="btn btn-danger btn-sm" data-del-loc="${escapeHtml(loc.id)}">Remove</button>` : ''}
            </div>`
          )
          .join('');

        locList.querySelectorAll('[data-del-loc]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-del-loc');
            try {
              await apiRequest(`/admin/locations/${encodeURIComponent(id)}`, { method: 'DELETE' });
              showToast('Location removed.', 'success');
              loadAllAdminData();
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        });
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  document.getElementById('add-location-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('new-loc-name').value.trim();
    const buildingCode = document.getElementById('new-loc-code').value.trim();
    if (!name) return;
    try {
      await apiRequest('/admin/locations', {
        method: 'POST',
        body: { name, buildingCode },
      });
      document.getElementById('new-loc-name').value = '';
      document.getElementById('new-loc-code').value = '';
      showToast('Campus location added.', 'success');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  await loadAllAdminData();
}
