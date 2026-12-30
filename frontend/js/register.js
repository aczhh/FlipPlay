const registerForm = document.querySelector('#register-form');
const formErrorEl = document.querySelector('#form-error');

if (isLoggedIn()) {
  window.location.replace('vibe-grid.html');
}

async function handleRegister(event) {
  event.preventDefault();

  const submitBtn = registerForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Mendaftar...';

  clearFieldErrors(registerForm);
  formErrorEl.classList.add('hidden');
  formErrorEl.textContent = '';

  const payload = {
    name: registerForm.name.value.trim(),
    email: registerForm.email.value.trim(),
    password: registerForm.password.value,
    password_confirmation: registerForm.password_confirmation.value,
  };

  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({}));

    if (response.status === 422 && result.errors) {
      showFieldErrors(registerForm, result.errors);
      return;
    }

    if (!response.ok) {
      throw new Error(result.message || 'Registrasi gagal.');
    }

    sessionStorage.setItem('auth_notice', 'Registrasi berhasil! Silakan login dengan akun barumu.');
    window.location.href = 'login.html?reason=registered';
  } catch (error) {
    formErrorEl.textContent = error.message || 'Gagal menghubungi server.';
    formErrorEl.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Daftar Sekarang';
  }
}

registerForm.addEventListener('submit', handleRegister);
