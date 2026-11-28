import { useCallback, useEffect, useState } from 'react';

/** Loads data, refreshes it every few seconds, and reports errors and action results. */
export function useLiveData(loader, interval = 5000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setData(await loader());
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [loader]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, interval);
    return () => clearInterval(timer);
  }, [refresh, interval]);

  const run = async (action, success) => {
    try {
      await action();
      setNotice({ ok: true, text: success });
      await refresh();
      return true;
    } catch (e) {
      setNotice({ ok: false, text: e.message });
      return false;
    }
  };

  return { data, error, notice, clearNotice: () => setNotice(null), run };
}
