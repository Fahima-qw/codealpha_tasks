/* ==========================================================================
   NEXORA Layout Chrome: Left Sidebar, Mobile Drawer, Bottom Nav & Right Sidebar
   ========================================================================== */

window.Layout = (() => {
  const { escapeHtml, renderAvatar, formatCount, timeAgo } = window.Utils;

  const NAV_ITEMS = [
    { id: 'home', label: 'Home', href: 'index.html', icon: 'home' },
    { id: 'explore', label: 'Explore', href: 'explore.html', icon: 'explore' },
    { id: 'profile', label: 'My Profile', href: 'profile.html', icon: 'user' },
    { id: 'notifications', label: 'Notifications', href: 'notifications.html', icon: 'bell', badge: true },
    { id: 'saved', label: 'Saved Posts', href: 'saved.html', icon: 'bookmark' },
    { id: 'settings', label: 'Settings', href: 'settings.html', icon: 'settings' },
  ];

  const renderShell = (activePage, user) => {
    const unread = Number(user?.unreadNotifications) || 0;

    // Mobile topbar
    const topbarEl = document.getElementById('mobile-topbar');
    if (topbarEl) {
      topbarEl.innerHTML = `
        <button type="button" class="btn-icon" id="drawer-toggle-btn" aria-label="Open menu">
          ${window.Icons.menu}
        </button>
        <a href="index.html" class="auth-brand" style="gap:8px;">
          <span class="brand-mark" style="width:28px;height:28px;font-size:0.9rem;">N</span>
          <span class="brand-name" style="font-size:1rem;">NEXORA</span>
        </a>
        <div class="mobile-topbar-actions">
          <a href="notifications.html" class="btn-icon" aria-label="Notifications" style="position:relative;">
            ${window.Icons.bell}
            ${unread > 0 ? `<span style="position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:var(--accent);"></span>` : ''}
          </a>
        </div>
      `;
    }

    // Left sidebar
    const leftEl = document.getElementById('sidebar-left');
    if (leftEl) {
      leftEl.innerHTML = `
        <a href="index.html" class="brand-link">
          <span class="brand-mark">N</span>
          <span class="brand-name">NEXORA</span>
        </a>
        <nav class="sidebar-nav" aria-label="Main Navigation">
          ${NAV_ITEMS.map((item) => `
            <a href="${item.href}" class="nav-item ${activePage === item.id ? 'active' : ''}">
              ${window.Icons[item.icon]}
              <span>${item.label}</span>
              ${item.badge ? `<span class="nav-badge ${unread > 0 ? '' : 'hidden'}" id="nav-notif-badge">${unread > 99 ? '99+' : unread}</span>` : ''}
            </a>
          `).join('')}
          <button type="button" class="nav-item nav-logout" id="sidebar-logout-btn">
            ${window.Icons.logout}
            <span>Logout</span>
          </button>
        </nav>
        ${user ? `
          <div class="sidebar-footer">
            <a href="profile.html" class="sidebar-user-card">
              ${renderAvatar(user, 'avatar-sm')}
              <div class="sidebar-user-info">
                <div class="sidebar-user-name truncate">${escapeHtml(user.name)}</div>
                <div class="sidebar-user-handle truncate">@${escapeHtml(user.username)}</div>
              </div>
            </a>
          </div>
        ` : ''}
      `;
    }

    // Mobile bottom nav
    const bottomEl = document.getElementById('mobile-bottom-nav');
    if (bottomEl) {
      const mobileItems = [
        { id: 'home', label: 'Home', href: 'index.html', icon: 'home' },
        { id: 'explore', label: 'Explore', href: 'explore.html', icon: 'explore' },
        { id: 'notifications', label: 'Alerts', href: 'notifications.html', icon: 'bell', badge: true },
        { id: 'saved', label: 'Saved', href: 'saved.html', icon: 'bookmark' },
        { id: 'profile', label: 'Profile', href: 'profile.html', icon: 'user' },
      ];
      bottomEl.innerHTML = mobileItems
        .map(
          (item) => `
          <a href="${item.href}" class="mobile-bottom-link ${activePage === item.id ? 'active' : ''}">
            ${window.Icons[item.icon]}
            <span>${item.label}</span>
            ${item.badge && unread > 0 ? `<span class="dot-badge" id="mobile-notif-dot"></span>` : ''}
          </a>`
        )
        .join('');
    }

    // Bind drawer toggle
    const backdrop = document.getElementById('sidebar-backdrop');
    const toggleBtn = document.getElementById('drawer-toggle-btn');

    const closeDrawer = () => {
      leftEl?.classList.remove('open');
      backdrop?.classList.remove('open');
    };

    toggleBtn?.addEventListener('click', () => {
      leftEl?.classList.toggle('open');
      backdrop?.classList.toggle('open');
    });

    backdrop?.addEventListener('click', closeDrawer);

    // Bind logout
    document.getElementById('sidebar-logout-btn')?.addEventListener('click', async () => {
      const ok = await window.UI.confirm({
        title: 'Log out of NEXORA',
        message: 'Are you sure you want to end your current session?',
        confirmText: 'Logout',
        danger: true,
      });
      if (ok) window.Auth.logout();
    });
  };

  const updateNotificationBadge = (count) => {
    const num = Math.max(0, Number(count) || 0);
    const badge = document.getElementById('nav-notif-badge');
    if (badge) {
      badge.textContent = num > 99 ? '99+' : String(num);
      badge.classList.toggle('hidden', num === 0);
    }
    const dot = document.getElementById('mobile-notif-dot');
    if (dot) dot.classList.toggle('hidden', num === 0);
  };

  const loadRightSidebar = async () => {
    const rightEl = document.getElementById('sidebar-right');
    if (!rightEl) return;

    rightEl.innerHTML = `
      <div class="widget-card">
        <div class="widget-header">
          <h2 class="widget-title">${window.Icons.users}<span>Suggested Users</span></h2>
          <a href="explore.html" class="widget-link">See all</a>
        </div>
        <div id="widget-suggested" class="suggested-list">
          <div class="skeleton skeleton-line" style="height:38px;"></div>
          <div class="skeleton skeleton-line" style="height:38px;margin-bottom:0;"></div>
        </div>
      </div>

      <div class="widget-card">
        <div class="widget-header">
          <h2 class="widget-title">${window.Icons.trend}<span>Trending Topics</span></h2>
        </div>
        <div id="widget-trending" class="trending-list">
          <div class="skeleton skeleton-line" style="height:28px;"></div>
          <div class="skeleton skeleton-line" style="height:28px;margin-bottom:0;"></div>
        </div>
      </div>

      <div class="widget-card">
        <div class="widget-header">
          <h2 class="widget-title">${window.Icons.fire}<span>Popular Posts</span></h2>
          <a href="explore.html?tab=popular" class="widget-link">Explore</a>
        </div>
        <div id="widget-popular" class="popular-list">
          <div class="skeleton skeleton-line" style="height:56px;"></div>
          <div class="skeleton skeleton-line" style="height:56px;margin-bottom:0;"></div>
        </div>
      </div>
    `;

    // Fetch suggested users and trending data concurrently
    const [sugRes, trendRes] = await Promise.allSettled([
      window.API.get('/users/suggestions?limit=4'),
      window.API.get('/posts/trending'),
    ]);

    // Suggested users
    const sugContainer = document.getElementById('widget-suggested');
    if (sugContainer) {
      if (sugRes.status === 'fulfilled' && sugRes.value.users?.length) {
        sugContainer.innerHTML = sugRes.value.users
          .map(
            (u) => `
            <div class="suggested-item">
              <div class="suggested-user">
                <a href="profile.html?id=${encodeURIComponent(u._id)}">${renderAvatar(u, 'avatar-sm')}</a>
                <div class="suggested-user-info">
                  <a href="profile.html?id=${encodeURIComponent(u._id)}" class="suggested-user-name truncate">${escapeHtml(u.name)}</a>
                  <span class="suggested-user-handle truncate">@${escapeHtml(u.username)}</span>
                </div>
              </div>
              <button type="button" class="btn ${u.isFollowing ? 'btn-secondary' : 'btn-primary'} btn-sm" data-follow-user="${escapeHtml(u._id)}" data-following="${u.isFollowing ? 'true' : 'false'}">
                ${u.isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>`
          )
          .join('');

        sugContainer.querySelectorAll('[data-follow-user]').forEach((btn) => {
          btn.addEventListener('click', () => handleFollowToggle(btn));
        });
      } else {
        sugContainer.innerHTML = `<p class="text-xs text-muted">No new suggestions right now.</p>`;
      }
    }

    // Trending topics
    const trendContainer = document.getElementById('widget-trending');
    if (trendContainer) {
      if (trendRes.status === 'fulfilled' && trendRes.value.topics?.length) {
        trendContainer.innerHTML = trendRes.value.topics
          .map(
            (t) => `
            <a href="explore.html?tag=${encodeURIComponent(t.tag)}" class="trending-item">
              <span class="trending-tag">#${escapeHtml(t.tag)}</span>
              <span class="trending-count">${t.count} ${t.count === 1 ? 'post' : 'posts'}</span>
            </a>`
          )
          .join('');
      } else {
        trendContainer.innerHTML = `<p class="text-xs text-muted">Add #hashtags to your posts to spark trending topics.</p>`;
      }
    }

    // Popular posts
    const popContainer = document.getElementById('widget-popular');
    if (popContainer) {
      if (trendRes.status === 'fulfilled' && trendRes.value.popularPosts?.length) {
        popContainer.innerHTML = trendRes.value.popularPosts
          .map(
            (p) => `
            <a href="post.html?id=${encodeURIComponent(p._id)}" class="popular-item">
              <div class="popular-author">@${escapeHtml(p.author.username)} · ${timeAgo(p.createdAt)}</div>
              <div class="popular-excerpt">${escapeHtml(p.content)}</div>
              <div class="popular-stats">
                <span>${formatCount(p.likesCount)} likes</span>
                <span>${formatCount(p.commentsCount)} comments</span>
              </div>
            </a>`
          )
          .join('');
      } else {
        popContainer.innerHTML = `<p class="text-xs text-muted">Popular posts will appear here as activity grows.</p>`;
      }
    }
  };

  const handleFollowToggle = async (btn, onSuccess = null) => {
    const userId = btn.dataset.followUser;
    const isFollowing = btn.dataset.following === 'true';
    btn.disabled = true;

    try {
      const data = isFollowing
        ? await window.API.del(`/users/${userId}/follow`)
        : await window.API.post(`/users/${userId}/follow`);

      btn.dataset.following = String(Boolean(data.isFollowing));
      btn.textContent = data.isFollowing ? 'Following' : 'Follow';
      btn.classList.toggle('btn-primary', !data.isFollowing);
      btn.classList.toggle('btn-secondary', Boolean(data.isFollowing));
      window.UI.toast(data.message || (data.isFollowing ? 'User followed.' : 'User unfollowed.'), 'success');
      if (typeof onSuccess === 'function') onSuccess(data);
    } catch (err) {
      window.UI.toast(err.message || 'Could not update follow status.', 'error');
    } finally {
      btn.disabled = false;
    }
  };

  return {
    renderShell,
    updateNotificationBadge,
    loadRightSidebar,
    handleFollowToggle,
  };
})();
