import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  return (
    <section className="card empty-state not-found">
      <p className="big-code">404</p>
      <h1>Page not found</h1>
      <p className="muted">The page you are looking for does not exist.</p>
      <Link to={user ? '/employees' : '/login'} className="btn btn-primary">
        {user ? 'Go to employees' : 'Go to login'}
      </Link>
    </section>
  );
}
