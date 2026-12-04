import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearSession, getStoredUser, getToken, saveSession } from '../utils/session';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const toast = useToast();
  // Restored from localStorage so the session survives a page refresh.
  const [user, setUser] = useState(() => (getToken() ? getStoredUser() : null));

  const login = useCallback((token, userInfo) => {
    saveSession(token, userInfo);
    setUser(userInfo);
  }, []);

  const logout = useCallback(
    (message) => {
      clearSession();
      setUser(null);
      // replace: the protected page is swapped out of history, and the
      // ProtectedRoute guard blocks it anyway if the user presses Back.
      navigate('/login', { replace: true });
      if (message) toast.info(message);
    },
    [navigate, toast]
  );

  // The Axios interceptor fires this on any 401 from a protected endpoint.
  useEffect(() => {
    const onUnauthorized = (e) => {
      clearSession();
      setUser(null);
      navigate('/login', { replace: true, state: { from: window.location.pathname } });
      toast.error(e.detail || 'Your session has expired. Please log in again.');
    };
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, [navigate, toast]);

  // Keep tabs in sync: logging out in one tab logs out the others.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'token' && !e.newValue) {
        setUser(null);
        navigate('/login', { replace: true });
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [navigate]);

  const value = useMemo(() => ({ user, isAuthenticated: !!user && !!getToken(), login, logout }), [user, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
