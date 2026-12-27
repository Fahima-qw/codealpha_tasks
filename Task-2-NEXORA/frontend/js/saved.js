/* ==========================================================================
   NEXORA Saved Posts Page Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.Auth.requireAuth();
  if (!user) return;

  window.Layout.renderShell('saved', user);
  window.Layout.loadRightSidebar();

  const listEl = document.getElementById('saved-posts-list');

  const renderEmpty = () => {
    listEl.innerHTML = window.UI.renderEmptyState({
      icon: 'bookmark',
      title: 'No saved posts yet',
      description: 'Click the bookmark icon on any post to keep it handy here.',
      actionHtml: `<a href="index.html" class="btn btn-primary btn-sm">Browse Feed</a>`,
    });
  };

  const loadSaved = async () => {
    listEl.innerHTML = window.UI.renderPostSkeletons(2);
    try {
      const data = await window.API.get('/posts/saved');
      const posts = data.posts || [];
      if (!posts.length) {
        renderEmpty();
        return;
      }

      window.Posts.renderList(listEl, posts, {
        onSaveToggle: (isSaved, _post, card) => {
          if (!isSaved) {
            card.remove();
            if (!listEl.querySelector('.post-card')) renderEmpty();
          }
        },
        onDeleted: () => {
          if (!listEl.querySelector('.post-card')) renderEmpty();
        },
      });
    } catch (err) {
      listEl.innerHTML = window.UI.renderEmptyState({
        icon: 'bookmark',
        title: 'Could not load saved posts',
        description: err.message,
      });
    }
  };

  loadSaved();
});
