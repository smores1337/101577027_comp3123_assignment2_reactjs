import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getToken } from '../utils/session';

// Only for logged-in users; everyone else is sent to /login.
export function ProtectedRoute() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user || !getToken()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

// Login/Signup: a logged-in user is sent to the employee list.
export function PublicOnlyRoute() {
  const { user } = useAuth();
  if (user && getToken()) return <Navigate to="/employees" replace />;
  return <Outlet />;
}
