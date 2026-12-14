import { useCallback, useEffect, useState } from 'react';

// Loads data from the API and tracks loading / error state.
//
//   const { data, error, loading, reload, setData } = useApi(() => getTask(id), [id]);
//
// - `deps`: when any value in this list changes, the request runs again.
// - `reload()`: runs the request again (used by Retry buttons).
// - `setData()`: updates the loaded data locally, e.g. after changing a task's status.
//
// The result remembers which request it belongs to (`key`), so `loading` is simply
// "the latest result is not for the latest request".
export default function useApi(fetcher, deps) {
  const [reloadCount, setReloadCount] = useState(0);
  const requestKey = JSON.stringify([...deps, reloadCount]);
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let ignore = false; // ignore responses that arrive after a newer request started
    fetcher().then(
      (data) => !ignore && setResult({ key: requestKey, data, error: null }),
      (error) => !ignore && setResult({ key: requestKey, data: null, error })
    );
    return () => {
      ignore = true;
    };
    // `requestKey` already represents `deps`, so `fetcher` itself is not listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const setData = useCallback(
    (update) =>
      setResult((current) => ({
        ...current,
        data: typeof update === 'function' ? update(current.data) : update,
      })),
    []
  );

  return {
    data: result.data,
    error: result.error,
    loading: result.key !== requestKey,
    reload,
    setData,
  };
}
