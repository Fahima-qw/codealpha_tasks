/* ==========================================================================
   NEXORA Fetch API Client
   Centralized REST communication with JWT injection and error handling.
   ========================================================================== */

window.API = (() => {
  const { API_BASE_URL, TOKEN_KEY, USER_KEY } = window.NEXORA_CONFIG;

  const getToken = () => {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  };

  const request = async (endpoint, options = {}) => {
    const token = getToken();
    const headers = {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const config = {
      method: options.method || 'GET',
      headers,
    };

    if (options.body !== undefined) {
      config.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }

    let response;
    try {
      response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    } catch {
      const err = new Error('Unable to reach the NEXORA server. Please make sure the backend is running.');
      err.status = 0;
      throw err;
    }

    let data = {};
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = { success: response.ok, message: text || response.statusText };
    }

    if (!response.ok) {
      if (response.status === 401 && !options.skipAuthRedirect && token) {
        // Token expired or invalid — clear session
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
      const err = new Error(data.message || `Request failed (${response.status})`);
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  };

  return {
    get: (endpoint, opts) => request(endpoint, { ...opts, method: 'GET' }),
    post: (endpoint, body, opts) => request(endpoint, { ...opts, method: 'POST', body }),
    put: (endpoint, body, opts) => request(endpoint, { ...opts, method: 'PUT', body }),
    del: (endpoint, opts) => request(endpoint, { ...opts, method: 'DELETE' }),
  };
})();
