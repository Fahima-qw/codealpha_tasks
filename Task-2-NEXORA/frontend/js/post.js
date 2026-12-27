/* ==========================================================================
   NEXORA Single Post Detail Page Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.Auth.requireAuth();
  if (!user) return;

  window.Layout.renderShell('', user);
  window.Layout.loadRightSidebar();

  const backIcon = document.getElementById('back-icon');
  if (backIcon) backIcon.innerHTML = window.Icons.arrowLeft;

  const container = document.getElementById('post-detail-container');
  const postId = window.Utils.getQueryParam('id');

  if (!postId) {
    container.innerHTML = window.UI.renderEmptyState({
      icon: 'search',
      title: 'Post not specified',
      description: 'Return to your feed to browse posts.',
      actionHtml: `<a href="index.html" class="btn btn-primary btn-sm">Go Home</a>`,
    });
    return;
  }

  container.innerHTML = window.UI.renderPostSkeletons(1);
  try {
    const data = await window.API.get(`/posts/${encodeURIComponent(postId)}`);
    const post = data.post;
    window.Posts.renderList(container, [post], {
      expandComments: true,
      onDeleted: () => {
        window.location.replace('index.html');
      },
      onUpdated: (updatedPost, card) => {
        const temp = document.createElement('div');
        temp.innerHTML = window.Posts.renderCard(updatedPost, { expandComments: true });
        const newCard = temp.firstElementChild;
        card.replaceWith(newCard);
        window.Posts.bindCard(newCard, updatedPost, { expandComments: true });
      },
    });
  } catch (err) {
    container.innerHTML = window.UI.renderEmptyState({
      icon: 'globe',
      title: 'Post not found',
      description: err.message || 'This post may have been deleted.',
      actionHtml: `<a href="index.html" class="btn btn-primary btn-sm">Back to Feed</a>`,
    });
  }
});
