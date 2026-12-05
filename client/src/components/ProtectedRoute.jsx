import { Link, Navigate, useLocation } from 'react-router-dom';
import { getUser } from '../auth.js';

// Sends visitors who aren't logged in (or whose token has expired) to /login.
// With role="LIBRARIAN" it also keeps patrons out of the admin pages.
export default function ProtectedRoute({ children, role }) {
  const location = useLocation();
  const user = getUser();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (role && user.role !== role) {
    return (
      <main className="page">
        <h1>Librarians only</h1>
        <p className="state">
          This page is for library staff. <Link to="/">Back to the catalog</Link>
        </p>
      </main>
    );
  }

  return children;
}
