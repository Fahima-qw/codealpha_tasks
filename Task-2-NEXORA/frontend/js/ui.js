/* ==========================================================================
   NEXORA Shared UI Components (Toasts, Modals, Skeletons, Empty States)
   ========================================================================== */

window.UI = (() => {
  const { escapeHtml } = window.Utils;

  const ensureToastContainer = () => {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  };

  const toast = (message, type = 'info', duration = 3200) => {
    const container = ensureToastContainer();
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);

    requestAnimationFrame(() => el.classList.add('show'));

    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 220);
    }, duration);
  };

  const openModal = ({ title, bodyHtml, footerHtml = '', onClose = null }) => {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'nexora-modal';
    overlay.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="btn-icon" data-modal-close aria-label="Close modal">${window.Icons.close}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;

    const handleClose = () => {
      overlay.remove();
      document.removeEventListener('keydown', onEsc);
      if (typeof onClose === 'function') onClose();
    };

    const onEsc = (e) => {
      if (e.key === 'Escape') handleClose();
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-modal-close]')) {
        handleClose();
      }
    });

    document.addEventListener('keydown', onEsc);
    document.body.appendChild(overlay);
    return { overlay, close: handleClose };
  };

  const closeModal = () => {
    const existing = document.getElementById('nexora-modal');
    if (existing) existing.remove();
  };

  const confirm = ({ title = 'Confirm Action', message = 'Are you sure?', confirmText = 'Confirm', danger = true }) =>
    new Promise((resolve) => {
      let resolved = false;
      const done = (val) => {
        if (!resolved) {
          resolved = true;
          resolve(val);
        }
      };

      const { overlay, close } = openModal({
        title,
        bodyHtml: `<p class="text-secondary text-sm" style="line-height:1.6;">${escapeHtml(message)}</p>`,
        footerHtml: `
          <button type="button" class="btn btn-secondary btn-sm" data-modal-cancel>Cancel</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm" data-modal-confirm>${escapeHtml(confirmText)}</button>
        `,
        onClose: () => done(false),
      });

      overlay.querySelector('[data-modal-cancel]').addEventListener('click', () => {
        done(false);
        close();
      });

      overlay.querySelector('[data-modal-confirm]').addEventListener('click', () => {
        done(true);
        close();
      });
    });

  const renderPostSkeletons = (count = 3) =>
    Array.from({ length: count })
      .map(
        () => `
        <div class="post-card" aria-hidden="true">
          <div style="display:flex;gap:12px;align-items:center;margin-bottom:14px;">
            <div class="skeleton skeleton-circle"></div>
            <div style="flex:1;">
              <div class="skeleton skeleton-line" style="width:140px;"></div>
              <div class="skeleton skeleton-line" style="width:90px;height:10px;margin-bottom:0;"></div>
            </div>
          </div>
          <div class="skeleton skeleton-line" style="width:96%;"></div>
          <div class="skeleton skeleton-line" style="width:82%;"></div>
          <div class="skeleton skeleton-line" style="width:55%;margin-bottom:0;"></div>
        </div>`
      )
      .join('');

  const renderEmptyState = ({ icon = 'explore', title = 'Nothing here yet', description = '', actionHtml = '' }) => `
    <div class="empty-state">
      <div class="empty-state-icon">${window.Icons[icon] || window.Icons.explore}</div>
      <h3>${escapeHtml(title)}</h3>
      ${description ? `<p>${escapeHtml(description)}</p>` : ''}
      ${actionHtml ? `<div class="mt-2">${actionHtml}</div>` : ''}
    </div>
  `;

  const setButtonLoading = (btn, loading, loadingText = 'Loading...') => {
    if (!btn) return;
    if (loading) {
      btn.dataset.originalHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner" style="width:15px;height:15px;"></span><span>${escapeHtml(loadingText)}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
      }
    }
  };

  return {
    toast,
    openModal,
    closeModal,
    confirm,
    renderPostSkeletons,
    renderEmptyState,
    setButtonLoading,
  };
})();
