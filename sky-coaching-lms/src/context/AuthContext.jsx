// Simulated login for the demo. Credentials are checked in the browser only —
// this is NOT production authentication or security.
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useData } from './DataContext';

const SESSION_KEY = 'sky-lms-session';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { settings } = useData();
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  });

  const login = useCallback(
    (email, password) => {
      const admin = settings.admin;
      const ok = email.trim().toLowerCase() === admin.email.toLowerCase() && password === admin.password;
      if (ok) {
        const s = { email: admin.email, at: new Date().toISOString() };
        localStorage.setItem(SESSION_KEY, JSON.stringify(s));
        setSession(s);
      }
      return ok;
    },
    [settings.admin],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  const value = useMemo(() => ({ isAuthenticated: Boolean(session), user: settings.admin, login, logout }), [session, settings.admin, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
