import { useState } from 'react';
import AdminNav from '../../components/AdminNav.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useApi } from '../../useApi.js';

const formatDay = (d) =>
  new Date(d).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
const formatTime = (d) =>
  new Date(d).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

export default function AdminBookings() {
  const { data, error, loading } = useApi('/bookings');
  const [spaceId, setSpaceId] = useState('');
  const [upcomingOnly, setUpcomingOnly] = useState(true);

  const spaces = data
    ? [...new Map(data.map((b) => [b.space.id, b.space])).values()].sort((a, b) =>
        a.name.localeCompare(b.name),
      )
    : [];
  const now = new Date();
  const rows = (data ?? []).filter(
    (b) =>
      (!spaceId || String(b.space.id) === spaceId) &&
      (!upcomingOnly || new Date(b.endTime) >= now),
  );

  return (
    <main className="page page--wide">
      <AdminNav />
      <div className="page-header">
        <h1>Space bookings</h1>
        <div className="filters filters--compact">
          <label className="field field--inline">
            Space
            <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)}>
              <option value="">All spaces</option>
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={upcomingOnly}
              onChange={(e) => setUpcomingOnly(e.target.checked)}
            />
            Upcoming only
          </label>
        </div>
      </div>

      {error && <p className="state state--error">{error}</p>}
      {loading && !data && <p className="state">Loading bookings...</p>}
      {data && rows.length === 0 && <p className="state">No bookings to show.</p>}

      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Space</th>
                <th>Booked by</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td>{formatDay(b.startTime)}</td>
                  <td>
                    {formatTime(b.startTime)} – {formatTime(b.endTime)}
                  </td>
                  <td>
                    {b.space.name}
                    <span className="cell-note">Up to {b.space.capacity} people</span>
                  </td>
                  <td>
                    {b.user.name}
                    <span className="cell-note">{b.user.email}</span>
                  </td>
                  <td>
                    <StatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
