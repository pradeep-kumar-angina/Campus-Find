import { apiRequest } from './api.js';
import { initHeaderAndSidebar } from './auth.js';
import { CATEGORIES, escapeHtml, renderItemCard } from './config.js';
import { initHeroThreeScene } from './three-scene.js';

export { renderItemCard };

function animateNumberCounter(el, targetVal) {
  if (!el) return;
  const target = Math.max(0, Number(targetVal) || 0);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || target === 0) {
    el.textContent = String(target);
    return;
  }

  const start = performance.now();
  const duration = 680;
  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = String(Math.round(target * eased));
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = String(target);
    }
  }
  requestAnimationFrame(step);
}

export async function initHomePage() {
  const user = await initHeaderAndSidebar('home');
  initHeroThreeScene('hero-three-container', 'hero-scene-caption');

  const searchForm = document.getElementById('hero-search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('hero-search-input').value.trim();
      const target = q ? `/browse-items.html?search=${encodeURIComponent(q)}` : '/browse-items.html';
      window.location.href = target;
    });
  }

  const catGrid = document.getElementById('home-categories-grid');
  if (catGrid) {
    catGrid.innerHTML = CATEGORIES.map(
      (cat) => `
      <a href="/browse-items.html?category=${encodeURIComponent(cat.name)}" class="category-tile">
        <div class="category-tile-name">${escapeHtml(cat.name)}</div>
        <div class="category-tile-desc">${escapeHtml(cat.desc)}</div>
      </a>`
    ).join('');
  }

  // Live Stats from Backend with smooth IntersectionObserver counters
  try {
    const { stats } = await apiRequest('/items/stats');
    const statTargets = [
      ['section-stat-total', stats.totalItems],
      ['section-stat-lost', stats.lostItems],
      ['section-stat-found', stats.foundItems],
      ['section-stat-returned', stats.returnedItems],
    ];
    const statsContainer = document.getElementById('statistics');
    let animated = false;
    const runCounters = () => {
      if (animated) return;
      animated = true;
      statTargets.forEach(([id, val]) => animateNumberCounter(document.getElementById(id), val));
    };
    if (statsContainer && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            runCounters();
            io.disconnect();
          }
        },
        { threshold: 0.2 }
      );
      io.observe(statsContainer);
    } else {
      runCounters();
    }
  } catch {
    // Keep initial placeholder if offline
  }

  // Recent Lost Items
  const lostGrid = document.getElementById('recent-lost-grid');
  if (lostGrid) {
    try {
      const res = await apiRequest('/items?type=lost&limit=3&sort=newest');
      lostGrid.innerHTML = res.items.length
        ? res.items.map((item) => renderItemCard(item, user)).join('')
        : '<div class="empty-state"><h3>No lost items reported yet</h3><p>Check back soon or report a lost item.</p></div>';
    } catch (err) {
      lostGrid.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  }

  // Recent Found Items
  const foundGrid = document.getElementById('recent-found-grid');
  if (foundGrid) {
    try {
      const res = await apiRequest('/items?type=found&limit=3&sort=newest');
      foundGrid.innerHTML = res.items.length
        ? res.items.map((item) => renderItemCard(item, user)).join('')
        : '<div class="empty-state"><h3>No found items listed yet</h3><p>Found something on campus? Report it to help a fellow student.</p></div>';
    } catch (err) {
      foundGrid.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  }
}
