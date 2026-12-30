const loginForm = document.querySelector('#login-form');
const formErrorEl = document.querySelector('#form-error');
const authNoticeEl = document.querySelector('#auth-notice');

// Jika sudah login, langsung arahkan ke Vibe Grid
if (isLoggedIn()) {
  window.location.replace('vibe-grid.html');
}

function showNotice() {
  const storedNotice = sessionStorage.getItem('auth_notice');
  const reason = new URLSearchParams(window.location.search).get('reason');

  let message = storedNotice;
  let isSuccess = reason === 'registered' || reason === 'logout';

  if (!message && reason === 'expired') {
    message = 'Sesi kamu telah berakhir, silakan login kembali.';
  } else if (!message && reason === 'unauthorized') {
    message = 'Silakan login sebagai creator untuk mengakses Creator Studio.';
  }

  if (storedNotice) {
    sessionStorage.removeItem('auth_notice');
  }

  if (message) {
    authNoticeEl.textContent = message;
    authNoticeEl.className = isSuccess
      ? 'mb-5 rounded-2xl px-4 py-3 text-sm border bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
      : 'mb-5 rounded-2xl px-4 py-3 text-sm border bg-amber-500/20 border-amber-400/50 text-amber-200';
  }
}

async function handleLogin(event) {
  event.preventDefault();

  const submitBtn = loginForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Memproses...';

  clearFieldErrors(loginForm);
  formErrorEl.classList.add('hidden');
  formErrorEl.textContent = '';

  const payload = {
    email: loginForm.email.value.trim(),
    password: loginForm.password.value,
  };

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({}));

    if (response.status === 422 && result.errors) {
      showFieldErrors(loginForm, result.errors);
      return;
    }

    if (!response.ok) {
      throw new Error(result.message || 'Login gagal. Periksa email dan password.');
    }

    const token = result.data?.access_token;
    const user = result.data?.user;

    if (!token || !user) {
      throw new Error('Format respons login dari server tidak sesuai.');
    }

    saveAuthSession(token, user);
    window.location.href = 'vibe-grid.html';
  } catch (error) {
    formErrorEl.textContent = error.message || 'Gagal menghubungi server.';
    formErrorEl.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Masuk';
  }
}

showNotice();
loginForm.addEventListener('submit', handleLogin);
