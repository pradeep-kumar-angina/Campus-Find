import { apiRequest } from './api.js';
import { getCurrentUser, initHeaderAndSidebar, requireAuth, showToast } from './auth.js';
import { CATEGORIES, DEFAULT_LOCATIONS, escapeHtml, formatDate, renderItemCard, safeImageUrl, statusClass } from './config.js';

function renderLocationOptions(selectEl, locationNames, includeAllOption = false) {
  if (!selectEl) return;
  const currentValue = selectEl.value;
  selectEl.innerHTML = includeAllOption
    ? '<option value="All">All Locations</option>'
    : '<option value="">Select campus location</option>';
  locationNames.forEach((name) => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    selectEl.appendChild(opt);
  });
  if (currentValue && locationNames.includes(currentValue)) {
    selectEl.value = currentValue;
  }
}

async function populateLocationSelect(selectEl, includeAllOption = false) {
  if (!selectEl) return;
  renderLocationOptions(selectEl, DEFAULT_LOCATIONS, includeAllOption);
  try {
    const res = await apiRequest('/items/locations');
    const names = (res.locations || []).map((loc) => loc.name).filter(Boolean);
    if (names.length > 0) {
      renderLocationOptions(selectEl, names, includeAllOption);
    }
  } catch {
    // Keep default locations if API request fails
  }
}

function populateCategorySelect(selectEl, includeAllOption = false) {
  if (!selectEl) return;
  selectEl.innerHTML = includeAllOption ? '<option value="All">All Categories</option>' : '<option value="">Select category</option>';
  CATEGORIES.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = c.name;
    selectEl.appendChild(opt);
  });
}

