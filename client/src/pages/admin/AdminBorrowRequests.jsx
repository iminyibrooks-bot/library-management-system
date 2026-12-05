import { useState } from 'react';
import AdminNav from '../../components/AdminNav.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { apiFetch } from '../../api.js';
import { useApi } from '../../useApi.js';

const FILTERS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'On loan' },
  { value: 'RETURNED', label: 'Returned' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: '', label: 'All' },
];

// The changes the API allows from each status.
const ACTIONS = {
  PENDING: [
    { status: 'APPROVED', label: 'Approve', className: 'button-primary' },
    { status: 'REJECTED', label: 'Reject', className: 'button-secondary' },
  ],
  APPROVED: [
    { status: 'RETURNED', label: 'Mark returned', className: 'button-primary' },
  ],
  REJECTED: [],
  RETURNED: [],
};

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '–');

export default function AdminBorrowRequests() {
  const [status, setStatus] = useState('PENDING');
  const { data, error, loading, setData } = useApi(
    status ? `/borrow-requests?status=${status}` : '/borrow-requests',
  );
  // request id -> 'saving' or an error message
  const [rowState, setRowState] = useState({});

  async function changeStatus(request, nextStatus) {
    setRowState((s) => ({ ...s, [request.id]: 'saving' }));
    try {
      const updated = await apiFetch(`/borrow-requests/${request.id}`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      setData((rows) => rows.map((r) => (r.id === updated.id ? updated : r)));
      setRowState((s) => ({ ...s, [request.id]: undefined }));
    } catch (err) {
      setRowState((s) => ({ ...s, [request.id]: err.message }));
    }
  }

  return (
    <main className="page page--wide">
      <AdminNav />
      <div className="page-header">
        <h1>Borrow requests</h1>
        <label className="field field--inline">
          Show
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="state state--error">{error}</p>}
      {loading && !data && <p className="state">Loading requests...</p>}
      {data?.length === 0 && !loading && (
        <p className="state">No requests with this status.</p>
      )}

      {data?.length > 0 && (
        <div className={`table-wrap${loading ? ' is-loading' : ''}`}>
          <table className="table">
            <thead>
              <tr>
                <th>Patron</th>
                <th>Book</th>
                <th>Requested</th>
                <th>Status</th>
                <th>Due</th>
                <th className="numeric">Fine</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {data.map((r) => {
                const state = rowState[r.id];
                return (
                  <tr key={r.id}>
                    <td>
                      {r.user.name}
                      <span className="cell-note">{r.user.email}</span>
                    </td>
                    <td>
                      {r.book.title}
                      <span className="cell-note">{r.book.author}</span>
                    </td>
                    <td>{formatDate(r.requestedAt)}</td>
                    <td>
                      <StatusBadge status={r.status} dueDate={r.dueDate} />
                    </td>
                    <td>
                      {r.status === 'RETURNED'
                        ? `Returned ${formatDate(r.returnedAt)}`
                        : formatDate(r.dueDate)}
                    </td>
                    <td className="numeric">
                      {r.fineAmount > 0 ? r.fineAmount.toFixed(2) : '–'}
                    </td>
                    <td className="actions">
                      {ACTIONS[r.status].map((action) => (
                        <button
                          key={action.status}
                          type="button"
                          className={action.className}
                          disabled={state === 'saving'}
                          onClick={() => changeStatus(r, action.status)}
                        >
                          {action.label}
                        </button>
                      ))}
                      {state && state !== 'saving' && (
                        <span className="cell-note cell-note--error">{state}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
