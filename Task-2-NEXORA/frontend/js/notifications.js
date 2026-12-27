/* ==========================================================================
   NEXORA Notifications Page Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.Auth.requireAuth();
  if (!user) return;

  window.Layout.renderShell('notifications', user);
  window.Layout.loadRightSidebar();

  const { escapeHtml, renderAvatar, timeAgo } = window.Utils;
  const listEl = document.getElementById('notifications-list');
  const markAllBtn = document.getElementById('mark-all-read-btn');
  const summaryEl = document.getElementById('notifications-summary');

  const getCopy = (notif) => {
    const senderName = escapeHtml(notif.sender?.name || 'Someone');
    const senderUrl = notif.sender?._id ? `profile.html?id=${encodeURIComponent(notif.sender._id)}` : '#';
    const postUrl = notif.post?._id ? `post.html?id=${encodeURIComponent(notif.post._id)}` : '#';

    if (notif.type === 'follow') {
      return {
        icon: window.Icons.userPlus,
        text: `<a href="${senderUrl}">${senderName}</a> started following you.`,
        excerpt: '',
      };
    }
    if (notif.type === 'like') {
      return {
        icon: window.Icons.heart,
        text: `<a href="${senderUrl}">${senderName}</a> liked your <a href="${postUrl}">post</a>.`,
        excerpt: notif.post?.content || '',
      };
    }
    return {
      icon: window.Icons.comment,
      text: `<a href="${senderUrl}">${senderName}</a> commented on your <a href="${postUrl}">post</a>.`,
      excerpt: notif.post?.content || '',
    };
  };

  const renderNotifications = (notifications, unreadCount) => {
    window.Layout.updateNotificationBadge(unreadCount);
    markAllBtn.classList.toggle('hidden', unreadCount === 0);
    if (summaryEl) {
      summaryEl.textContent = unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : "You're all caught up.";
    }

    if (!notifications.length) {
      listEl.innerHTML = window.UI.renderEmptyState({
        icon: 'bell',
        title: 'No notifications yet',
        description: 'Likes, comments, and new followers will appear right here.',
      });
      return;
    }

    listEl.innerHTML = notifications
      .map((n) => {
        const copy = getCopy(n);
        return `
          <div class="notification-item ${n.isRead ? '' : 'unread'}" data-notif-id="${escapeHtml(n._id)}">
            <div class="notification-icon ${escapeHtml(n.type)}">${copy.icon}</div>
            <a href="profile.html?id=${encodeURIComponent(n.sender?._id || '')}">${renderAvatar(n.sender, 'avatar-sm')}</a>
            <div class="notification-content">
              <div class="notification-text">${copy.text}</div>
              ${copy.excerpt ? `<div class="notification-excerpt">${escapeHtml(copy.excerpt)}</div>` : ''}
              <div class="notification-time">${timeAgo(n.createdAt)}</div>
            </div>
            ${!n.isRead ? `
              <button type="button" class="btn btn-ghost btn-sm" data-mark-read="${escapeHtml(n._id)}" title="Mark as read">
                ${window.Icons.check}
              </button>
              <span class="unread-dot" aria-label="Unread"></span>
            ` : ''}
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-mark-read]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.markRead;
        btn.disabled = true;
        try {
          const data = await window.API.put(`/notifications/${id}/read`);
          const item = btn.closest('.notification-item');
          item.classList.remove('unread');
          item.querySelector('.unread-dot')?.remove();
          btn.remove();
          window.Layout.updateNotificationBadge(data.unreadCount);
          const remaining = data.unreadCount || 0;
          if (summaryEl) {
            summaryEl.textContent = remaining > 0 ? `${remaining} unread notification${remaining === 1 ? '' : 's'}` : "You're all caught up.";
          }
          markAllBtn.classList.toggle('hidden', remaining === 0);
        } catch (err) {
          window.UI.toast(err.message || 'Could not update notification.', 'error');
          btn.disabled = false;
        }
      });
    });
  };

  const loadNotifications = async () => {
    listEl.innerHTML = window.UI.renderPostSkeletons(3);
    try {
      const data = await window.API.get('/notifications');
      renderNotifications(data.notifications || [], data.unreadCount || 0);
    } catch (err) {
      listEl.innerHTML = window.UI.renderEmptyState({
        icon: 'bell',
        title: 'Could not load notifications',
        description: err.message,
      });
    }
  };

  markAllBtn.addEventListener('click', async () => {
    window.UI.setButtonLoading(markAllBtn, true, 'Updating...');
    try {
      await window.API.put('/notifications/read-all');
      listEl.querySelectorAll('.notification-item.unread').forEach((item) => {
        item.classList.remove('unread');
        item.querySelector('.unread-dot')?.remove();
        item.querySelector('[data-mark-read]')?.remove();
      });
      window.Layout.updateNotificationBadge(0);
      if (summaryEl) summaryEl.textContent = "You're all caught up.";
      markAllBtn.classList.add('hidden');
      window.UI.toast('All notifications marked as read.', 'success');
    } catch (err) {
      window.UI.toast(err.message || 'Could not mark notifications as read.', 'error');
    } finally {
      window.UI.setButtonLoading(markAllBtn, false);
    }
  });

  loadNotifications();
});