// ==========================================
// BROWSE ITEMS PAGE
// ==========================================
export async function initBrowsePage() {
  const user = await initHeaderAndSidebar('browse');

  const params = new URLSearchParams(window.location.search);
  const state = {
    search: params.get('search') || '',
    category: params.get('category') || 'All',
    location: params.get('location') || 'All',
    type: params.get('type') || 'All',
    date: params.get('date') || '',
    sort: params.get('sort') || 'newest',
    page: Number(params.get('page')) || 1,
    limit: 9,
  };

  const searchInput = document.getElementById('browse-search-input');
  const categorySelect = document.getElementById('browse-category-select');
  const locationSelect = document.getElementById('browse-location-select');
  const dateInput = document.getElementById('browse-date-input');
  const sortSelect = document.getElementById('browse-sort-select');
  const grid = document.getElementById('browse-items-grid');
  const paginationEl = document.getElementById('browse-pagination');
  const resultsSummary = document.getElementById('browse-results-summary');

  populateCategorySelect(categorySelect, true);
  await populateLocationSelect(locationSelect, true);

  if (searchInput) searchInput.value = state.search;
  if (categorySelect) categorySelect.value = state.category;
  if (locationSelect) locationSelect.value = state.location;
  if (dateInput) dateInput.value = state.date;
  if (sortSelect) sortSelect.value = state.sort;

  const typeButtons = document.querySelectorAll('[data-filter-type]');
  const categoryTabButtons = document.querySelectorAll('[data-filter-category]');

  const syncControls = () => {
    typeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-filter-type') === state.type);
    });
    categoryTabButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-filter-category') === state.category);
    });
  };
  syncControls();

  function resetAllFilters() {
    state.search = '';
    state.category = 'All';
    state.location = 'All';
    state.type = 'All';
    state.date = '';
    state.sort = 'newest';
    state.page = 1;
    if (searchInput) searchInput.value = '';
    if (categorySelect) categorySelect.value = 'All';
    if (locationSelect) locationSelect.value = 'All';
    if (dateInput) dateInput.value = '';
    if (sortSelect) sortSelect.value = 'newest';
    syncControls();
    loadItems();
  }

  async function loadItems() {
    if (!grid) return;
    grid.innerHTML = '<div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div>';
    const query = new URLSearchParams({
      search: state.search,
      category: state.category,
      location: state.location,
      type: state.type,
      sort: state.sort,
      page: String(state.page),
      limit: String(state.limit),
    });
    if (state.date) query.set('date', state.date);

    try {
      const res = await apiRequest(`/items?${query.toString()}`);
      const { items, pagination } = res;

      if (resultsSummary) {
        resultsSummary.textContent = `Showing ${items.length} of ${pagination.total} items · Page ${pagination.page} of ${pagination.totalPages}`;
      }

      if (items.length === 0) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <h3>No matching items found</h3>
            <p>Try clearing one of your filters or search with another keyword.</p>
            <button type="button" class="btn btn-secondary" id="clear-filters-btn">Reset All Filters</button>
          </div>`;
        document.getElementById('clear-filters-btn')?.addEventListener('click', resetAllFilters);
      } else {
        grid.innerHTML = items.map((item) => renderItemCard(item, user)).join('');
      }

      if (paginationEl) {
        if (pagination.totalPages <= 1) {
          paginationEl.innerHTML = '';
        } else {
          let html = `<button class="btn btn-secondary btn-sm" ${pagination.page <= 1 ? 'disabled' : ''} data-page="${pagination.page - 1}">Previous</button>`;
          for (let p = 1; p <= pagination.totalPages; p++) {
            html += `<button class="btn ${p === pagination.page ? 'btn-primary' : 'btn-secondary'} btn-sm" data-page="${p}">${p}</button>`;
          }
          html += `<button class="btn btn-secondary btn-sm" ${pagination.page >= pagination.totalPages ? 'disabled' : ''} data-page="${pagination.page + 1}">Next</button>`;
          paginationEl.innerHTML = html;
          paginationEl.querySelectorAll('[data-page]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const targetPage = Number(btn.getAttribute('data-page'));
              if (targetPage >= 1 && targetPage <= pagination.totalPages) {
                state.page = targetPage;
                loadItems();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            });
          });
        }
      }
    } catch (err) {
      grid.innerHTML = `<div class="alert alert-danger" style="grid-column: 1 / -1;">${escapeHtml(err.message)}</div>`;
    }
  }

  document.getElementById('browse-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = searchInput.value.trim();
    state.page = 1;
    loadItems();
  });

  categorySelect?.addEventListener('change', () => {
    state.category = categorySelect.value;
    state.page = 1;
    syncControls();
    loadItems();
  });

  categoryTabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.category = btn.getAttribute('data-filter-category') || 'All';
      if (categorySelect) categorySelect.value = state.category;
      state.page = 1;
      syncControls();
      loadItems();
    });
  });

  locationSelect?.addEventListener('change', () => {
    state.location = locationSelect.value;
    state.page = 1;
    loadItems();
  });

  dateInput?.addEventListener('change', () => {
    state.date = dateInput.value;
    state.page = 1;
    loadItems();
  });

  sortSelect?.addEventListener('change', () => {
    state.sort = sortSelect.value;
    state.page = 1;
    loadItems();
  });

  typeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.type = btn.getAttribute('data-filter-type');
      state.page = 1;
      syncControls();
      loadItems();
    });
  });

  document.getElementById('reset-filters-sidebar-btn')?.addEventListener('click', resetAllFilters);

  await loadItems();
}

// ==========================================
// REPORT ITEM PAGE (WITH DUPLICATE ALERTS)
// ==========================================
export async function initReportItemPage() {
  const params = new URLSearchParams(window.location.search);
  const preselectedType = params.get('type') === 'found' ? 'found' : 'lost';
  const activeNav = preselectedType === 'found' ? 'report-found' : 'report-lost';

  const categorySelect = document.getElementById('item-category');
  const locationSelect = document.getElementById('item-location');
  populateCategorySelect(categorySelect, false);
  const locPromise = populateLocationSelect(locationSelect, false);

  const radio = document.querySelector(`input[name="listingType"][value="${preselectedType}"]`);
  if (radio) radio.checked = true;

  const pageHeading = document.getElementById('report-page-title');
  const syncHeading = (type) => {
    if (pageHeading) {
      pageHeading.textContent = type === 'found' ? 'Report Found Item' : 'Report Lost Item';
    }
  };
  syncHeading(preselectedType);
  document.querySelectorAll('input[name="listingType"]').forEach((r) => {
    r.addEventListener('change', () => syncHeading(r.value));
  });

  const user = await requireAuth();
  if (!user) return;
  await initHeaderAndSidebar(activeNav);
  await locPromise;

  const dateInput = document.getElementById('item-date');
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }

  const fileInput = document.getElementById('item-image');
  const dropzone = document.getElementById('image-dropzone');
  const previewImg = document.getElementById('image-preview');
  const fileLabel = document.getElementById('image-file-name');
  const clearImageBtn = document.getElementById('clear-image-btn');
  let selectedFile = null;

  function applySelectedFile(file) {
    if (!file) {
      selectedFile = null;
      previewImg.src = '';
      previewImg.classList.add('hidden');
      clearImageBtn?.classList.add('hidden');
      fileLabel.textContent = 'PNG, JPG, JPEG, WebP, or AVIF up to 10 MB';
      return;
    }

    const allowedExt = /\.(jpg|jpeg|png|webp|gif|avif|jfif)$/i;
    const isImageMime = file.type ? file.type.startsWith('image/') : false;
    if (!isImageMime && !allowedExt.test(file.name || '')) {
      showToast('Please select a valid image file (PNG, JPG, JPEG, WebP).', 'error');
      if (fileInput) fileInput.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('Image must be 10 MB or smaller.', 'error');
      if (fileInput) fileInput.value = '';
      return;
    }

    selectedFile = file;
    fileLabel.textContent = `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
    clearImageBtn?.classList.remove('hidden');

    const reader = new FileReader();
    reader.onload = (ev) => {
      previewImg.src = ev.target.result;
      previewImg.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  }

  fileInput?.addEventListener('change', () => {
    applySelectedFile(fileInput.files?.[0] || null);
  });

  clearImageBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (fileInput) fileInput.value = '';
    applySelectedFile(null);
  });

  if (dropzone) {
    ['dragenter', 'dragover'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      });
    });
    dropzone.addEventListener('drop', (e) => {
      const dropped = e.dataTransfer?.files?.[0];
      if (dropped) {
        applySelectedFile(dropped);
      }
    });
  }

  // Live Duplicate Item Alert Detection
  const dupContainer = document.getElementById('duplicate-alert-box');
  const dupList = document.getElementById('duplicate-matches-list');
  const nameInput = document.getElementById('item-name');
  let dupTimer = null;

  async function runDuplicateCheck() {
    const itemName = nameInput.value.trim();
    const category = categorySelect.value;
    const campusLocation = locationSelect.value;
    const dateLostOrFound = dateInput.value;
    const listingType = document.querySelector('input[name="listingType"]:checked')?.value || 'lost';

    if (itemName.length < 3 || !category) {
      dupContainer?.classList.add('hidden');
      return;
    }

    try {
      const res = await apiRequest('/items/check-duplicates', {
        method: 'POST',
        body: { itemName, category, campusLocation, dateLostOrFound, listingType },
      });
      const matches = res.matches || [];
      if (matches.length > 0 && dupContainer && dupList) {
        dupList.innerHTML = matches
          .map(
            (m) => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.55rem 0;border-bottom:1px solid var(--border-color);">
              <div>
                <strong>${escapeHtml(m.itemName)}</strong>
                <div style="font-size:0.8rem;opacity:0.85;">${escapeHtml(m.listingType.toUpperCase())} · ${escapeHtml(m.campusLocation)} · ${formatDate(m.dateLostOrFound)} (${m.confidence}% match)</div>
              </div>
              <a href="/item-details.html?id=${encodeURIComponent(m.id)}" class="btn btn-secondary btn-sm">Inspect</a>
            </div>`
          )
          .join('');
        dupContainer.classList.remove('hidden');
      } else {
        dupContainer?.classList.add('hidden');
      }
    } catch {
      // Non-blocking check
    }
  }

  [nameInput, categorySelect, locationSelect, dateInput].forEach((el) => {
    el?.addEventListener('input', () => {
      clearTimeout(dupTimer);
      dupTimer = setTimeout(runDuplicateCheck, 350);
    });
    el?.addEventListener('change', runDuplicateCheck);
  });

  const form = document.getElementById('report-item-form');
  const alertBox = document.getElementById('report-alert');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('hidden');

    const listingType = document.querySelector('input[name="listingType"]:checked')?.value;
    const itemName = nameInput.value.trim();
    const category = categorySelect.value;
    const campusLocation = locationSelect.value;
    const dateLostOrFound = dateInput.value;
    const description = document.getElementById('item-description').value.trim();

    if (!listingType || itemName.length < 2 || !category || !campusLocation || !dateLostOrFound || description.length < 10) {
      alertBox.className = 'alert alert-danger';
      alertBox.textContent = 'Please complete all required fields (description must be at least 10 characters).';
      alertBox.classList.remove('hidden');
      return;
    }

    const formData = new FormData();
    formData.append('listingType', listingType);
    formData.append('itemName', itemName);
    formData.append('category', category);
    formData.append('campusLocation', campusLocation);
    formData.append('dateLostOrFound', dateLostOrFound);
    formData.append('description', description);
    if (selectedFile || fileInput?.files?.[0]) {
      formData.append('image', selectedFile || fileInput.files[0]);
    }

    const submitBtn = document.getElementById('report-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting report...';

    try {
      const res = await apiRequest('/items', {
        method: 'POST',
        body: formData,
      });
      showToast('Report submitted successfully!', 'success');
      window.location.href = `/item-details.html?id=${encodeURIComponent(res.item.id)}`;
    } catch (err) {
      alertBox.className = 'alert alert-danger';
      alertBox.textContent = err.message;
      alertBox.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Report';
    }
  });
}

// ==========================================
// ITEM DETAILS PAGE
// ==========================================
export async function initItemDetailsPage() {
  const user = await getCurrentUser();
  await initHeaderAndSidebar('browse');

  const params = new URLSearchParams(window.location.search);
  const itemId = params.get('id');
  const openClaimIntent = params.get('claim') === '1';
  const root = document.getElementById('item-details-root');
  const similarGrid = document.getElementById('similar-items-grid');

  if (!itemId) {
    root.innerHTML = '<div class="alert alert-danger">No item ID specified. <a href="/browse-items.html" class="auth-link">Browse all items</a>.</div>';
    return;
  }

  try {
    const res = await apiRequest(`/items/${encodeURIComponent(itemId)}`);
    const { item, similarItems } = res;
    const isOwner = user && String(user.id) === String(item.reporterId);
    const isAdmin = user && user.role === 'admin';
    const imgSrc = safeImageUrl(item.imageUrl);
    const mediaHtml = imgSrc
      ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.itemName)}" referrerpolicy="no-referrer">`
      : `<div class="item-card-fallback"><span>${escapeHtml(item.category)}</span></div>`;

    const canClaim = !isOwner && !['Claimed', 'Returned', 'Closed'].includes(item.status);
    const canModify = isOwner || isAdmin;

    root.innerHTML = `
      <div class="details-grid">
        <div class="details-media">${mediaHtml}</div>
        <div class="glass-card details-panel">
          <div class="item-card-meta" style="margin-bottom:0.75rem;">
            <span class="${item.listingType === 'lost' ? 'meta-type-lost' : 'meta-type-found'}">${item.listingType.toUpperCase()}</span>
            <span aria-hidden="true">·</span>
            <span>${escapeHtml(item.category)}</span>
            <span aria-hidden="true">·</span>
            <span class="item-status-text ${statusClass(item.status)}">${escapeHtml(item.status)}</span>
          </div>
          <h1 style="margin:0 0 0.75rem;font-family:var(--font-display);font-size:1.85rem;">${escapeHtml(item.itemName)}</h1>
          <p style="margin:0;color:var(--text-secondary);">${escapeHtml(item.description)}</p>

          <div class="spec-list">
            <div>
              <div class="spec-label">Campus Location</div>
              <div class="spec-value">${escapeHtml(item.campusLocation)}</div>
            </div>
            <div>
              <div class="spec-label">Date ${item.listingType === 'lost' ? 'Lost' : 'Found'}</div>
              <div class="spec-value tabular-nums">${formatDate(item.dateLostOrFound)}</div>
            </div>
            <div>
              <div class="spec-label">Reported By</div>
              <div class="spec-value">${escapeHtml(item.reporter?.name || 'Sai University Member')}</div>
            </div>
            <div>
              <div class="spec-label">Department</div>
              <div class="spec-value">${escapeHtml(item.reporter?.department || 'Campus Member')}</div>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
            ${
              canClaim
                ? `<button type="button" class="btn btn-primary" id="open-claim-modal-btn">${user ? 'Submit Claim' : 'Login to Submit Claim'}</button>`
                : ''
            }
            ${
              canModify && item.status !== 'Returned'
                ? `<button type="button" class="btn btn-secondary" id="mark-returned-btn">Mark as Returned</button>`
                : ''
            }
            ${
              canModify
                ? `<button type="button" class="btn btn-secondary" id="edit-item-btn">Edit Report</button>
                   <button type="button" class="btn btn-danger" id="delete-item-btn">Delete Listing</button>`
                : ''
            }
            <a href="/browse-items.html" class="btn btn-secondary">Back to Browse</a>
          </div>
        </div>
      </div>
    `;

    if (similarGrid) {
      similarGrid.innerHTML = similarItems?.length
        ? similarItems.map((si) => renderItemCard(si, user)).join('')
        : '<p style="color:var(--text-secondary);">No similar items in this category right now.</p>';
    }

    const claimModal = document.getElementById('claim-modal');
    const openClaimModal = () => {
      if (!user) {
        window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        return;
      }
      claimModal.classList.add('open');
    };
    document.getElementById('open-claim-modal-btn')?.addEventListener('click', openClaimModal);
    document.getElementById('claim-modal-close')?.addEventListener('click', () => claimModal.classList.remove('open'));
    if (openClaimIntent && canClaim && user) {
      claimModal.classList.add('open');
    }

    document.getElementById('claim-submit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const description = document.getElementById('claim-description').value.trim();
      const verificationDetails = document.getElementById('claim-verification').value.trim();
      const alertEl = document.getElementById('claim-modal-alert');

      try {
        await apiRequest('/claims', {
          method: 'POST',
          body: { itemId: item.id, description, verificationDetails },
        });
        showToast('Claim submitted for verification!', 'success');
        claimModal.classList.remove('open');
        setTimeout(() => window.location.reload(), 650);
      } catch (err) {
        alertEl.textContent = err.message;
        alertEl.classList.remove('hidden');
      }
    });

    document.getElementById('mark-returned-btn')?.addEventListener('click', async () => {
      try {
        await apiRequest(`/claims/items/${encodeURIComponent(item.id)}/return`, { method: 'PATCH' });
        showToast('Item marked as Returned!', 'success');
        setTimeout(() => window.location.reload(), 500);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    const editModal = document.getElementById('edit-item-modal');
    document.getElementById('edit-item-btn')?.addEventListener('click', () => {
      document.getElementById('edit-item-name').value = item.itemName;
      document.getElementById('edit-item-desc').value = item.description;
      document.getElementById('edit-item-location').value = item.campusLocation;
      editModal.classList.add('open');
    });
    document.getElementById('edit-modal-close')?.addEventListener('click', () => editModal.classList.remove('open'));

    document.getElementById('edit-item-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const itemName = document.getElementById('edit-item-name').value.trim();
      const description = document.getElementById('edit-item-desc').value.trim();
      const campusLocation = document.getElementById('edit-item-location').value.trim();
      try {
        await apiRequest(`/items/${encodeURIComponent(item.id)}`, {
          method: 'PUT',
          body: { itemName, description, campusLocation },
        });
        showToast('Listing updated.', 'success');
        editModal.classList.remove('open');
        setTimeout(() => window.location.reload(), 450);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('delete-item-btn')?.addEventListener('click', async () => {
      try {
        await apiRequest(`/items/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
        showToast('Listing deleted.', 'success');
        window.location.href = '/dashboard.html';
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}
