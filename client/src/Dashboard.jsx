import { useEffect, useState } from 'react';

export default function Dashboard({ token, onLogout }) {
  const [monitors, setMonitors] = useState(null); // null means still loading
  const [url, setUrl] = useState('');
  const [error, setError] = useState(''); // add and delete errors
  const [loadError, setLoadError] = useState(''); // list loading errors
  const [reload, setReload] = useState(0);

  // Talk to the backend with the login token
  async function call(path, options = {}) {
    const res = await fetch(`/api/monitors${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) onLogout();
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Cannot reach the server');
    return data;
  }

  // Load the list now, then every 30 seconds
  useEffect(() => {
    const load = () =>
      call('')
        .then((data) => {
          setMonitors(data);
          setLoadError(''); // loading works again, so remove the old error
        })
        .catch((err) => setLoadError(err.message));
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [reload]);

  async function change(path, options) {
    setError('');
    try {
      await call(path, options);
      setReload((n) => n + 1);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function addUrl(e) {
    e.preventDefault();
    if (await change('', { method: 'POST', body: JSON.stringify({ url }) })) setUrl('');
  }

  return (
    <main className="dashboard">
      <header>
        <h1>Uptime Monitor</h1>
        <button onClick={onLogout}>Log out</button>
      </header>

      <form className="add" onSubmit={addUrl}>
        <input type="url" aria-label="Website URL" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} required />
        <button>Add URL</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {loadError && <p className="error" role="alert">{loadError}</p>}
      {!monitors && !loadError && <p>Loading…</p>}
      {monitors?.length === 0 && <p>No URLs yet. Add one above.</p>}

      {monitors?.map((m) => (
        <section key={m._id} className={`monitor ${m.status}`}>
          <header>
            <strong>{m.url}</strong>
            <span className="status">{m.status}</span>
          </header>
          <p>Uptime: {m.uptime ?? '-'}% | Response: {m.lastResponseTime ?? '-'} ms</p>
          <p>Last checked: {m.lastCheckedAt ? new Date(m.lastCheckedAt).toLocaleString() : 'not yet'}</p>

          <div className="bars" aria-label="Last 20 checks">
            {m.history.map((h) => (
              <i key={h.checkedAt} className={h.ok ? 'ok' : 'bad'} title={`${new Date(h.checkedAt).toLocaleTimeString()} ${h.ok ? 'OK' : 'Failed'}`} />
            ))}
          </div>

          {m.incidents.length > 0 && (
            <details>
              <summary>Downtime incidents ({m.incidents.length})</summary>
              {m.incidents.map((i) => (
                <p key={i.startedAt}>
                  {new Date(i.startedAt).toLocaleString()} to {i.endedAt ? new Date(i.endedAt).toLocaleString() : 'still down'}
                </p>
              ))}
            </details>
          )}

          <button className="delete" onClick={() => window.confirm(`Delete ${m.url}?`) && change(`/${m._id}`, { method: 'DELETE' })}>
            Delete
          </button>
        </section>
      ))}
    </main>
  );
}