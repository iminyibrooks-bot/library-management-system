import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../api.js';
import { getToken } from '../auth.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function MyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    fetch(`${API_URL}/borrow-requests/mine`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('failed');
        return res.json();
      })
      .then((json) => {
        setRequests(json);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const date = (d) => (d ? new Date(d).toLocaleDateString() : '–');

  return (
    <main className="page">
      <h1>My borrow requests</h1>
      <p className="page-intro">
        Loans last 14 days from approval. Late returns are fined per day late.
      </p>
      {status === 'loading' && <p className="state">Loading...</p>}
      {status === 'error' && <p className="state state--error">Could not load requests.</p>}
      {status === 'ready' && requests.length === 0 && (
        <p className="state">
          No requests yet. Add books to your <Link to="/reading-list">reading list</Link>{' '}
          and submit it.
        </p>
      )}
      {status === 'ready' && requests.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Requested</th>
                <th>Status</th>
                <th>Due</th>
                <th className="numeric">Fine</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link to={`/books/${r.book.id}`}>{r.book.title}</Link>
                    <span className="cell-note">{r.book.author}</span>
                  </td>
                  <td>{date(r.requestedAt)}</td>
                  <td>
                    <StatusBadge status={r.status} dueDate={r.dueDate} />
                  </td>
                  <td>
                    {r.status === 'RETURNED' ? `Returned ${date(r.returnedAt)}` : date(r.dueDate)}
                  </td>
                  <td className="numeric">{r.fineAmount.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
