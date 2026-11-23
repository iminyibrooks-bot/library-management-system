export const API_URL = import.meta.env.VITE_API_URL;

// accepts a bare array or a { data: [...] } wrapper
export const toList = (json) =>
  Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
