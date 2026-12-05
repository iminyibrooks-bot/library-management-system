import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../api.js';
import { errorMessage, getToken } from '../auth.js';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { list, removeBook, clearList } = useReadingList();
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit() {
    const token = getToken();
    if (!token) {
      navigate('/login', { state: { from: '/reading-list' } });
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/borrow-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookIds: list.map((b) => b.id) }),
      });
      if (!res.ok) {
        setError(await errorMessage(res));
        return;
      }
      clearList();
      setDone(true);
    } catch {
      setError('Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <h1>My reading list</h1>
      <p className="page-intro">
        Books you want to borrow. Submit the list as one borrow request, and a
        librarian will approve it.
      </p>
      {done && (
        <p className="state state--success">
          Borrow request sent. Track it on <Link to="/my-requests">My requests</Link>.
        </p>
      )}
      {list.length === 0 && !done && (
        <p className="state">
          Your list is empty. Add books from the <Link to="/">catalog</Link>.
        </p>
      )}
      {list.length > 0 && (
        <ul className="list">
          {list.map((b) => (
            <li key={b.id} className="list__item">
              <div>
                <Link to={`/books/${b.id}`} className="list__title">
                  {b.title}
                </Link>
                <span className="cell-note">{b.author}</span>
              </div>
              <button type="button" className="button-secondary" onClick={() => removeBook(b.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="state state--error">{error}</p>}
      {list.length > 0 && (
        <div className="button-row">
          <button type="button" className="button-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Sending...' : 'Submit borrow request'}
          </button>
          <button type="button" className="button-secondary" onClick={clearList}>
            Clear list
          </button>
        </div>
      )}
    </main>
  );
}
