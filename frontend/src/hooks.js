import { useEffect, useState, useCallback, useRef } from 'react';
import { api } from './api/client.js';

/** Fetches a GET endpoint; refetches when path/params change. */
export function useFetch(path, params) {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null });
  const key = JSON.stringify([path, params]);
  const seq = useRef(0);
  const load = useCallback(() => {
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path, { params })
      .then(({ data, meta }) => id === seq.current && setState({ data, meta, loading: false, error: null }))
      .catch((e) => id === seq.current && setState({ data: null, meta: null, loading: false, error: e.message }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    load();
    window.addEventListener('findit:demo-change', load);
    return () => window.removeEventListener('findit:demo-change', load);
  }, [load]);
  return { ...state, reload: load };
}

export const useMeta = () => useFetch('/meta').data;
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
