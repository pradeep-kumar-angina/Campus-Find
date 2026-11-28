import { apiRequest } from './api.js';
import { initHeaderAndSidebar, requireAuth, showToast } from './auth.js';
import { escapeHtml, formatDate } from './config.js';

export async function initClaimsPage() {
  const user = await requireAuth();
  if (!user) return;
  await initHeaderAndSidebar('claims');

  let currentFilter = 'All';

  async function loadClaims() {
    const myListEl = document.getElementById('my-claims-list');
    const receivedListEl = document.getElementById('received-claims-list');

    try {
      const q = currentFilter !== 'All' ? `?status=${encodeURIComponent(currentFilter)}` : '';
      const [myRes, recRes] = await Promise.all([
        apiRequest(`/claims/my${q}`),
        apiRequest('/claims/received'),
      ]);

      if (myListEl) {
        const claims = myRes.claims || [];
        if (claims.length === 0) {
          myListEl.innerHTML = `
            <div class="empty-state">
              <h3>No ${currentFilter === 'All' ? '' : currentFilter.toLowerCase()} claims</h3>
              <p>Browse found or lost listings to submit a verification claim.</p>
              <a href="/browse-items.html" class="btn btn-primary btn-sm">Browse Items</a>
            </div>`;
        } else {
          myListEl.innerHTML = `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Your Verification</th>
                    <th>Status</th>
                    <th>Reviewer Response</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  ${claims
                    .map(
                      (c) => `
                    <tr>
                      <td><a href="/item-details.html?id=${encodeURIComponent(c.itemId)}" class="auth-link">${escapeHtml(c.item?.itemName || 'Item')}</a></td>
                      <td>${escapeHtml(c.verificationDetails)}</td>
                      <td><strong>${escapeHtml(c.status)}</strong></td>
                      <td>${escapeHtml(c.adminResponse || 'Pending verification')}</td>
                      <td class="mono">${formatDate(c.createdAt)}</td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`;
        }
      }

      if (receivedListEl) {
        const incoming = recRes.claims || [];
        if (incoming.length === 0) {
          receivedListEl.innerHTML = '<p style="color:var(--text-secondary);margin:0;">No incoming claims on items you reported yet.</p>';
        } else {
          receivedListEl.innerHTML = incoming
            .map(
              (c) => `
              <div class="panel-box" style="margin-bottom:1rem;">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
                  <div>
                    <strong>${escapeHtml(c.item?.itemName || 'Reported Item')}</strong>
                    <div style="font-size:0.84rem;color:var(--text-secondary);">
                      Claimant: ${escapeHtml(c.claimant?.name || 'Student')} (${escapeHtml(c.claimant?.studentId || '')}) · Status: <strong>${escapeHtml(c.status)}</strong>
                    </div>
                  </div>
                  <span class="mono" style="font-size:0.8rem;color:var(--text-secondary);">${formatDate(c.createdAt)}</span>
                </div>
                <p style="margin:0.75rem 0 0.4rem;"><strong>Reason:</strong> ${escapeHtml(c.description)}</p>
                <p style="margin:0 0 0.9rem;"><strong>Verification:</strong> ${escapeHtml(c.verificationDetails)}</p>
                ${
                  c.status === 'Pending'
                    ? `<div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
                        <button class="btn btn-primary btn-sm" data-review-claim="${escapeHtml(c.id)}" data-decision="Approved">Approve Claim</button>
                        <button class="btn btn-danger btn-sm" data-review-claim="${escapeHtml(c.id)}" data-decision="Rejected">Reject Claim</button>
                      </div>`
                    : `<div style="font-size:0.85rem;color:var(--text-secondary);">Note: ${escapeHtml(c.adminResponse)}</div>`
                }
              </div>`
            )
            .join('');

          receivedListEl.querySelectorAll('[data-review-claim]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              const claimId = btn.getAttribute('data-review-claim');
              const decision = btn.getAttribute('data-decision');
              try {
                await apiRequest(`/claims/${encodeURIComponent(claimId)}/review`, {
                  method: 'PATCH',
                  body: { status: decision },
                });
                showToast(`Claim ${decision.toLowerCase()}!`, 'success');
                loadClaims();
              } catch (err) {
                showToast(err.message, 'error');
              }
            });
          });
        }
      }
    } catch (err) {
      if (myListEl) myListEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  }

  document.querySelectorAll('[data-claim-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.getAttribute('data-claim-filter');
      document.querySelectorAll('[data-claim-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      loadClaims();
    });
  });

  await loadClaims();
}
