import { errorMessage, getToken } from './auth.js';

export const API_URL = import.meta.env.VITE_API_URL;

// accepts a bare array or a { data: [...] } wrapper
export const toList = (json) =>
  Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];

// Calls the API with the login token (if any) and returns the parsed JSON.
// Throws an Error carrying the API's message and the HTTP status.
export async function apiFetch(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Could not reach the server.', { cause: err });
  }

  if (!res.ok) {
    const error = new Error(await errorMessage(res));
    error.status = res.status;
    throw error;
  }
  return res.status === 204 ? null : res.json();
}
