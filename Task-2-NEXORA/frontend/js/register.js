/* ==========================================================================
   NEXORA Registration Page Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.Auth.redirectIfAuthenticated();

  const form = document.getElementById('register-form');
  const nameInput = document.getElementById('reg-name');
  const usernameInput = document.getElementById('reg-username');
  const emailInput = document.getElementById('reg-email');
  const passwordInput = document.getElementById('reg-password');
  const pictureInput = document.getElementById('reg-picture');
  const togglePwdBtn = document.getElementById('toggle-password');
  const errorBox = document.getElementById('register-error');
  const submitBtn = document.getElementById('register-submit');

  if (togglePwdBtn) {
    togglePwdBtn.innerHTML = window.Icons.eye;
    togglePwdBtn.addEventListener('click', () => {
      const isHidden = passwordInput.type === 'password';
      passwordInput.type = isHidden ? 'text' : 'password';
      togglePwdBtn.innerHTML = isHidden ? window.Icons.eyeOff : window.Icons.eye;
    });
  }

  const showError = (msg) => {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');

    const name = nameInput.value.trim();
    const username = usernameInput.value.trim().toLowerCase();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const profilePicture = pictureInput.value.trim();

    if (name.length < 2) {
      showError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
      showError('Username must be 3–24 characters using only letters, numbers, and underscores.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      showError('Password must be at least 6 characters long.');
      return;
    }

    if (profilePicture && !window.Utils.safeUrl(profilePicture)) {
      showError('Profile picture must be a valid http:// or https:// URL.');
      return;
    }

    window.UI.setButtonLoading(submitBtn, true, 'Creating account...');
    try {
      const data = await window.API.post(
        '/auth/register',
        { name, username, email, password, profilePicture },
        { skipAuthRedirect: true }
      );

      window.Auth.saveSession(data.token, data.user);
      window.location.replace('index.html');
    } catch (err) {
      showError(err.message || 'Could not create account. Please try again.');
      window.UI.setButtonLoading(submitBtn, false);
    }
  });
});
