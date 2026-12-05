import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { API_URL } from '../api.js';
import { errorMessage, setToken } from '../auth.js';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError(await errorMessage(res));
        return;
      }
      const { access_token } = await res.json();
      setToken(access_token);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch {
      setError('Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page page--narrow">
      <h1>Log in</h1>
      <form className="card form" onSubmit={handleSubmit}>
        {location.state?.registered && (
          <p className="state state--success">Account created. Please log in.</p>
        )}
        {location.state?.from && !location.state?.registered && (
          <p className="state">Log in to continue.</p>
        )}
        <label className="field">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="state state--error">{error}</p>}
        <button type="submit" className="button-primary" disabled={loading}>
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>
      <p className="form-footer">
        No account? <Link to="/register">Register</Link>
      </p>
    </main>
  );
}
