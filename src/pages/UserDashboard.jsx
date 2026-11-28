import { useCallback, useState } from 'react';
import { api } from '../api.js';
import { useLiveData } from '../hooks.js';
import Layout from '../components/Layout.jsx';
import CityMap from '../components/CityMap.jsx';
import { Badge, FillBar, Stat, Table } from '../components/Widgets.jsx';

const TABS = ['Nearby bins', 'Report an issue'];

export default function UserDashboard({ user, onLogout }) {
  const [tab, setTab] = useState('Nearby bins');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ binId: '', message: '' });
  const load = useCallback(async () => {
    const [bins, reports] = await Promise.all([api('/bins'), api('/reports/mine')]);
    return { bins, reports };
  }, []);
  const live = useLiveData(load);
  const d = live.data;

  async function submit(e) {
    e.preventDefault();
    const body = { binId: Number(form.binId), message: form.message };
    if (await live.run(() => api('/reports', { method: 'POST', body }), 'Report sent to the municipality')) {
      setForm({ binId: '', message: '' });
    }
  }

  let content = <p className="empty">Loading…</p>;
  if (d) {
    const shown = d.bins.filter((b) => b.location.toLowerCase().includes(search.toLowerCase()));
    content = tab === 'Nearby bins' ? (
      <>
        <div className="stats">
          <Stat label="Bins in the city" value={d.bins.length} />
          <Stat label="Space available (below 50%)" value={d.bins.filter((b) => b.fillLevel < 50).length} />
          <Stat label="Full (80%+)" value={d.bins.filter((b) => b.fillLevel >= 80).length} tone="critical" />
        </div>
        <div className="card"><h2>City map</h2><CityMap bins={d.bins} /></div>
        <input className="search" placeholder="Search by location" value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <div className="task-grid">
          {shown.map((b) => (
            <article className="card" key={b.binId}>
              <h3>#{b.binId} {b.location}</h3>
              <FillBar value={b.fillLevel} />
              <button onClick={() => { setForm({ ...form, binId: String(b.binId) }); setTab('Report an issue'); }}>
                Report
              </button>
            </article>
          ))}
        </div>
      </>
    ) : (
      <>
        <form className="card row" onSubmit={submit}>
          <label>Bin
            <select value={form.binId} onChange={(e) => setForm({ ...form, binId: e.target.value })} required>
              <option value="">Choose a bin</option>
              {d.bins.map((b) => <option key={b.binId} value={b.binId}>{b.location}</option>)}
            </select>
          </label>
          <label className="grow">What is wrong?
            <input value={form.message} maxLength="500" required
              onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </label>
          <button className="primary">Send report</button>
        </form>
        <div className="card">
          <h2>My reports</h2>
          <Table head={['Bin', 'Message', 'Status', 'Sent']} rows={d.reports.map((r) => (
            <tr key={r.reportId}>
              <td>{d.bins.find((b) => b.binId === r.binId)?.location || `Bin #${r.binId}`}</td>
              <td>{r.message}</td>
              <td><Badge value={r.status} /></td>
              <td>{new Date(r.createdAt).toLocaleString()}</td>
            </tr>
          ))} />
        </div>
      </>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout} title={tab} tabs={TABS} tab={tab} onTab={setTab} live={live}>
      {content}
    </Layout>
  );
}
