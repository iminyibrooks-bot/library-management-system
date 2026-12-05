import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from './api.js';

// Loads `path` with GET. Each result remembers which request it belongs to,
// so `loading` is worked out during render instead of being set inside the
// effect. The previous data is kept while a reload runs, so tables don't
// flash empty. Pass null as the path to skip loading.
export function useApi(path) {
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({ key: null });
  const key = path === null ? null : `${path}#${reloadCount}`;

  useEffect(() => {
    if (key === null) return undefined;
    const controller = new AbortController();
    apiFetch(path, { signal: controller.signal })
      .then((data) => setResult({ key, data }))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setResult({ key, error: err.message, status: err.status });
        }
      });
    return () => controller.abort();
  }, [key, path]);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);
  const loading = key !== null && result.key !== key;

  return {
    data: result.data,
    error: loading ? null : result.error,
    // HTTP status of the error, e.g. 404, so pages can show "not found".
    errorStatus: loading ? undefined : result.status,
    loading,
    reload,
    // Replace the loaded data after a change, without another request.
    setData: (update) =>
      setResult((current) => ({ ...current, data: update(current.data) })),
  };
}
