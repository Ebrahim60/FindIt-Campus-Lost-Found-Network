
const TOKEN_KEY = 'findit_token';
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
export const isDemoMode = DEMO_MODE;
export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (t) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};
export class ApiError extends Error {
  constructor(message, status, details) { super(message); this.status = status; this.details = details || {}; }
}
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };
export async function api(path, { method = 'GET', body, params } = {}) {
  if (DEMO_MODE) {
    try {
      const { demoApi } = await import('../demo/adapter.js');
      return await demoApi(path, { method, body, params });
    } catch (e) {
      throw new ApiError(e.message || 'Demo request failed.', 400);
    }
  }
  const qs = params ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString() : '';
  let res;
  try {
    res = await fetch(`/api${path}${qs}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(tokenStore.get() ? { Authorization: `Bearer ${tokenStore.get()}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && tokenStore.get()) onUnauthorized();
    throw new ApiError(json?.message || `Request failed (${res.status}).`, res.status, json?.errors);
  }
  return { data: json?.data, meta: json?.meta };
}
