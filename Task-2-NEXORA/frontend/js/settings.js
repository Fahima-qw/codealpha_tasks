/* ==========================================================================
   NEXORA Settings Page Logic (Profile Edit + Password Change)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.Auth.requireAuth();
  if (!user) return;

  window.Layout.renderShell('settings', user);

  const { safeUrl, renderAvatar } = window.Utils;

  // Populate profile form
  const previewAvatar = document.getElementById('settings-avatar-preview');
  const nameInput = document.getElementById('settings-name');
  const usernameInput = document.getElementById('settings-username');
  const emailDisplay = document.getElementById('settings-email');
  const bioInput = document.getElementById('settings-bio');
  const pictureInput = document.getElementById('settings-picture');
  const profileForm = document.getElementById('settings-profile-form');
  const profileBtn = document.getElementById('settings-profile-submit');
  const profileAlert = document.getElementById('settings-profile-alert');

  const fillProfileFields = (u) => {
    if (previewAvatar) previewAvatar.innerHTML = renderAvatar(u, 'avatar-lg');
    nameInput.value = u.name || '';
    usernameInput.value = u.username || '';
    emailDisplay.value = u.email || '';
    bioInput.value = u.bio || '';
    pictureInput.value = u.profilePicture || '';
  };

  fillProfileFields(user);

  pictureInput.addEventListener(
    'input',
    window.Utils.debounce(() => {
      previewAvatar.innerHTML = renderAvatar({ name: nameInput.value || user.name, profilePicture: pictureInput.value.trim() }, 'avatar-lg');
    }, 300)
  );

  const showAlert = (el, msg, type = 'error') => {
    el.textContent = msg;
    el.className = `alert alert-${type}`;
    el.classList.remove('hidden');
  };

  profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    profileAlert.classList.add('hidden');

    const name = nameInput.value.trim();
    const username = usernameInput.value.trim().toLowerCase();
    const bio = bioInput.value.trim();
    const profilePicture = pictureInput.value.trim();

    if (profilePicture && !safeUrl(profilePicture)) {
      showAlert(profileAlert, 'Profile picture must be a valid http:// or https:// URL.', 'error');
      return;
    }

    window.UI.setButtonLoading(profileBtn, true, 'Saving...');
    try {
      const data = await window.API.put('/users/profile', { name, username, bio, profilePicture });
      const updated = { ...user, ...data.user };
      window.Auth.updateUser(updated);
      fillProfileFields(updated);
      window.Layout.renderShell('settings', updated);
      showAlert(profileAlert, 'Profile details saved successfully.', 'success');
      window.UI.toast('Profile updated.', 'success');
    } catch (err) {
      showAlert(profileAlert, err.message || 'Could not update profile.', 'error');
    } finally {
      window.UI.setButtonLoading(profileBtn, false);
    }
  });

  // Password form
  const pwdForm = document.getElementById('settings-password-form');
  const pwdBtn = document.getElementById('settings-password-submit');
  const pwdAlert = document.getElementById('settings-password-alert');

  pwdForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    pwdAlert.classList.add('hidden');

    const currentPassword = document.getElementById('pwd-current').value;
    const newPassword = document.getElementById('pwd-new').value;
    const confirmPassword = document.getElementById('pwd-confirm').value;

    if (newPassword.length < 6) {
      showAlert(pwdAlert, 'New password must be at least 6 characters.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showAlert(pwdAlert, 'New password and confirmation do not match.', 'error');
      return;
    }

    window.UI.setButtonLoading(pwdBtn, true, 'Updating...');
    try {
      await window.API.put('/auth/password', { currentPassword, newPassword });
      pwdForm.reset();
      showAlert(pwdAlert, 'Your password has been updated.', 'success');
      window.UI.toast('Password changed.', 'success');
    } catch (err) {
      showAlert(pwdAlert, err.message || 'Could not update password.', 'error');
    } finally {
      window.UI.setButtonLoading(pwdBtn, false);
    }
  });

  // Sign out button
  document.getElementById('settings-logout-btn')?.addEventListener('click', async () => {
    const ok = await window.UI.confirm({
      title: 'Log out of NEXORA',
      message: 'Are you sure you want to log out of your account?',
      confirmText: 'Logout',
      danger: true,
    });
    if (ok) window.Auth.logout();
  });
});
