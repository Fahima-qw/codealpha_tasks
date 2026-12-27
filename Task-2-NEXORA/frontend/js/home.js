/* ==========================================================================
   NEXORA Home Feed Page Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.Auth.requireAuth();
  if (!user) return;

  window.Layout.renderShell('home', user);
  window.Layout.loadRightSidebar();

  const { escapeHtml, safeUrl, renderAvatar } = window.Utils;

  // Populate welcome section
  const welcomeEl = document.getElementById('welcome-section');
  if (welcomeEl) {
    const firstName = user.name.split(/\s+/)[0];
    welcomeEl.innerHTML = `
      <div>
        <h1 class="welcome-title">Welcome back, ${escapeHtml(firstName)}</h1>
        <p class="welcome-subtitle">See what people in your network are sharing today.</p>
      </div>
      <div class="welcome-actions">
        <a href="explore.html" class="btn btn-secondary btn-sm">${window.Icons.explore}<span>Explore</span></a>
        <a href="profile.html" class="btn btn-outline btn-sm">${window.Icons.user}<span>My Profile</span></a>
      </div>
    `;
  }

  // Composer setup
  const composerAvatarEl = document.getElementById('composer-avatar');
  if (composerAvatarEl) composerAvatarEl.innerHTML = renderAvatar(user, 'avatar-md');

  const composerForm = document.getElementById('create-post-form');
  const contentInput = document.getElementById('post-content-input');
  const imageRow = document.getElementById('composer-image-row');
  const imageToggleBtn = document.getElementById('toggle-image-btn');
  const imageInput = document.getElementById('post-image-input');
  const previewWrap = document.getElementById('composer-preview');
  const previewImg = document.getElementById('composer-preview-img');
  const removePreviewBtn = document.getElementById('remove-preview-btn');
  const charCountEl = document.getElementById('composer-char-count');
  const submitBtn = document.getElementById('publish-post-btn');

  const MAX_CHARS = 1500;

  if (imageToggleBtn) {
    imageToggleBtn.innerHTML = `${window.Icons.image}<span>Image URL</span>`;
    imageToggleBtn.addEventListener('click', () => {
      imageRow.classList.toggle('hidden');
      if (!imageRow.classList.contains('hidden')) {
        imageInput.focus();
      }
    });
  }

  if (removePreviewBtn) {
    removePreviewBtn.innerHTML = window.Icons.close;
    removePreviewBtn.addEventListener('click', () => {
      imageInput.value = '';
      previewWrap.classList.add('hidden');
      previewImg.src = '';
    });
  }

  contentInput.addEventListener('input', () => {
    const len = contentInput.value.length;
    charCountEl.textContent = `${len}/${MAX_CHARS}`;
    charCountEl.classList.toggle('warn', len >= 1300 && len < MAX_CHARS);
    charCountEl.classList.toggle('over', len >= MAX_CHARS);
  });

  const updateImagePreview = () => {
    const url = safeUrl(imageInput.value.trim());
    if (url) {
      previewImg.src = url;
      previewWrap.classList.remove('hidden');
    } else {
      previewWrap.classList.add('hidden');
      previewImg.src = '';
    }
  };

  imageInput.addEventListener('input', window.Utils.debounce(updateImagePreview, 250));
  previewImg.addEventListener('error', () => {
    previewWrap.classList.add('hidden');
  });

  // Feed state
  const feedEl = document.getElementById('feed-list');
  const loadMoreWrap = document.getElementById('load-more-wrap');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const tabButtons = document.querySelectorAll('[data-feed-tab]');

  let currentFeed = 'all';
  let currentPage = 1;
  let hasMore = false;

  const postOptions = {
    onDeleted: () => {
      if (!feedEl.querySelector('.post-card')) {
        renderEmptyFeed();
      }
      window.Layout.loadRightSidebar();
    },
    onUpdated: (updatedPost, card) => {
      const temp = document.createElement('div');
      temp.innerHTML = window.Posts.renderCard(updatedPost);
      const newCard = temp.firstElementChild;
      card.replaceWith(newCard);
      window.Posts.bindCard(newCard, updatedPost, postOptions);
      window.Layout.loadRightSidebar();
    },
  };

  const renderEmptyFeed = () => {
    if (currentFeed === 'following') {
      feedEl.innerHTML = window.UI.renderEmptyState({
        icon: 'users',
        title: 'Your following feed is quiet',
        description: 'Follow other members on Explore to see their posts right here.',
        actionHtml: `<a href="explore.html" class="btn btn-primary btn-sm">Discover People</a>`,
      });
    } else {
      feedEl.innerHTML = window.UI.renderEmptyState({
        icon: 'edit',
        title: 'No posts yet',
        description: 'Be the first to share an update, idea, or project with the NEXORA community.',
      });
    }
  };

  const fetchFeed = async (page = 1, append = false) => {
    if (!append) {
      feedEl.innerHTML = window.UI.renderPostSkeletons(3);
      loadMoreWrap.classList.add('hidden');
    } else {
      window.UI.setButtonLoading(loadMoreBtn, true, 'Loading...');
    }

    try {
      const data = await window.API.get(`/posts?feed=${currentFeed}&page=${page}&limit=10`);
      const posts = data.posts || [];
      hasMore = Boolean(data.pagination?.hasMore);
      currentPage = page;

      if (!append) {
        if (!posts.length) {
          renderEmptyFeed();
        } else {
          window.Posts.renderList(feedEl, posts, postOptions);
        }
      } else {
        window.Posts.appendList(feedEl, posts, postOptions);
      }

      loadMoreWrap.classList.toggle('hidden', !hasMore);
    } catch (err) {
      if (!append) {
        feedEl.innerHTML = window.UI.renderEmptyState({
          icon: 'globe',
          title: 'Could not load feed',
          description: err.message || 'Please check your connection and try again.',
          actionHtml: `<button type="button" class="btn btn-secondary btn-sm" id="retry-feed-btn">Retry</button>`,
        });
        document.getElementById('retry-feed-btn')?.addEventListener('click', () => fetchFeed(1, false));
      } else {
        window.UI.toast(err.message || 'Failed to load more posts.', 'error');
      }
    } finally {
      if (append) {
        window.UI.setButtonLoading(loadMoreBtn, false);
      }
    }
  };

  // Switch tabs
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.feedTab;
      if (tab === currentFeed) return;
      currentFeed = tab;
      tabButtons.forEach((b) => b.classList.toggle('active', b === btn));
      fetchFeed(1, false);
    });
  });

  // Load more
  loadMoreBtn.addEventListener('click', () => {
    if (hasMore) fetchFeed(currentPage + 1, true);
  });

  // Create post submission
  composerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = contentInput.value.trim();
    const image = imageInput.value.trim();

    if (!content) {
      window.UI.toast('Please write something before publishing.', 'error');
      contentInput.focus();
      return;
    }

    if (image && !safeUrl(image)) {
      window.UI.toast('Image URL must start with http:// or https://', 'error');
      return;
    }

    window.UI.setButtonLoading(submitBtn, true, 'Publishing...');
    try {
      const data = await window.API.post('/posts', { content, image });
      contentInput.value = '';
      imageInput.value = '';
      previewWrap.classList.add('hidden');
      previewImg.src = '';
      imageRow.classList.add('hidden');
      charCountEl.textContent = `0/${MAX_CHARS}`;
      charCountEl.classList.remove('warn', 'over');

      // Remove empty state if present
      if (!feedEl.querySelector('.post-card')) {
        feedEl.innerHTML = '';
      }
      window.Posts.prependCard(feedEl, data.post, postOptions);
      window.UI.toast('Post published!', 'success');
      window.Layout.loadRightSidebar();
    } catch (err) {
      window.UI.toast(err.message || 'Could not publish post.', 'error');
    } finally {
      window.UI.setButtonLoading(submitBtn, false);
    }
  });

  // Initial load
  fetchFeed(1, false);
});
