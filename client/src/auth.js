const TOKEN_KEY = 'token';

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable, ignore */
  }
};

export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
};

// Nest returns message as a string, or an array for validation errors
export const errorMessage = async (res) => {
  try {
    const body = await res.json();
    return Array.isArray(body.message) ? body.message.join(', ') : body.message;
  } catch {
    return `Request failed (${res.status})`;
  }
};
