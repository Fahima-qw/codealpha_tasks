/* ==========================================================================
   NEXORA Login Page Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.Auth.redirectIfAuthenticated();

  const form = document.getElementById('login-form');
  const identifierInput = document.getElementById('login-identifier');
  const passwordInput = document.getElementById('login-password');
  const togglePwdBtn = document.getElementById('toggle-password');
  const errorBox = document.getElementById('login-error');
  const submitBtn = document.getElementById('login-submit');

  if (togglePwdBtn) {
    togglePwdBtn.innerHTML = window.Icons.eye;
    togglePwdBtn.addEventListener('click', () => {
      const isHidden = passwordInput.type === 'password';
      passwordInput.type = isHidden ? 'text' : 'password';
      togglePwdBtn.innerHTML = isHidden ? window.Icons.eyeOff : window.Icons.eye;
      togglePwdBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    });
  }

  const showError = (msg) => {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');

    const identifier = identifierInput.value.trim();
    const password = passwordInput.value;

    if (!identifier || !password) {
      showError('Please enter both your email (or username) and password.');
      return;
    }

    window.UI.setButtonLoading(submitBtn, true, 'Signing in...');
    try {
      const data = await window.API.post(
        '/auth/login',
        { email: identifier, password },
        { skipAuthRedirect: true }
      );

      window.Auth.saveSession(data.token, data.user);
      const next = window.Utils.getQueryParam('next');
      const safeNext = next && !next.startsWith('http') && !next.startsWith('//') ? next : 'index.html';
      window.location.replace(safeNext);
    } catch (err) {
      showError(err.message || 'Invalid credentials. Please try again.');
      window.UI.setButtonLoading(submitBtn, false);
    }
  });
});
