import { apiRequest } from './api.js';
import { escapeHtml } from './config.js';
import {
  evaluatePasswordStrength,
  isValidEmailInput,
  isValidPhoneInput,
  isValidStudentIdInput,
  setFieldError,
} from './validation.js';

let cachedUser = undefined;

export function showToast(message, type = 'info') {
  let region = document.getElementById('toast-region');
  if (!region) {
    region = document.createElement('div');
    region.id = 'toast-region';
    region.className = 'toast-region';
    region.setAttribute('aria-live', 'polite');
    document.body.appendChild(region);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
  toast.textContent = message;
  region.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4200);
}

export async function getCurrentUser(forceRefresh = false) {
  if (!forceRefresh && cachedUser !== undefined) return cachedUser;
  try {
    const res = await apiRequest('/auth/me');
    cachedUser = res.user || null;
  } catch {
    cachedUser = null;
  }
  return cachedUser;
}

export async function logoutUser() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch {
    // Ignore network error during logout cleanup
  }
  cachedUser = null;
  window.location.href = '/login.html';
}

export async function requireAuth() {
  const user = await getCurrentUser(true);
  if (!user) {
    const nextUrl = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/login.html?next=${nextUrl}`;
    return null;
  }
  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser(true);
  if (!user) {
    window.location.href = `/login.html?mode=admin&next=${encodeURIComponent('/admin.html')}`;
    return null;
  }
  if (user.role !== 'admin') {
    showToast('Administrator access required.', 'error');
    window.location.href = '/dashboard.html';
    return null;
  }
  return user;
}

function initDesktopCursorGlow() {
  if (window.__saiCursorGlowInitialized) return;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finePointer || reducedMotion) return;
  window.__saiCursorGlowInitialized = true;

  const glow = document.createElement('div');
  glow.className = 'cursor-ambient-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let gx = mx;
  let gy = my;
  let visible = false;

  document.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!visible) {
      visible = true;
      glow.style.opacity = '1';
    }
    const hoverTarget = e.target?.closest?.('a, button, input, select, textarea, .item-card, .category-tile');
    glow.classList.toggle('active', Boolean(hoverTarget));
  });

  document.addEventListener('mouseleave', () => {
    visible = false;
    glow.style.opacity = '0';
  });

  function step() {
    gx += (mx - gx) * 0.16;
    gy += (my - gy) * 0.16;
    glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

export function initScrollReveals() {
  const els = document.querySelectorAll('.reveal-on-scroll');
  if (!els.length) return;
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach((el) => el.classList.add('revealed'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => io.observe(el));
}

export async function initHeaderAndSidebar(activePage = '') {
  initDesktopCursorGlow();
  initScrollReveals();

  const header = document.querySelector('.site-header');
  if (header) {
    const syncScroll = () => header.classList.toggle('scrolled', window.scrollY > 20);
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
  }

  const navBar = document.getElementById('main-nav-bar');
  const mobileBtn = document.getElementById('mobile-menu-btn');
  if (mobileBtn && navBar) {
    mobileBtn.addEventListener('click', () => {
      const open = navBar.classList.toggle('nav-open');
      mobileBtn.setAttribute('aria-expanded', String(open));
    });
  }

  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.getAttribute('data-nav') === activePage) {
      link.classList.add('active');
    }
  });

  const user = await getCurrentUser();
  let unreadCount = 0;
  if (user) {
    try {
      const nRes = await apiRequest('/notifications');
      unreadCount = (nRes.notifications || []).filter((n) => !n.isRead).length;
    } catch {
      unreadCount = 0;
    }
  }

  const navActions = document.getElementById('nav-actions');
  if (navActions) {
    const searchIcon = `
      <button type="button" class="icon-btn" id="header-search-toggle" aria-label="Search campus items" title="Search items">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      </button>`;
    const bellIcon = `
      <a href="${user ? '/notifications.html' : '/login.html?next=%2Fnotifications.html'}" class="icon-btn" aria-label="Notifications" title="Notifications">
        <svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        ${unreadCount > 0 ? `<span class="unread-count-badge">${unreadCount > 9 ? '9+' : unreadCount}</span>` : ''}
      </a>`;
    const profileHref = user ? '/profile.html' : '/login.html';
    const profileIcon = `
      <a href="${profileHref}" class="icon-btn" aria-label="${user ? 'User profile' : 'Account login'}" title="${user ? escapeHtml(user.name) : 'Account'}">
        <svg viewBox="0 0 24 24"><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/></svg>
      </a>`;

    if (user) {
      const targetDash = user.role === 'admin' ? '/admin.html' : '/dashboard.html';
      navActions.innerHTML = `
        ${searchIcon}
        ${bellIcon}
        ${profileIcon}
        <a href="${targetDash}" class="btn btn-primary btn-sm">${user.role === 'admin' ? 'Admin' : escapeHtml(user.name.split(' ')[0])}</a>
      `;
    } else {
      navActions.innerHTML = `
        ${searchIcon}
        ${bellIcon}
        ${profileIcon}
        <a href="/login.html" class="btn btn-secondary btn-sm">Login</a>
        <a href="/register.html" class="btn btn-primary btn-sm">Register</a>
      `;
    }
  }

  // Inject quick header search drawer toggled by search icon
  if (header && !document.getElementById('header-search-drawer')) {
    const drawer = document.createElement('div');
    drawer.id = 'header-search-drawer';
    drawer.className = 'header-search-drawer hidden';
    drawer.innerHTML = `
      <div class="container">
        <form id="header-search-form" class="header-search-drawer-form" role="search">
          <label for="header-search-input" class="sr-only">Quick search campus items</label>
          <input type="search" id="header-search-input" class="form-input" placeholder="Search lost or found items by name, category, or location..." />
          <button type="submit" class="btn btn-primary btn-sm">Search</button>
          <button type="button" id="header-search-close" class="btn btn-secondary btn-sm">Close</button>
        </form>
      </div>`;
    header.appendChild(drawer);

    document.getElementById('header-search-toggle')?.addEventListener('click', () => {
      const hidden = drawer.classList.toggle('hidden');
      if (!hidden) document.getElementById('header-search-input')?.focus();
    });
    document.getElementById('header-search-close')?.addEventListener('click', () => {
      drawer.classList.add('hidden');
    });
    document.getElementById('header-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('header-search-input')?.value.trim() || '';
      window.location.href = q ? `/browse-items.html?search=${encodeURIComponent(q)}` : '/browse-items.html';
    });
  }

  // Populate dashboard sidebar if present & wire collapse toggle
  const sideName = document.getElementById('sidebar-user-name');
  const sideMeta = document.getElementById('sidebar-user-meta');
  if (sideName && user) {
    sideName.textContent = user.name;
  }
  if (sideMeta && user) {
    sideMeta.textContent = `${user.studentId} · ${user.role === 'admin' ? 'Administrator' : 'Student'}`;
  }

  const adminSideLink = document.getElementById('sidebar-admin-link');
  if (adminSideLink && user && user.role === 'admin') {
    adminSideLink.classList.remove('hidden');
  }

  const appShell = document.querySelector('.app-shell');
  const collapseBtn = document.getElementById('sidebar-collapse-btn');
  if (appShell && collapseBtn) {
    if (localStorage.getItem('sai_sidebar_collapsed') === '1') {
      appShell.classList.add('sidebar-collapsed');
    }
    collapseBtn.addEventListener('click', () => {
      const collapsed = appShell.classList.toggle('sidebar-collapsed');
      localStorage.setItem('sai_sidebar_collapsed', collapsed ? '1' : '0');
      collapseBtn.setAttribute('aria-expanded', String(!collapsed));
    });
  }

  document.querySelectorAll('[data-logout-btn]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      logoutUser();
    });
  });

  return user;
}

// ==========================================
// LOGIN & REGISTER PAGE CONTROLLERS
// ==========================================
function wirePasswordToggles() {
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });
}

export async function initLoginPage() {
  await initHeaderAndSidebar('login');
  wirePasswordToggles();

  const existingUser = await getCurrentUser();
  if (existingUser) {
    window.location.href = existingUser.role === 'admin' ? '/admin.html' : '/dashboard.html';
    return;
  }

  const params = new URLSearchParams(window.location.search);
  let loginMode = params.get('mode') === 'admin' || params.get('next') === '/admin.html' ? 'admin' : 'user';
  let adminExists = true;

  const bootstrapCard = document.getElementById('admin-bootstrap-card');
  const loginFormWrapper = document.getElementById('login-form-wrapper');
  const cardTitle = document.getElementById('login-card-title');
  const cardSubtitle = document.getElementById('login-card-subtitle');
  const submitBtn = document.getElementById('login-submit-btn');
  const registerPrompt = document.getElementById('student-register-prompt');
  const loginAlert = document.getElementById('login-alert');
  const modeButtons = document.querySelectorAll('[data-login-mode]');

  function syncLoginModeUI() {
    modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-login-mode') === loginMode);
    });
    if (loginAlert) loginAlert.classList.add('hidden');

    if (loginMode === 'admin') {
      if (cardTitle) cardTitle.textContent = 'Administrator Login';
      if (cardSubtitle) {
        cardSubtitle.textContent = adminExists
          ? 'Sign in with your Sai University administrator credentials.'
          : 'Initial setup: create the portal administrator account.';
      }
      if (submitBtn) submitBtn.textContent = 'Sign In as Admin';
      if (registerPrompt) registerPrompt.classList.add('hidden');

      if (!adminExists) {
        loginFormWrapper?.classList.add('hidden');
        bootstrapCard?.classList.remove('hidden');
      } else {
        loginFormWrapper?.classList.remove('hidden');
        bootstrapCard?.classList.add('hidden');
      }
    } else {
      if (cardTitle) cardTitle.textContent = 'Student Login';
      if (cardSubtitle) cardSubtitle.textContent = 'Access your Sai University student account.';
      if (submitBtn) submitBtn.textContent = 'Sign In';
      if (registerPrompt) registerPrompt.classList.remove('hidden');
      loginFormWrapper?.classList.remove('hidden');
      bootstrapCard?.classList.add('hidden');
    }
  }

  try {
    const status = await apiRequest('/auth/bootstrap-status');
    adminExists = Boolean(status.adminExists);
    const codeField = document.getElementById('bootstrap-code-field');
    if (status.requiresSetupCode && codeField) {
      codeField.classList.remove('hidden');
    }
  } catch {
    adminExists = true;
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      loginMode = btn.getAttribute('data-login-mode') === 'admin' ? 'admin' : 'user';
      syncLoginModeUI();
    });
  });

  syncLoginModeUI();

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (loginAlert) loginAlert.classList.add('hidden');
      setFieldError('login-email-error', '');
      setFieldError('login-password-error', '');

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const rememberMe = Boolean(document.getElementById('remember-me')?.checked);

      if (!isValidEmailInput(email)) {
        setFieldError('login-email-error', 'Enter a valid university email address.');
        return;
      }
      if (!password) {
        setFieldError('login-password-error', 'Password is required.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';

      try {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: {
            email,
            password,
            rememberMe,
            expectedRole: loginMode === 'admin' ? 'admin' : undefined,
          },
        });
        cachedUser = res.user;
        const verified = await getCurrentUser(true);
        if (!verified) {
          throw new Error('Login succeeded, but your browser blocked the session cookie. Please allow cookies for this site or open the app in a new browser tab.');
        }
        const nextPath = params.get('next');
        if (nextPath && nextPath.startsWith('/')) {
          window.location.href = nextPath;
        } else {
          window.location.href = res.user.role === 'admin' ? '/admin.html' : '/dashboard.html';
        }
      } catch (err) {
        if (loginAlert) {
          loginAlert.textContent = err.message;
          loginAlert.classList.remove('hidden');
        }
        submitBtn.disabled = false;
        submitBtn.textContent = loginMode === 'admin' ? 'Sign In as Admin' : 'Sign In';
      }
    });
  }

  const forgotTrigger = document.getElementById('forgot-password-trigger');
  const forgotModal = document.getElementById('forgot-modal');
  const forgotClose = document.getElementById('forgot-modal-close');
  const forgotForm = document.getElementById('forgot-form');
  const forgotAlert = document.getElementById('forgot-alert');

  if (forgotTrigger && forgotModal) {
    forgotTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      forgotModal.classList.add('open');
    });
  }
  if (forgotClose && forgotModal) {
    forgotClose.addEventListener('click', () => forgotModal.classList.remove('open'));
  }
  if (forgotForm) {
    forgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('forgot-email').value.trim();
      try {
        const res = await apiRequest('/auth/forgot-password', {
          method: 'POST',
          body: { email },
        });
        forgotAlert.className = 'alert alert-success';
        forgotAlert.textContent = res.message;
        forgotAlert.classList.remove('hidden');
      } catch (err) {
        forgotAlert.className = 'alert alert-danger';
        forgotAlert.textContent = err.message;
        forgotAlert.classList.remove('hidden');
      }
    });
  }

  const bootstrapForm = document.getElementById('bootstrap-admin-form');
  if (bootstrapForm) {
    bootstrapForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('admin-setup-name').value.trim();
      const email = document.getElementById('admin-setup-email').value.trim();
      const password = document.getElementById('admin-setup-password').value;
      const setupCode = document.getElementById('admin-setup-code')?.value.trim() || '';
      const alertBox = document.getElementById('bootstrap-alert');
      const bsBtn = document.getElementById('bootstrap-submit-btn');

      alertBox.classList.add('hidden');
      bsBtn.disabled = true;
      bsBtn.textContent = 'Creating Admin Account...';

      try {
        const res = await apiRequest('/auth/bootstrap-admin', {
          method: 'POST',
          body: { name, email, password, setupCode },
        });
        cachedUser = res.user;
        const verified = await getCurrentUser(true);
        if (!verified) {
          throw new Error('Admin account created, but session cookie was blocked by the browser.');
        }
        showToast('Administrator account created!', 'success');
        window.location.href = '/admin.html';
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.remove('hidden');
        bsBtn.disabled = false;
        bsBtn.textContent = 'Create Admin Account & Sign In';
      }
    });
  }
}

export async function initRegisterPage() {
  await initHeaderAndSidebar('register');
  wirePasswordToggles();

  const existingUser = await getCurrentUser();
  if (existingUser) {
    window.location.href = '/dashboard.html';
    return;
  }

  const pwInput = document.getElementById('reg-password');
  const strengthBar = document.getElementById('password-strength-bar');
  const strengthText = document.getElementById('password-strength-text');

  if (pwInput && strengthBar && strengthText) {
    pwInput.addEventListener('input', () => {
      const info = evaluatePasswordStrength(pwInput.value);
      strengthBar.style.width = info.width;
      strengthBar.style.backgroundColor = info.color;
      strengthText.textContent = info.label;
    });
  }

  const form = document.getElementById('register-form');
  const alertBox = document.getElementById('register-alert');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('hidden');

    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const studentId = document.getElementById('reg-student-id').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;

    setFieldError('reg-name-error', '');
    setFieldError('reg-email-error', '');
    setFieldError('reg-student-error', '');
    setFieldError('reg-phone-error', '');
    setFieldError('reg-password-error', '');
    setFieldError('reg-confirm-error', '');

    let hasError = false;
    if (name.length < 2) {
      setFieldError('reg-name-error', 'Full name must be at least 2 characters.');
      hasError = true;
    }
    if (!isValidEmailInput(email)) {
      setFieldError('reg-email-error', 'Provide a valid university email address.');
      hasError = true;
    }
    if (!isValidStudentIdInput(studentId)) {
      setFieldError('reg-student-error', 'Student ID must be 3–30 letters or digits.');
      hasError = true;
    }
    if (!isValidPhoneInput(phone)) {
      setFieldError('reg-phone-error', 'Enter a valid contact phone number.');
      hasError = true;
    }
    if (password.length < 8) {
      setFieldError('reg-password-error', 'Password must be at least 8 characters.');
      hasError = true;
    }
    if (password !== confirmPassword) {
      setFieldError('reg-confirm-error', 'Passwords do not match.');
      hasError = true;
    }
    if (hasError) return;

    const btn = document.getElementById('register-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Creating account...';

    try {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name, email, studentId, phone, password },
      });
      cachedUser = res.user;
      alertBox.className = 'alert alert-success';
      alertBox.textContent = 'Account created successfully. Redirecting to your dashboard...';
      alertBox.classList.remove('hidden');
      setTimeout(() => {
        window.location.href = '/dashboard.html';
      }, 900);
    } catch (err) {
      alertBox.className = 'alert alert-danger';
      alertBox.textContent = err.message;
      alertBox.classList.remove('hidden');
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });
}
