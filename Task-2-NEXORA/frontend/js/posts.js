/* ==========================================================================
   NEXORA Post Card & Interaction Module
   Handles rendering, like/unlike, save/unsave, inline comments, edit & delete.
   ========================================================================== */

window.Posts = (() => {
  const { escapeHtml, safeUrl, renderAvatar, formatPostContent, timeAgo, formatFullDate, formatCount } = window.Utils;

  const renderCard = (post, options = {}) => {
    const imageSrc = safeUrl(post.image);
    const isEdited = post.updatedAt && post.createdAt && new Date(post.updatedAt) - new Date(post.createdAt) > 2000;
    const authorProfileUrl = `profile.html?id=${encodeURIComponent(post.author._id)}`;
    const detailUrl = `post.html?id=${encodeURIComponent(post._id)}`;

    return `
      <article class="post-card" data-post-id="${escapeHtml(post._id)}">
        <div class="post-header">
          <div class="post-author">
            <a href="${authorProfileUrl}">${renderAvatar(post.author)}</a>
            <div class="post-author-meta">
              <a href="${authorProfileUrl}" class="post-author-name">${escapeHtml(post.author.name)}</a>
              <div class="post-author-sub">
                <a href="${authorProfileUrl}">@${escapeHtml(post.author.username)}</a>
                <span>·</span>
                <a href="${detailUrl}" title="${escapeHtml(formatFullDate(post.createdAt))}">${timeAgo(post.createdAt)}</a>
                ${isEdited ? `<span class="post-edited-tag">(edited)</span>` : ''}
              </div>
            </div>
          </div>
          ${post.isOwner ? `
            <div class="post-actions-menu">
              <button type="button" class="btn-icon" data-action="edit" title="Edit post" aria-label="Edit post">
                ${window.Icons.edit}
              </button>
              <button type="button" class="btn-icon" data-action="delete" title="Delete post" aria-label="Delete post">
                ${window.Icons.trash}
              </button>
            </div>
          ` : ''}
        </div>

        <div class="post-content">${formatPostContent(post.content)}</div>

        ${imageSrc ? `
          <a href="${detailUrl}" class="post-image-wrap" style="display:block;">
            <img src="${escapeHtml(imageSrc)}" alt="Post attachment by ${escapeHtml(post.author.name)}" loading="lazy" onerror="this.parentElement.style.display='none';">
          </a>
        ` : ''}

        <div class="post-footer">
          <div class="post-footer-left">
            <button type="button" class="post-action-btn ${post.isLiked ? 'liked' : ''}" data-action="like" aria-pressed="${post.isLiked ? 'true' : 'false'}" title="${post.isLiked ? 'Unlike' : 'Like'}">
              ${window.Icons.heart}
              <span data-like-count>${formatCount(post.likesCount)}</span>
            </button>
            <button type="button" class="post-action-btn" data-action="comment" title="Comments">
              ${window.Icons.comment}
              <span data-comment-count>${formatCount(post.commentsCount)}</span>
            </button>
            <button type="button" class="post-action-btn" data-action="share" title="Copy post link">
              ${window.Icons.share}
            </button>
          </div>
          <button type="button" class="post-action-btn ${post.isSaved ? 'saved' : ''}" data-action="save" aria-pressed="${post.isSaved ? 'true' : 'false'}" title="${post.isSaved ? 'Remove bookmark' : 'Save post'}">
            ${window.Icons.bookmark}
          </button>
        </div>

        <div class="comments-section ${options.expandComments ? '' : 'hidden'}" data-comments-panel>
          <form class="comment-form" data-comment-form>
            <input type="text" class="form-input" name="text" placeholder="Write a comment..." maxlength="600" required autocomplete="off">
            <button type="submit" class="btn btn-primary btn-sm">${window.Icons.send}<span>Post</span></button>
          </form>
          <div class="comment-list" data-comment-list></div>
        </div>
      </article>
    `;
  };

  const renderCommentItem = (comment) => {
    const profileUrl = `profile.html?id=${encodeURIComponent(comment.author._id)}`;
    return `
      <div class="comment-item" data-comment-id="${escapeHtml(comment._id)}">
        <a href="${profileUrl}">${renderAvatar(comment.author, 'avatar-sm')}</a>
        <div class="comment-body">
          <div class="comment-meta">
            <div class="comment-author-line">
              <a href="${profileUrl}" class="comment-author-name">${escapeHtml(comment.author.name)}</a>
              <span class="comment-time">@${escapeHtml(comment.author.username)} · ${timeAgo(comment.createdAt)}</span>
            </div>
            ${comment.isOwner ? `
              <button type="button" class="btn-icon" style="width:26px;height:26px;" data-delete-comment="${escapeHtml(comment._id)}" title="Delete comment" aria-label="Delete comment">
                ${window.Icons.trash}
              </button>
            ` : ''}
          </div>
          <div class="comment-text">${escapeHtml(comment.text)}</div>
        </div>
      </div>
    `;
  };

  const loadCommentsForCard = async (card, postId) => {
    const listEl = card.querySelector('[data-comment-list]');
    if (!listEl) return;

    listEl.innerHTML = `<div class="text-xs text-muted" style="padding:4px 0;">Loading comments...</div>`;
    try {
      const data = await window.API.get(`/posts/${postId}/comments`);
      const comments = data.comments || [];
      if (!comments.length) {
        listEl.innerHTML = `<div class="text-xs text-muted" style="padding:4px 0;">No comments yet. Be the first to share a thought.</div>`;
        return;
      }
      listEl.innerHTML = comments.map(renderCommentItem).join('');
      bindCommentDeletes(card, listEl);
    } catch (err) {
      listEl.innerHTML = `<div class="text-xs text-danger">${escapeHtml(err.message || 'Failed to load comments.')}</div>`;
    }
  };

  const bindCommentDeletes = (card, listEl) => {
    listEl.querySelectorAll('[data-delete-comment]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const commentId = btn.dataset.deleteComment;
        const ok = await window.UI.confirm({
          title: 'Delete comment',
          message: 'Remove this comment permanently?',
          confirmText: 'Delete',
          danger: true,
        });
        if (!ok) return;

        try {
          const data = await window.API.del(`/comments/${commentId}`);
          btn.closest('.comment-item')?.remove();
          const countEl = card.querySelector('[data-comment-count]');
          if (countEl && typeof data.commentsCount === 'number') {
            countEl.textContent = formatCount(data.commentsCount);
          }
          if (!listEl.querySelector('.comment-item')) {
            listEl.innerHTML = `<div class="text-xs text-muted" style="padding:4px 0;">No comments yet. Be the first to share a thought.</div>`;
          }
          window.UI.toast('Comment deleted.', 'success');
        } catch (err) {
          window.UI.toast(err.message || 'Could not delete comment.', 'error');
        }
      });
    });
  };

  const openEditModal = (post, card, onUpdated) => {
    const { overlay, close } = window.UI.openModal({
      title: 'Edit Post',
      bodyHtml: `
        <form id="edit-post-form">
          <div class="form-group">
            <label class="form-label" for="edit-post-content">Post content</label>
            <textarea id="edit-post-content" class="form-textarea" maxlength="1500" rows="5" required>${escapeHtml(post.content)}</textarea>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="edit-post-image">Image URL <span class="form-label-optional">(optional)</span></label>
            <input type="url" id="edit-post-image" class="form-input" placeholder="https://example.com/image.jpg" value="${escapeHtml(post.image || '')}">
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary btn-sm" data-modal-close>Cancel</button>
        <button type="submit" form="edit-post-form" class="btn btn-primary btn-sm" id="edit-post-submit">Save Changes</button>
      `,
    });

    const form = overlay.querySelector('#edit-post-form');
    const submitBtn = overlay.querySelector('#edit-post-submit');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = overlay.querySelector('#edit-post-content').value.trim();
      const image = overlay.querySelector('#edit-post-image').value.trim();

      if (!content) {
        window.UI.toast('Post content cannot be empty.', 'error');
        return;
      }

      if (image && !safeUrl(image)) {
        window.UI.toast('Please enter a valid http:// or https:// image URL.', 'error');
        return;
      }

      window.UI.setButtonLoading(submitBtn, true, 'Saving...');
      try {
        const data = await window.API.put(`/posts/${post._id}`, { content, image });
        window.UI.toast('Post updated.', 'success');
        close();
        if (typeof onUpdated === 'function') {
          onUpdated(data.post, card);
        } else {
          const temp = document.createElement('div');
          temp.innerHTML = renderCard(data.post);
          const newCard = temp.firstElementChild;
          card.replaceWith(newCard);
          bindCard(newCard, data.post);
        }
      } catch (err) {
        window.UI.toast(err.message || 'Could not update post.', 'error');
        window.UI.setButtonLoading(submitBtn, false);
      }
    });
  };

  const bindCard = (card, post, options = {}) => {
    const postId = post._id;

    // Like / Unlike
    const likeBtn = card.querySelector('[data-action="like"]');
    likeBtn?.addEventListener('click', async () => {
      likeBtn.disabled = true;
      try {
        const data = await window.API.post(`/posts/${postId}/like`);
        likeBtn.classList.toggle('liked', Boolean(data.isLiked));
        likeBtn.setAttribute('aria-pressed', String(Boolean(data.isLiked)));
        const countEl = card.querySelector('[data-like-count]');
        if (countEl) countEl.textContent = formatCount(data.likesCount);
        post.isLiked = data.isLiked;
        post.likesCount = data.likesCount;
      } catch (err) {
        window.UI.toast(err.message || 'Could not update like.', 'error');
      } finally {
        likeBtn.disabled = false;
      }
    });

    // Save / Unsave
    const saveBtn = card.querySelector('[data-action="save"]');
    saveBtn?.addEventListener('click', async () => {
      saveBtn.disabled = true;
      try {
        const data = await window.API.post(`/posts/${postId}/save`);
        saveBtn.classList.toggle('saved', Boolean(data.isSaved));
        saveBtn.setAttribute('aria-pressed', String(Boolean(data.isSaved)));
        post.isSaved = data.isSaved;
        window.UI.toast(data.message || (data.isSaved ? 'Post saved.' : 'Removed from saved.'), 'success');
        if (typeof options.onSaveToggle === 'function') {
          options.onSaveToggle(data.isSaved, post, card);
        }
      } catch (err) {
        window.UI.toast(err.message || 'Could not save post.', 'error');
      } finally {
        saveBtn.disabled = false;
      }
    });

    // Share link
    const shareBtn = card.querySelector('[data-action="share"]');
    shareBtn?.addEventListener('click', async () => {
      const url = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}post.html?id=${encodeURIComponent(postId)}`;
      try {
        await navigator.clipboard.writeText(url);
        window.UI.toast('Post link copied to clipboard.', 'success');
      } catch {
        window.UI.toast('Link ready: ' + url, 'info');
      }
    });

    // Toggle inline comments
    const commentBtn = card.querySelector('[data-action="comment"]');
    const panel = card.querySelector('[data-comments-panel]');
    let commentsLoaded = false;

    if (options.expandComments) {
      commentsLoaded = true;
      loadCommentsForCard(card, postId);
    }

    commentBtn?.addEventListener('click', () => {
      const willShow = panel.classList.contains('hidden');
      panel.classList.toggle('hidden');
      if (willShow) {
        if (!commentsLoaded) {
          commentsLoaded = true;
          loadCommentsForCard(card, postId);
        }
        panel.querySelector('input[name="text"]')?.focus();
      }
    });

    // Add comment
    const commentForm = card.querySelector('[data-comment-form]');
    commentForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = commentForm.querySelector('input[name="text"]');
      const submitBtn = commentForm.querySelector('button[type="submit"]');
      const text = input.value.trim();
      if (!text) return;

      submitBtn.disabled = true;
      try {
        const data = await window.API.post(`/posts/${postId}/comments`, { text });
        input.value = '';
        const listEl = card.querySelector('[data-comment-list]');
        if (listEl) {
          const emptyMsg = listEl.querySelector(':not(.comment-item)');
          if (emptyMsg && !listEl.querySelector('.comment-item')) {
            listEl.innerHTML = '';
          }
          listEl.insertAdjacentHTML('beforeend', renderCommentItem(data.comment));
          bindCommentDeletes(card, listEl);
        }
        const countEl = card.querySelector('[data-comment-count]');
        if (countEl && typeof data.commentsCount === 'number') {
          countEl.textContent = formatCount(data.commentsCount);
        }
        window.UI.toast('Comment added.', 'success');
      } catch (err) {
        window.UI.toast(err.message || 'Could not post comment.', 'error');
      } finally {
        submitBtn.disabled = false;
      }
    });

    // Edit post
    card.querySelector('[data-action="edit"]')?.addEventListener('click', () => {
      openEditModal(post, card, options.onUpdated);
    });

    // Delete post
    card.querySelector('[data-action="delete"]')?.addEventListener('click', async () => {
      const ok = await window.UI.confirm({
        title: 'Delete post',
        message: 'This will permanently delete your post and all its comments. Continue?',
        confirmText: 'Delete Post',
        danger: true,
      });
      if (!ok) return;

      try {
        await window.API.del(`/posts/${postId}`);
        card.remove();
        window.UI.toast('Post deleted.', 'success');
        if (typeof options.onDeleted === 'function') options.onDeleted(postId);
      } catch (err) {
        window.UI.toast(err.message || 'Could not delete post.', 'error');
      }
    });
  };

  const renderList = (container, posts, options = {}) => {
    container.innerHTML = posts.map((p) => renderCard(p, options)).join('');
    container.querySelectorAll('.post-card').forEach((card, idx) => {
      bindCard(card, posts[idx], options);
    });
  };

  const prependCard = (container, post, options = {}) => {
    const temp = document.createElement('div');
    temp.innerHTML = renderCard(post, options);
    const card = temp.firstElementChild;
    container.prepend(card);
    bindCard(card, post, options);
  };

  const appendList = (container, posts, options = {}) => {
    posts.forEach((post) => {
      const temp = document.createElement('div');
      temp.innerHTML = renderCard(post, options);
      const card = temp.firstElementChild;
      container.appendChild(card);
      bindCard(card, post, options);
    });
  };

  return {
    renderCard,
    bindCard,
    renderList,
    prependCard,
    appendList,
    loadCommentsForCard,
  };
})();
