/* ==========================================================================
   NEXORA Explore Page Logic
   Discover posts, search users by username/name, filter by hashtag & popularity.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.Auth.requireAuth();
  if (!user) return;

  window.Layout.renderShell('explore', user);
  window.Layout.loadRightSidebar();

  const { escapeHtml, renderAvatar, formatCount, getQueryParam, debounce } = window.Utils;

  const searchInput = document.getElementById('explore-search-input');
  const searchIconEl = document.getElementById('explore-search-icon');
  if (searchIconEl) searchIconEl.innerHTML = window.Icons.search;

  const tabBtns = document.querySelectorAll('[data-explore-tab]');
  const filterBanner = document.getElementById('explore-filter-banner');
  const contentArea = document.getElementById('explore-results');
  const userSection = document.getElementById('explore-users-section');
  const usersGrid = document.getElementById('explore-users-grid');

  let activeTab = getQueryParam('tab') || 'latest';
  let activeTag = getQueryParam('tag').replace(/^#/, '');
  let searchQuery = getQueryParam('q');

  if (searchQuery) searchInput.value = searchQuery;

  const syncTabs = () => {
    tabBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.exploreTab === activeTab);
    });
  };

  const renderFilterBanner = () => {
    if (!activeTag) {
      filterBanner.classList.add('hidden');
      return;
    }
    filterBanner.classList.remove('hidden');
    filterBanner.innerHTML = `
      <span>Showing posts tagged <strong class="text-accent">#${escapeHtml(activeTag)}</strong></span>
      <button type="button" class="btn btn-secondary btn-sm" id="clear-tag-btn">Clear filter</button>
    `;
    document.getElementById('clear-tag-btn')?.addEventListener('click', () => {
      activeTag = '';
      const url = new URL(window.location.href);
      url.searchParams.delete('tag');
      window.history.replaceState({}, '', url);
      renderFilterBanner();
      loadExplore();
    });
  };

  const renderUsersGrid = (users) => {
    if (!users.length) {
      usersGrid.innerHTML = window.UI.renderEmptyState({
        icon: 'users',
        title: 'No matching users found',
        description: searchQuery ? `No accounts match "${searchQuery}".` : 'Invite friends to join NEXORA.',
      });
      return;
    }

    usersGrid.innerHTML = users
      .map(
        (u) => `
        <div class="user-card">
          <div class="user-card-top">
            <a href="profile.html?id=${encodeURIComponent(u._id)}" class="suggested-user">
              ${renderAvatar(u, 'avatar-md')}
              <div class="suggested-user-info">
                <div class="suggested-user-name truncate">${escapeHtml(u.name)}</div>
                <div class="suggested-user-handle truncate">@${escapeHtml(u.username)}</div>
              </div>
            </a>
            ${!u.isOwnProfile ? `
              <button type="button" class="btn ${u.isFollowing ? 'btn-secondary' : 'btn-primary'} btn-sm" data-follow-user="${escapeHtml(u._id)}" data-following="${u.isFollowing ? 'true' : 'false'}">
                ${u.isFollowing ? 'Following' : 'Follow'}
              </button>
            ` : `<a href="profile.html" class="btn btn-outline btn-sm">You</a>`}
          </div>
          ${u.bio ? `<p class="user-card-bio">${escapeHtml(u.bio)}</p>` : `<p class="user-card-bio text-muted">NEXORA member</p>`}
          <div class="text-xs text-muted">${formatCount(u.followersCount)} followers · ${formatCount(u.followingCount)} following</div>
        </div>`
      )
      .join('');

    usersGrid.querySelectorAll('[data-follow-user]').forEach((btn) => {
      btn.addEventListener('click', () => window.Layout.handleFollowToggle(btn));
    });
  };

  const loadPosts = async (sort = 'recent') => {
    contentArea.classList.remove('hidden');
    userSection.classList.add('hidden');
    contentArea.innerHTML = window.UI.renderPostSkeletons(3);

    const params = new URLSearchParams({ sort, limit: '20' });
    if (activeTag) params.set('tag', activeTag);
    if (searchQuery) params.set('search', searchQuery);

    try {
      const data = await window.API.get(`/posts?${params.toString()}`);
      const posts = data.posts || [];
      if (!posts.length) {
        contentArea.innerHTML = window.UI.renderEmptyState({
          icon: 'search',
          title: 'No posts found',
          description: activeTag
            ? `No posts tagged #${activeTag} yet.`
            : searchQuery
            ? `No posts match "${searchQuery}". Try searching under People.`
            : 'Explore will populate once posts are published.',
        });
        return;
      }
      window.Posts.renderList(contentArea, posts, {
        onDeleted: () => {
          if (!contentArea.querySelector('.post-card')) loadPosts(sort);
        },
      });
    } catch (err) {
      contentArea.innerHTML = window.UI.renderEmptyState({
        icon: 'globe',
        title: 'Unable to load posts',
        description: err.message || 'Please try again shortly.',
      });
    }
  };

  const loadPeople = async () => {
    contentArea.classList.add('hidden');
    userSection.classList.remove('hidden');
    usersGrid.innerHTML = `<div class="skeleton skeleton-line" style="height:110px;"></div><div class="skeleton skeleton-line" style="height:110px;"></div>`;

    try {
      const data = await window.API.get(`/users/search?q=${encodeURIComponent(searchQuery)}`);
      renderUsersGrid(data.users || []);
    } catch (err) {
      usersGrid.innerHTML = window.UI.renderEmptyState({
        icon: 'users',
        title: 'Search failed',
        description: err.message || 'Could not search users.',
      });
    }
  };

  const loadExplore = () => {
    syncTabs();
    renderFilterBanner();
    if (activeTab === 'people') {
      loadPeople();
    } else if (activeTab === 'popular') {
      loadPosts('popular');
    } else {
      loadPosts('recent');
    }
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.exploreTab;
      loadExplore();
    });
  });

  const handleSearch = debounce(() => {
    searchQuery = searchInput.value.trim();
    loadExplore();
  }, 320);

  searchInput.addEventListener('input', handleSearch);

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      searchQuery = searchInput.value.trim();
      loadExplore();
    }
  });

  loadExplore();
});
