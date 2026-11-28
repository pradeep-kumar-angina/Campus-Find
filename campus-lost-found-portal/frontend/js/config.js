export const APP_CONFIG = {
  apiBaseUrl: (typeof window !== 'undefined' && window.PORTAL_API_BASE) || '/api',
};

export const CATEGORIES = [
  { name: 'Electronics', desc: 'Laptops, phones, headphones & chargers' },
  { name: 'Bags', desc: 'Backpacks, totes & laptop sleeves' },
  { name: 'Books', desc: 'Textbooks, notebooks & lab manuals' },
  { name: 'Identity cards', desc: 'Student IDs, library cards & badges' },
  { name: 'Clothing', desc: 'Hoodies, jackets & lab coats' },
  { name: 'Accessories', desc: 'Glasses, watches & lanyards' },
  { name: 'Keys', desc: 'Hostel keys, bike keys & fobs' },
  { name: 'Water bottles', desc: 'Insulated flasks & sports bottles' },
  { name: 'Stationery', desc: 'Calculators, pens & drawing kits' },
  { name: 'Other', desc: 'Miscellaneous campus belongings' },
];

export const DEFAULT_LOCATIONS = [
  'Library',
  'Cafeteria',
  'Classroom',
  'Laboratory',
  'Auditorium',
  'Parking area',
  'Sports ground',
  'Hostel',
  'Administrative building',
  'Other',
];

export const ITEM_STATUSES = ['Open', 'Claim Pending', 'Claimed', 'Returned', 'Closed'];

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) return trimmed;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:' ? trimmed : '';
  } catch {
    return '';
  }
}

export function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function statusClass(status) {
  switch (status) {
    case 'Open':
      return 'status-open';
    case 'Claim Pending':
      return 'status-pending';
    case 'Claimed':
      return 'status-claimed';
    case 'Returned':
      return 'status-returned';
    default:
      return 'status-closed';
  }
}

export function renderItemCard(item, currentUser = null) {
  const imgSrc = safeImageUrl(item.imageUrl);
  const typeLabel = item.listingType === 'lost' ? 'Lost' : 'Found';
  const typeClass = item.listingType === 'lost' ? 'meta-type-lost' : 'meta-type-found';
  const isOwner = currentUser && String(currentUser.id) === String(item.reporterId);
  const canClaim = !isOwner && !['Claimed', 'Returned', 'Closed'].includes(item.status);

  const mediaHtml = imgSrc
    ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.itemName)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.innerHTML='<div class=\\'item-card-fallback\\'><span>${escapeHtml(item.category)}</span></div>'">`
    : `<div class="item-card-fallback"><span>${escapeHtml(item.category)}</span></div>`;

  return `
    <article class="item-card">
      <div class="item-card-media">${mediaHtml}</div>
      <div class="item-card-body">
        <div class="item-card-meta">
          <span class="${typeClass}">${typeLabel}</span>
          <span aria-hidden="true">·</span>
          <span>${escapeHtml(item.category)}</span>
          <span aria-hidden="true">·</span>
          <span>${escapeHtml(item.campusLocation)}</span>
        </div>
        <h3 class="item-card-title">${escapeHtml(item.itemName)}</h3>
        <p class="item-card-desc">${escapeHtml(item.description)}</p>
        <div class="item-card-status-row">
          <span class="item-status-text ${statusClass(item.status)}">${escapeHtml(item.status)}</span>
          <span class="mono">${formatDate(item.dateLostOrFound)}</span>
        </div>
        <div class="item-card-footer">
          <a href="/item-details.html?id=${encodeURIComponent(item.id)}" class="btn btn-secondary btn-sm">View Details</a>
          ${
            canClaim
              ? `<a href="/item-details.html?id=${encodeURIComponent(item.id)}&claim=1" class="btn btn-primary btn-sm">Claim Item</a>`
              : ''
          }
        </div>
      </div>
    </article>
  `;
}
