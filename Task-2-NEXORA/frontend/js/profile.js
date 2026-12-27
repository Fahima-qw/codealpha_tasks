/* ==========================================================================
   NEXORA Profile Page Logic (Own Profile & Other Users)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const currentUser = await window.Auth.requireAuth();
  if (!currentUser) return;

  const { escapeHtml, safeUrl, renderAvatar, formatCount, formatMonthYear, getQueryParam } = window.Utils;

  const targetParam = getQueryParam('id') || getQueryParam('user') || currentUser._id;
  const isLikelySelf = targetParam === currentUser._id || targetParam.toLowerCase() === currentUser.username.toLowerCase();

  window.Layout.renderShell(isLikelySelf ? 'profile' : '', currentUser);
  window.Layout.loadRightSidebar();

  const profileHeaderEl = document.getElementById('profile-header');
  const postsEl = document.getElementById('profile-posts');
  const postsHeadingEl = document.getElementById('profile-posts-heading');

  let profileUser = null;

  const renderFollowListModal = async (type) => {
    if (!profileUser) return;
    const title = type === 'followers' ? 'Followers' : 'Following';
    const { overlay } = window.UI.openModal({
      title: `${title} · @${profileUser.username}`,
      bodyHtml: `<div id="follow-modal-list" class="suggested-list"><p class="text-sm text-muted">Loading...</p></div>`,
    });

    try {
      const data = await window.API.get(`/users/${profileUser._id}/${type}`);
      const users = data.users || [];
      const listEl = overlay.querySelector('#follow-modal-list');

      if (!users.length) {
        listEl.innerHTML = `<p class="text-sm text-muted" style="padding:12px 0;">${type === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}</p>`;
        return;
      }

      listEl.innerHTML = users
        .map(
          (u) => `
          <div class="suggested-item">
            <a href="profile.html?id=${encodeURIComponent(u._id)}" class="suggested-user">
              ${renderAvatar(u, 'avatar-sm')}
              <div class="suggested-user-info">
                <span class="suggested-user-name truncate">${escapeHtml(u.name)}</span>
                <span class="suggested-user-handle truncate">@${escapeHtml(u.username)}</span>
              </div>
            </a>
            ${!u.isOwnProfile ? `
              <button type="button" class="btn ${u.isFollowing ? 'btn-secondary' : 'btn-primary'} btn-sm" data-follow-user="${escapeHtml(u._id)}" data-following="${u.isFollowing ? 'true' : 'false'}">
                ${u.isFollowing ? 'Following' : 'Follow'}
              </button>
            ` : ''}
          </div>`
        )
        .join('');

      listEl.querySelectorAll('[data-follow-user]').forEach((btn) => {
        btn.addEventListener('click', () => window.Layout.handleFollowToggle(btn));
      });
    } catch (err) {
      overlay.querySelector('#follow-modal-list').innerHTML = `<p class="text-sm text-danger">${escapeHtml(err.message)}</p>`;
    }
  };

  const openEditProfileModal = () => {
    const { overlay, close } = window.UI.openModal({
      title: 'Edit Profile',
      bodyHtml: `
        <form id="edit-profile-form">
          <div class="form-group">
            <label class="form-label" for="ep-name">Full name</label>
            <input type="text" id="ep-name" class="form-input" maxlength="60" value="${escapeHtml(profileUser.name)}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ep-username">Username</label>
            <input type="text" id="ep-username" class="form-input" maxlength="24" value="${escapeHtml(profileUser.username)}" required>
            <span class="form-hint">3–24 characters: letters, numbers, underscores.</span>
          </div>
          <div class="form-group">
            <label class="form-label" for="ep-bio">Bio</label>
            <textarea id="ep-bio" class="form-textarea" maxlength="240" rows="3" placeholder="Tell the community about yourself...">${escapeHtml(profileUser.bio || '')}</textarea>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="ep-pic">Profile picture URL <span class="form-label-optional">(optional)</span></label>
            <input type="url" id="ep-pic" class="form-input" placeholder="https://example.com/avatar.jpg" value="${escapeHtml(profileUser.profilePicture || '')}">
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary btn-sm" data-modal-close>Cancel</button>
        <button type="submit" form="edit-profile-form" class="btn btn-primary btn-sm" id="ep-submit">Save Profile</button>
      `,
    });

    const form = overlay.querySelector('#edit-profile-form');
    const submitBtn = overlay.querySelector('#ep-submit');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = overlay.querySelector('#ep-name').value.trim();
      const username = overlay.querySelector('#ep-username').value.trim().toLowerCase();
      const bio = overlay.querySelector('#ep-bio').value.trim();
      const profilePicture = overlay.querySelector('#ep-pic').value.trim();

      if (profilePicture && !safeUrl(profilePicture)) {
        window.UI.toast('Profile picture must be a valid http:// or https:// URL.', 'error');
        return;
      }

      window.UI.setButtonLoading(submitBtn, true, 'Saving...');
      try {
        const data = await window.API.put('/users/profile', { name, username, bio, profilePicture });
        profileUser = { ...profileUser, ...data.user, isOwnProfile: true };
        window.Auth.updateUser({ ...currentUser, ...data.user });
        renderProfileHeader();
        window.Layout.renderShell('profile', { ...currentUser, ...data.user });
        loadProfilePosts();
        close();
        window.UI.toast('Profile updated successfully.', 'success');
      } catch (err) {
        window.UI.toast(err.message || 'Could not update profile.', 'error');
        window.UI.setButtonLoading(submitBtn, false);
      }
    });
  };

  const renderProfileHeader = () => {
    document.title = `${profileUser.name} (@${profileUser.username}) — NEXORA`;
    profileHeaderEl.innerHTML = `
      <div class="profile-card">
        <div class="profile-banner"></div>
        <div class="profile-body">
          <div class="profile-top-row">
            ${renderAvatar(profileUser, 'avatar-xl')}
            <div>
              ${profileUser.isOwnProfile ? `
                <button type="button" class="btn btn-secondary btn-sm" id="edit-profile-btn">${window.Icons.edit}<span>Edit Profile</span></button>
              ` : `
                <button type="button" class="btn ${profileUser.isFollowing ? 'btn-secondary' : 'btn-primary'} btn-sm" id="profile-follow-btn" data-follow-user="${escapeHtml(profileUser._id)}" data-following="${profileUser.isFollowing ? 'true' : 'false'}">
                  ${profileUser.isFollowing ? 'Following' : 'Follow'}
                </button>
              `}
            </div>
          </div>

          <h1 class="profile-name">${escapeHtml(profileUser.name)}</h1>
          <div class="profile-handle">@${escapeHtml(profileUser.username)}</div>

          ${profileUser.bio ? `<p class="profile-bio">${escapeHtml(profileUser.bio)}</p>` : profileUser.isOwnProfile ? `<p class="profile-bio text-muted">Add a short bio so others know what you're working on.</p>` : ''}

          <div class="profile-joined">
            ${window.Icons.calendar}
            <span>Joined ${formatMonthYear(profileUser.createdAt)}</span>
          </div>

          <div class="profile-stats">
            <div class="profile-stat">
              <strong id="stat-posts">${formatCount(profileUser.postsCount || 0)}</strong>
              <span>Posts</span>
            </div>
            <button type="button" class="profile-stat" id="btn-show-followers">
              <strong id="stat-followers">${formatCount(profileUser.followersCount || 0)}</strong>
              <span>Followers</span>
            </button>
            <button type="button" class="profile-stat" id="btn-show-following">
              <strong id="stat-following">${formatCount(profileUser.followingCount || 0)}</strong>
              <span>Following</span>
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('edit-profile-btn')?.addEventListener('click', openEditProfileModal);
    document.getElementById('btn-show-followers')?.addEventListener('click', () => renderFollowListModal('followers'));
    document.getElementById('btn-show-following')?.addEventListener('click', () => renderFollowListModal('following'));

    const followBtn = document.getElementById('profile-follow-btn');
    followBtn?.addEventListener('click', () => {
      window.Layout.handleFollowToggle(followBtn, (data) => {
        profileUser.isFollowing = data.isFollowing;
        profileUser.followersCount = data.followersCount;
        const fEl = document.getElementById('stat-followers');
        if (fEl) fEl.textContent = formatCount(data.followersCount);
      });
    });
  };

  const loadProfilePosts = async () => {
    postsEl.innerHTML = window.UI.renderPostSkeletons(2);
    try {
      const data = await window.API.get(`/posts?author=${encodeURIComponent(profileUser._id)}&limit=30`);
      const posts = data.posts || [];
      if (postsHeadingEl) {
        postsHeadingEl.textContent = `Posts (${posts.length})`;
      }
      if (!posts.length) {
        postsEl.innerHTML = window.UI.renderEmptyState({
          icon: 'edit',
          title: profileUser.isOwnProfile ? "You haven't posted yet" : 'No posts yet',
          description: profileUser.isOwnProfile
            ? 'Share your first post from the Home feed.'
            : `@${profileUser.username} hasn't shared any posts yet.`,
          actionHtml: profileUser.isOwnProfile ? `<a href="index.html" class="btn btn-primary btn-sm">Create Post</a>` : '',
        });
        return;
      }

      window.Posts.renderList(postsEl, posts, {
        onDeleted: () => {
          profileUser.postsCount = Math.max(0, (profileUser.postsCount || 1) - 1);
          const pStat = document.getElementById('stat-posts');
          if (pStat) pStat.textContent = formatCount(profileUser.postsCount);
          if (postsHeadingEl) postsHeadingEl.textContent = `Posts (${profileUser.postsCount})`;
          if (!postsEl.querySelector('.post-card')) loadProfilePosts();
        },
      });
    } catch (err) {
      postsEl.innerHTML = window.UI.renderEmptyState({
        icon: 'globe',
        title: 'Could not load posts',
        description: err.message,
      });
    }
  };

  // Load target profile
  profileHeaderEl.innerHTML = `<div class="card"><div class="skeleton skeleton-line" style="height:140px;margin-bottom:0;"></div></div>`;
  try {
    const data = await window.API.get(`/users/${encodeURIComponent(targetParam)}`);
    profileUser = data.user;
    renderProfileHeader();
    loadProfilePosts();
  } catch (err) {
    profileHeaderEl.innerHTML = window.UI.renderEmptyState({
      icon: 'user',
      title: 'Profile not found',
      description: err.message || 'This account could not be found.',
      actionHtml: `<a href="explore.html" class="btn btn-primary btn-sm">Browse Explore</a>`,
    });
    postsEl.innerHTML = '';
  }
});
