import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { clearToken, getToken } from '../auth.js';

export default function Navbar() {
  const { count } = useReadingList();
  const navigate = useNavigate();
  useLocation(); // re-render on navigation so the login state stays fresh
  const loggedIn = Boolean(getToken());

  function handleLogout() {
    clearToken();
    navigate('/login');
  }

  return (
    <nav style={{ display: 'flex', gap: '1rem', padding: '0.75rem 1rem' }}>
      <Link to="/">Library</Link>
      <Link to="/book-space">Book a space</Link>
      <Link to="/reading-list">Reading list</Link>
      <Link to="/my-requests">My requests</Link>
      <span style={{ marginLeft: 'auto' }}>Reading list: {count}</span>
      {loggedIn ? (
        <button onClick={handleLogout}>Logout</button>
      ) : (
        <>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </>
      )}
    </nav>
  );
}
