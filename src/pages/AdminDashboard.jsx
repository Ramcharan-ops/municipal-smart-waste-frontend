import { useCallback, useState } from 'react'; 
import { api } from '../api.js';
import { useLiveData } from '../hooks.js';
import Layout from '../components/Layout.jsx';
import CityMap from '../components/CityMap.jsx';
import { Badge, FillBar, Stat, Table } from '../components/Widgets.jsx';

const TABS = ['Overview', 'Bins', 'Pickups', 'Routes', 'Users', 'Reports'];

export default function AdminDashboard({ user, onLogout }) {
  const [tab, setTab] = useState('Overview');
  const load = useCallback(async () => {
    // Each service is loaded separately so one outage does not blank the whole page.
    const paths = ['/bins', '/bins/stats', '/collections', '/routes', '/auth/users', '/reports'];
    const results = await Promise.allSettled(paths.map((p) => api(p)));
    if (results.every((r) => r.status === 'rejected')) throw results[0].reason;
    const [bins, stats, tasks, routes, users, reports] = results.map((r) => r.value);
    return {
      bins: bins || [], stats: stats || {}, tasks: tasks || [], routes: routes || [],
      users: users || [], reports: reports || [],
      down: paths.filter((_, i) => results[i].status === 'rejected'),
    };
  }, []);
  const live = useLiveData(load);
  const d = live.data;

  return (
    <Layout user={user} onLogout={onLogout} title={`Admin · ${tab}`} tabs={TABS} tab={tab} onTab={setTab} live={live}>
      {!d ? <p className="empty">Loading…</p> : (
        <>
          {d.down.length > 0 && <div className="alert bad">Unavailable right now: {d.down.join(', ')}</div>}
          {tab === 'Overview' && <Overview d={d} />}
          {tab === 'Bins' && <Bins d={d} run={live.run} />}
          {tab === 'Pickups' && <Pickups d={d} run={live.run} />}
          {tab === 'Routes' && <Routes d={d} run={live.run} />}
          {tab === 'Users' && <Users d={d} run={live.run} />}
          {tab === 'Reports' && <Reports d={d} run={live.run} />}
        </>
      )}
    </Layout>
  );
}

const driversOf = (d) => d.users.filter((u) => u.role === 'DRIVER');
const nameOf = (d, id) => d.users.find((u) => u.id === id)?.fullName || (id ? `Driver #${id}` : '—');
const binName = (d, id) => d.bins.find((b) => b.binId === id)?.location || `Bin #${id}`;

function Overview({ d }) {
  return (
    <>
      <div className="stats">
        <Stat label="Total bins" value={d.stats.total ?? '–'} />
        <Stat label="Critical (80%+)" value={d.stats.critical ?? '–'} tone="critical" />
        <Stat label="Average fill" value={d.stats.averageFill != null ? `${d.stats.averageFill}%` : '–'} tone="warning" />
        <Stat label="Open pickups" value={d.tasks.filter((t) => t.status !== 'COMPLETED').length} />
        <Stat label="Active routes" value={d.routes.filter((r) => r.routeStatus !== 'COMPLETED').length} />
      </div>
      <div className="card"><h2>City map</h2><CityMap bins={d.bins} /></div>
    </>
  );
}

function Bins({ d, run }) {
  const blank = { location: '', latitude: '', longitude: '' };
  const [form, setForm] = useState(blank);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function add(e) {
    e.preventDefault();
    const body = { location: form.location, latitude: Number(form.latitude), longitude: Number(form.longitude) };
    if (await run(() => api('/bins', { method: 'POST', body }), 'Bin added')) setForm(blank);
  }

  return (
    <>
      <form className="card row" onSubmit={add}>
        <label>Location<input value={form.location} onChange={set('location')} required /></label>
        <label>Latitude<input type="number" step="any" min="-90" max="90" value={form.latitude} onChange={set('latitude')} required /></label>
        <label>Longitude<input type="number" step="any" min="-180" max="180" value={form.longitude} onChange={set('longitude')} required /></label>
        <button className="primary">Add bin</button>
      </form>
      <div className="card">
        <h2>Bins</h2>
        <p className="hint">Drag a slider to simulate a sensor reading. At 80% a pickup task is created automatically.</p>
        <Table head={['ID', 'Location', 'Fill level', 'Simulate', 'Updated', '']} rows={d.bins.map((b) => (
          <tr key={b.binId}>
            <td>{b.binId}</td>
            <td>{b.location}</td>
            <td><FillBar value={b.fillLevel} /></td>
            <td><Slider bin={b} run={run} /></td>
            <td>{new Date(b.lastUpdated).toLocaleString()}</td>
            <td>
              <button className="danger" onClick={() => window.confirm(`Delete ${b.location}?`)
                && run(() => api(`/bins/${b.binId}`, { method: 'DELETE' }), 'Bin deleted')}>Delete</button>
            </td>
          </tr>
        ))} />
      </div>
    </>
  );
}

function Slider({ bin, run }) {
  const [value, setValue] = useState(null);
  const commit = () => {
    if (value === null) return;
    run(() => api(`/bins/${bin.binId}/fill`, { method: 'PUT', body: { fillLevel: value } }),
      `Bin ${bin.binId} set to ${value}%`).then(() => setValue(null));
  };
  return (
    <input type="range" min="0" max="100" aria-label={`Fill level of bin ${bin.binId}`}
      value={value ?? bin.fillLevel} onChange={(e) => setValue(Number(e.target.value))}
      onPointerUp={commit} onKeyUp={commit} />
  );
}

