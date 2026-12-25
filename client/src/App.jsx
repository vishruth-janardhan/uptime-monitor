import { useState } from 'react';
import Dashboard from './Dashboard.jsx';
export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault(); // stop the page from reloading
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
  }

  if (token) return <Dashboard token={token} onLogout={logout} />; {
    return (
      <main className="card">
        <h1>You are logged in</h1>
        <p>The dashboard comes in the next step.</p>
        <button onClick={logout}>Log out</button>
      </main>
    );
  }

  return (
    <main className="card">
      <h1>Uptime Monitor</h1>
      <p>Know when your website goes down.</p>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
        </button>
      </form>
      <button className="link" onClick={() => { setIsRegister(!isRegister); setError(''); }}>
        {isRegister ? 'I already have an account' : 'Create a new account'}
      </button>
    </main>
  );
}