import { useEffect, useState } from 'react';
import { API_URL } from '../api.js';
import { errorMessage, getToken } from '../auth.js';

const today = () => new Date().toISOString().slice(0, 10);

export default function SpaceBookingPage() {
  const [spaces, setSpaces] = useState([]);
  const [spaceId, setSpaceId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/bookings/spaces`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then(setSpaces)
      .catch(() => setError('Could not load spaces.'));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setConfirmation('');
    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          spaceId: Number(spaceId),
          startTime: new Date(`${date}T${startTime}`).toISOString(),
          endTime: new Date(`${date}T${endTime}`).toISOString(),
        }),
      });
      if (!res.ok) {
        setError(await errorMessage(res));
        return;
      }
      setConfirmation('Booking confirmed!');
      setSpaceId('');
      setDate('');
      setStartTime('');
      setEndTime('');
    } catch {
      setError('Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page page--narrow">
      <h1>Book a space</h1>
      <p className="page-intro">
        Reserve a study room, the reading hall, the computer lab or the meeting
        room. A space can't be booked twice for the same time.
      </p>
      <form className="card form" onSubmit={handleSubmit}>
        <label className="field">
          Space
          <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} required>
            <option value="" disabled>Select a space</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>{s.name} (up to {s.capacity} people)</option>
            ))}
          </select>
        </label>
        <label className="field">
          Date
          <input type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <div className="field-row">
          <label className="field">
            Start time
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
          </label>
          <label className="field">
            End time
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
          </label>
        </div>
        {error && <p className="state state--error">{error}</p>}
        {confirmation && <p className="state state--success">{confirmation}</p>}
        <button type="submit" className="button-primary" disabled={loading}>
          {loading ? 'Booking...' : 'Book space'}
        </button>
      </form>
    </main>
  );
}
