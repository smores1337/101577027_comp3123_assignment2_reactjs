import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={user ? '/employees' : '/login'} className="brand" onClick={close}>
          <span className="brand-mark" aria-hidden="true">EM</span>
          <span>Employee Manager</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((o) => !o)}
        >
          ☰
        </button>

        <nav id="main-nav" className={`nav-links ${open ? 'open' : ''}`} aria-label="Main">
          {user ? (
            <>
              <NavLink to="/employees" end onClick={close}>Employees</NavLink>
              <NavLink to="/employees/add" onClick={close}>Add Employee</NavLink>
              <span className="nav-user" title={user.email}>Signed in as <strong>{user.username}</strong></span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  close();
                  logout('You have been logged out.');
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Log in</NavLink>
              <NavLink to="/signup" onClick={close} className="btn btn-primary btn-sm">Sign up</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
