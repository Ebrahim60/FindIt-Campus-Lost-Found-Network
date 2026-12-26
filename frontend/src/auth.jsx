
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, tokenStore, setUnauthorizedHandler, isDemoMode } from './api/client.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [demoRole, setRole] = useState(() => {
    try { return localStorage.getItem('findit_demo_role') === 'admin' ? 'admin' : 'student'; } catch { return 'student'; }
  });
  const [user, setUser] = useState(() => {
    if (!isDemoMode) return null;
    const role = (() => { try { return localStorage.getItem('findit_demo_role') === 'admin' ? 'admin' : 'student'; } catch { return 'student'; } })();
    return role === 'admin'
      ? {userId:99,fullName:'FindIt Administrator',email:'admin@campus.edu',studentId:'ADMIN',role:'admin'}
      : {userId:1,fullName:'Ayesha Rahman',email:'ayesha@campus.edu',studentId:'VU-2301',role:'student'};
  });
  const [loading, setLoading] = useState(!isDemoMode && !!tokenStore.get());

  const logout = useCallback(() => { tokenStore.clear(); setUser(null); }, []);
  const switchDemoRole = useCallback(async (role) => {
    if (!isDemoMode) return;
    const { setDemoRole } = await import('./demo/adapter.js');
    setDemoRole(role);
    setRole(role);
    window.dispatchEvent(new Event('findit:demo-change'));
    setUser(role === 'admin'
      ? {userId:99,fullName:'FindIt Administrator',email:'admin@campus.edu',studentId:'ADMIN',role:'admin'}
      : {userId:1,fullName:'Ayesha Rahman',email:'ayesha@campus.edu',studentId:'VU-2301',role:'student'});
  }, []);
  const resetDemo = useCallback(async () => {
    if (!isDemoMode) return;
    const { resetDemoData } = await import('./demo/adapter.js');
    resetDemoData();
    window.location.reload();
  }, []);

  useEffect(() => { setUnauthorizedHandler(logout); }, [logout]);
  useEffect(() => {
    if (isDemoMode || !tokenStore.get()) return;
    api('/auth/me').then(({ data }) => setUser(data.user)).catch(() => tokenStore.clear()).finally(() => setLoading(false));
  }, []);

  const authenticate = async (path, body) => {
    const { data } = await api(path, { method: 'POST', body });
    tokenStore.set(data.token); setUser(data.user);
  };
  return (
    <AuthCtx.Provider value={{ user, loading, logout, login: (b) => authenticate('/auth/login', b), register: (b) => authenticate('/auth/register', b), demoRole, switchDemoRole, resetDemo, isDemo: isDemoMode }}>
      {children}
    </AuthCtx.Provider>
  );
}
