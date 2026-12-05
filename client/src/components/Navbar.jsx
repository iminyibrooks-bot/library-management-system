import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { clearToken, getUser } from '../auth.js';

export default function Navbar() {
  const { count } = useReadingList();
  const navigate = useNavigate();
  useLocation(); // re-render on navigation so the login state stays fresh
  const user = getUser();

  function handleLogout() {
    clearToken();
    navigate('/login');
  }

  return (
    <header className="site-header">
      <nav className="nav" aria-label="Main">
        <Link to="/" className="nav__brand">
          Community Library
        </Link>

        <div className="nav__links">
          <NavLink to="/" end>
            Catalog
          </NavLink>
          <NavLink to="/reading-list">
            Reading list{' '}
            <span className="nav__count" aria-label={`${count} books`}>
              {count}
            </span>
          </NavLink>
          <NavLink to="/my-requests">My requests</NavLink>
          <NavLink to="/book-space">Book a space</NavLink>
          {user?.role === 'LIBRARIAN' && (
            <NavLink to="/admin/borrow-requests" className="nav__admin">
              Admin
            </NavLink>
          )}
        </div>

        <div className="nav__account">
          {user ? (
            <>
              <span className="nav__user">{user.email}</span>
              <button type="button" className="button-link" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
