/* ==========================================================================
   NEXORA Authentication State Manager
   ========================================================================== */

window.Auth = (() => {
  const { TOKEN_KEY, USER_KEY } = window.NEXORA_CONFIG;

  const getToken = () => {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  };

  const getUser = () => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const saveSession = (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  };

  const updateUser = (user) => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  };

  const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  const isAuthenticated = () => Boolean(getToken());

  const refreshMe = async () => {
    if (!getToken()) return null;
    try {
      const data = await window.API.get('/auth/me');
      if (data?.user) {
        updateUser(data.user);
        return data.user;
      }
      return null;
    } catch (err) {
      if (err.status === 401) {
        clearSession();
      }
      return null;
    }
  };

  const requireAuth = async () => {
    if (!getToken()) {
      const next = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
      window.location.replace(`login.html?next=${next}`);
      return null;
    }

    const cached = getUser();
    const fresh = await refreshMe();
    if (!fresh) {
      clearSession();
      window.location.replace('login.html');
      return null;
    }
    return fresh || cached;
  };

  const redirectIfAuthenticated = () => {
    if (isAuthenticated()) {
      window.location.replace('index.html');
    }
  };

  const logout = () => {
    clearSession();
    window.location.replace('login.html');
  };

  return {
    getToken,
    getUser,
    saveSession,
    updateUser,
    clearSession,
    isAuthenticated,
    refreshMe,
    requireAuth,
    redirectIfAuthenticated,
    logout,
  };
})();
