import { useEffect, useState } from 'react';
import { API_URL } from '../api.js';
import { getToken } from '../auth.js';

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

  const date = (d) => (d ? new Date(d).toLocaleDateString() : '-');

  return (
    <main className="page">
      <h1>My borrow requests</h1>
      {status === 'loading' && <p className="state">Loading...</p>}
      {status === 'error' && <p className="state state--error">Could not load requests.</p>}
      {status === 'ready' && requests.length === 0 && <p className="state">No requests yet.</p>}
      {status === 'ready' && requests.length > 0 && (
        <table>
          <thead>
            <tr><th>Book</th><th>Status</th><th>Due</th><th>Fine</th></tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>{r.book.title}</td>
                <td>{r.status}</td>
                <td>{date(r.dueDate)}</td>
                <td>{r.fineAmount.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
