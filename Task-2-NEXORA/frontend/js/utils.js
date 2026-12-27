/* ==========================================================================
   NEXORA Utility Helpers (XSS-safe rendering, dates, avatars, URLs)
   ========================================================================== */

window.Utils = (() => {
  const escapeHtml = (str) => {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const safeUrl = (url) => {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
      return '';
    } catch {
      return '';
    }
  };

  const getInitials = (name = '') => {
    const cleaned = String(name || 'N').trim();
    if (!cleaned) return 'N';
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const buildAvatarDataUri = (name = 'NX') => {
    const initials = getInitials(name);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="#162340"/>
      <text x="64" y="64" dy=".35em" text-anchor="middle" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="600">${initials}</text>
    </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  };

  const getAvatarSrc = (user) => {
    if (user && user.profilePicture) {
      const valid = safeUrl(user.profilePicture);
      if (valid) return valid;
    }
    return buildAvatarDataUri(user?.name || user?.username || 'NX');
  };

  const renderAvatar = (user, sizeClass = '', extraClass = '') => {
    const src = getAvatarSrc(user);
    const fallback = buildAvatarDataUri(user?.name || user?.username || 'NX');
    const alt = escapeHtml(user?.name || user?.username || 'User');
    return `<img class="avatar ${sizeClass} ${extraClass}" src="${escapeHtml(src)}" alt="${alt}" loading="lazy" data-fallback="${escapeHtml(fallback)}" onerror="this.onerror=null;this.src=this.dataset.fallback;">`;
  };

  const formatPostContent = (content) => {
    const escaped = escapeHtml(content || '');
    return escaped.replace(/#([a-zA-Z0-9_]{2,32})/g, (match, tag) => {
      const safeTag = encodeURIComponent(tag.toLowerCase());
      return `<a class="post-hashtag" href="explore.html?tag=${safeTag}">${match}</a>`;
    });
  };

  const timeAgo = (dateInput) => {
    if (!dateInput) return '';
    const date = new Date(dateInput);
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 45) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  };

  const formatFullDate = (dateInput) => {
    if (!dateInput) return '';
    const date = new Date(dateInput);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const formatMonthYear = (dateInput) => {
    if (!dateInput) return '';
    return new Date(dateInput).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  };

  const formatCount = (num) => {
    const n = Number(num) || 0;
    if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return String(n);
  };

  const getQueryParam = (key) => {
    const params = new URLSearchParams(window.location.search);
    return params.get(key) || '';
  };

  const debounce = (fn, delay = 300) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  };

  return {
    escapeHtml,
    safeUrl,
    getInitials,
    buildAvatarDataUri,
    getAvatarSrc,
    renderAvatar,
    formatPostContent,
    timeAgo,
    formatFullDate,
    formatMonthYear,
    formatCount,
    getQueryParam,
    debounce,
  };
})();
