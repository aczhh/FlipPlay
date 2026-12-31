/**
 * Centralized API & Auth utilities for FlipPlay Frontend.
 * Requires config.js (API_BASE_URL) to be loaded first.
 */

const AUTH_KEYS = {
  token: 'token',
  role: 'userRole',
  name: 'userName',
};

function getToken() {
  return localStorage.getItem(AUTH_KEYS.token);
}

function getUserRole() {
  return localStorage.getItem(AUTH_KEYS.role);
}

function getUserName() {
  return localStorage.getItem(AUTH_KEYS.name);
}

function isLoggedIn() {
  return Boolean(getToken());
}

function saveAuthSession(token, user) {
  localStorage.setItem(AUTH_KEYS.token, token);
  localStorage.setItem(AUTH_KEYS.role, user?.role || 'user');
  localStorage.setItem(AUTH_KEYS.name, user?.name || 'Pengguna');
}

function clearAuthSession() {
  localStorage.removeItem(AUTH_KEYS.token);
  localStorage.removeItem(AUTH_KEYS.role);
  localStorage.removeItem(AUTH_KEYS.name);
}

function handleExpiredSession() {
  clearAuthSession();
  sessionStorage.setItem(
    'auth_notice',
    'Sesi kamu telah berakhir atau token tidak valid. Silakan login kembali.'
  );
  window.location.href = 'login.html?reason=expired';
}

/**
 * Centralized fetch wrapper.
 * Automatically attaches Bearer token, handles FormData, 401 expiry, and JSON errors.
 */
async function apiFetch(endpoint, options = {}) {
  const token = getToken();

  const headers = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    handleExpiredSession();
    throw new Error('Sesi berakhir, silakan login ulang.');
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const error = new Error(errorBody?.message || `Terjadi kesalahan pada server (status ${response.status})`);
    error.status = response.status;
    error.body = errorBody;
    throw error;
  }

  if (response.status === 204) return null;

  return response.json();
}

async function logout() {
  try {
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch (error) {
  } finally {
    clearAuthSession();
    sessionStorage.setItem('auth_notice', 'Kamu berhasil logout.');
    window.location.href = 'login.html?reason=logout';
  }
}

function escapeHTML(text) {
  if (text === null || text === undefined) return '';
  const replacements = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return String(text).replace(/[&<>"']/g, (char) => replacements[char]);
}

function clearFieldErrors(form) {
  if (!form) return;
  form.querySelectorAll('[id^="error-"]').forEach((el) => {
    el.textContent = '';
    el.classList.add('hidden');
  });
}

function showFieldErrors(form, errors) {
  if (!form || !errors) return;
  Object.entries(errors).forEach(([field, messages]) => {
    const errorEl = form.querySelector(`#error-${field}`);
    if (errorEl) {
      errorEl.textContent = Array.isArray(messages) ? messages[0] : messages;
      errorEl.classList.remove('hidden');
    }
  });
}


function renderNavigation() {
  const loggedIn = isLoggedIn();
  const role = getUserRole();
  const name = getUserName();

  const creatorMenuEl = document.querySelector('#creator-studio-menu');
  const collectionMenuEl = document.querySelector('#collection-menu');
  const historyMenuEl = document.querySelector('#history-menu');
  const guestActionsEl = document.querySelector('#auth-guest-actions');
  const userActionsEl = document.querySelector('#auth-user-actions');
  const userBadgeEl = document.querySelector('#user-badge');
  const logoutBtn = document.querySelector('#logout-button');

  if (creatorMenuEl) {
    if (loggedIn && role === 'creator') {
      creatorMenuEl.classList.remove('hidden');
    } else {
      creatorMenuEl.classList.add('hidden');
    }
  }

  if (collectionMenuEl) {
    if (loggedIn) {
      collectionMenuEl.classList.remove('hidden');
    } else {
      collectionMenuEl.classList.add('hidden');
    }
  }

  if (historyMenuEl) {
    if (loggedIn) {
      historyMenuEl.classList.remove('hidden');
    } else {
      historyMenuEl.classList.add('hidden');
    }
  }

  if (guestActionsEl && userActionsEl) {
    if (loggedIn) {
      guestActionsEl.classList.add('hidden');
      userActionsEl.classList.remove('hidden');
      if (userBadgeEl) {
        userBadgeEl.textContent = `${name || 'User'} (${role || 'user'})`;
      }
    } else {
      guestActionsEl.classList.remove('hidden');
      userActionsEl.classList.add('hidden');
    }
  }

  if (logoutBtn && !logoutBtn.dataset.bound) {
    logoutBtn.dataset.bound = 'true';
    logoutBtn.addEventListener('click', logout);
  }
}
