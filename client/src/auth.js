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

// The logged-in user from the token's payload: { id, email, role }, or null
// when logged out or the token has expired. The API checks the signature;
// this only decides what the UI shows (e.g. the Admin link).
export const getUser = () => {
  const token = getToken();
  if (!token) return null;
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(part));
    if (payload.exp && payload.exp * 1000 <= Date.now()) return null;
    return { id: payload.sub, email: payload.email, role: payload.role };
  } catch {
    return null;
  }
};

export const isLibrarian = () => getUser()?.role === 'LIBRARIAN';

// Nest returns message as a string, or an array for validation errors
export const errorMessage = async (res) => {
  try {
    const body = await res.json();
    return Array.isArray(body.message) ? body.message.join(', ') : body.message;
  } catch {
    return `Request failed (${res.status})`;
  }
};
