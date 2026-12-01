import { useState } from 'react';

const SPACES = [
  'Study Room A',
  'Study Room B',
  'Quiet Reading Hall',
  'Computer Lab',
  'Meeting Room',
];

const today = () => new Date().toISOString().slice(0, 10);

export default function SpaceBookingPage() {
  const [space, setSpace] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  function handleSubmit(e) {
    e.preventDefault();
    setConfirmation(null);

    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }

    setError('');
    setConfirmation({ space, date, startTime, endTime });
    setSpace('');
    setDate('');
    setStartTime('');
    setEndTime('');
  }

  return (
    <main className="page">
      <h1>Book a space</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Space
          <select value={space} onChange={(e) => setSpace(e.target.value)} required>
            <option value="" disabled>
              Select a space
            </option>
            {SPACES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input
            type="date"
            value={date}
            min={today()}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>
        <label>
          Start time
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
        </label>
        <label>
          End time
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />
        </label>
        {error && <p className="state state--error">{error}</p>}
        <button type="submit">Request booking</button>
      </form>

      {confirmation && (
        <p className="state">
          Request submitted: {confirmation.space} on {confirmation.date},{' '}
          {confirmation.startTime} to {confirmation.endTime}.
        </p>
      )}
    </main>
  );
}