function Pickups({ d, run }) {
  const [binId, setBinId] = useState('');
  const schedule = (e) => {
    e.preventDefault();
    run(() => api('/collections', { method: 'POST', body: { binId: Number(binId) } }), 'Pickup scheduled');
  };
  return (
    <>
      <form className="card row" onSubmit={schedule}>
        <label>Bin
          <select value={binId} onChange={(e) => setBinId(e.target.value)} required>
            <option value="">Choose a bin</option>
            {d.bins.map((b) => <option key={b.binId} value={b.binId}>{b.location} ({b.fillLevel}%)</option>)}
          </select>
        </label>
        <button className="primary">Schedule pickup</button>
      </form>
      <div className="card">
        <h2>Collection tasks</h2>
        <Table head={['ID', 'Bin', 'Status', 'Driver', 'Created']} rows={d.tasks.map((t) => (
          <tr key={t.collectionId}>
            <td>{t.collectionId}</td>
            <td>{binName(d, t.binId)}</td>
            <td><Badge value={t.status} /></td>
            <td>
              {t.status === 'PENDING' || t.status === 'ASSIGNED' ? (
                <select value={t.driverId || ''} aria-label="Assign driver" onChange={(e) => e.target.value
                  && run(() => api(`/collections/${t.collectionId}/assign`,
                    { method: 'PUT', body: { driverId: Number(e.target.value) } }), 'Driver assigned')}>
                  <option value="">Assign driver</option>
                  {driversOf(d).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                </select>
              ) : nameOf(d, t.driverId)}
            </td>
            <td>{new Date(t.createdAt).toLocaleString()}</td>
          </tr>
        ))} />
      </div>
    </>
  );
}

function Routes({ d, run }) {
  const [form, setForm] = useState({ driverId: '', minFill: 70, maxBins: 10 });
  const [selected, setSelected] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const route = d.routes.find((r) => r.routeId === selected) || d.routes[0];

  const plan = (e) => {
    e.preventDefault();
    const body = { driverId: Number(form.driverId), minFill: Number(form.minFill), maxBins: Number(form.maxBins) };
    run(async () => setSelected((await api('/routes/optimize', { method: 'POST', body })).routeId), 'Route created');
  };

  return (
    <>
      <form className="card row" onSubmit={plan}>
        <label>Driver
          <select value={form.driverId} onChange={set('driverId')} required>
            <option value="">Choose a driver</option>
            {driversOf(d).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </select>
        </label>
        <label>Minimum fill %<input type="number" min="0" max="100" value={form.minFill} onChange={set('minFill')} required /></label>
        <label>Maximum bins<input type="number" min="1" max="50" value={form.maxBins} onChange={set('maxBins')} required /></label>
        <button className="primary">Optimise route</button>
      </form>
      <div className="card">
        <h2>Routes</h2>
        <Table head={['ID', 'Driver', 'Bins (visit order)', 'Distance', 'Status', '']} rows={d.routes.map((r) => (
          <tr key={r.routeId} className={route?.routeId === r.routeId ? 'selected' : ''}>
            <td>{r.routeId}</td>
            <td>{nameOf(d, r.driverId)}</td>
            <td>{r.assignedBins.split(',').join(' → ')}</td>
            <td>{r.distanceKm} km</td>
            <td><Badge value={r.routeStatus} /></td>
            <td><button onClick={() => setSelected(r.routeId)}>Show</button></td>
          </tr>
        ))} />
      </div>
      {route && <div className="card"><h2>Route #{route.routeId}</h2><CityMap route={route} /></div>}
    </>
  );
}

function Users({ d, run }) {
  const blank = { fullName: '', username: '', password: '', role: 'DRIVER' };
  const [form, setForm] = useState(blank);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  async function add(e) {
    e.preventDefault();
    if (await run(() => api('/auth/users', { method: 'POST', body: form }), 'Account created')) setForm(blank);
  }
  return (
    <>
      <form className="card row" onSubmit={add}>
        <label>Full name<input value={form.fullName} onChange={set('fullName')} required /></label>
        <label>Username<input value={form.username} onChange={set('username')} minLength="3" required /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} minLength="6" required /></label>
        <label>Role
          <select value={form.role} onChange={set('role')}>
            <option>DRIVER</option><option>ADMIN</option><option>USER</option>
          </select>
        </label>
        <button className="primary">Create account</button>
      </form>
      <div className="card">
        <h2>Accounts</h2>
        <Table head={['ID', 'Name', 'Username', 'Role']} rows={d.users.map((u) => (
          <tr key={u.id}><td>{u.id}</td><td>{u.fullName}</td><td>{u.username}</td><td><Badge value={u.role} /></td></tr>
        ))} />
      </div>
    </>
  );
}

function Reports({ d, run }) {
  return (
    <div className="card">
      <h2>Citizen reports</h2>
      <Table head={['ID', 'Bin', 'From', 'Message', 'Status', '']} rows={d.reports.map((r) => (
        <tr key={r.reportId}>
          <td>{r.reportId}</td><td>{binName(d, r.binId)}</td><td>{r.username}</td><td>{r.message}</td>
          <td><Badge value={r.status} /></td>
          <td>{r.status === 'OPEN' && (
            <button onClick={() => run(() => api(`/reports/${r.reportId}/resolve`, { method: 'PUT' }), 'Report resolved')}>
              Resolve
            </button>
          )}</td>
        </tr>
      ))} />
    </div>
  );
}
