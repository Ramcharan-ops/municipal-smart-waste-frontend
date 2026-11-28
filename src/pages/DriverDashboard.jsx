import { useCallback, useState } from 'react';
import { api } from '../api.js';
import { useLiveData } from '../hooks.js';
import Layout from '../components/Layout.jsx';
import CityMap from '../components/CityMap.jsx';
import { Badge, FillBar, Stat, Table } from '../components/Widgets.jsx';

const TABS = ['My tasks', 'My route', 'History'];

export default function DriverDashboard({ user, onLogout }) {
  const [tab, setTab] = useState('My tasks');
  const load = useCallback(async () => {
    const [tasks, routes, bins] = await Promise.all(
      [api('/collections/mine'), api('/routes/mine'), api('/bins')]);
    return { tasks, routes, bins };
  }, []);
  const live = useLiveData(load);
  const d = live.data;

  const act = (task, action, text) =>
    live.run(() => api(`/collections/${task.collectionId}/${action}`, { method: 'PUT' }), text);

  let content = <p className="empty">Loading…</p>;
  if (d) {
    const open = d.tasks.filter((t) => t.status !== 'COMPLETED');
    const done = d.tasks.filter((t) => t.status === 'COMPLETED');
    const active = d.routes.filter((r) => r.routeStatus !== 'COMPLETED').reverse();
    const bin = (id) => d.bins.find((b) => b.binId === id);

    content = (
      <>
        <div className="stats">
          <Stat label="Open tasks" value={open.length} tone="warning" />
          <Stat label="Collected" value={done.length} />
          <Stat label="Active routes" value={active.length} />
        </div>

        {tab === 'My tasks' && (
          <div className="task-grid">
            {!open.length && <p className="empty">No pickups assigned. New tasks appear here automatically.</p>}
            {open.map((t) => (
              <article className="card" key={t.collectionId}>
                <Badge value={t.status} />
                <h3>{bin(t.binId)?.location || `Bin #${t.binId}`}</h3>
                <FillBar value={bin(t.binId)?.fillLevel || 0} />
                <div className="actions">
                  {t.status === 'ASSIGNED' && <button onClick={() => act(t, 'start', 'Pickup started')}>Start</button>}
                  <button className="primary" onClick={() => act(t, 'complete', 'Bin collected')}>Mark collected</button>
                </div>
              </article>
            ))}
          </div>
        )}

        {tab === 'My route' && (
          <>
            {!active.length && <p className="empty">No active route.</p>}
            {active.map((r) => (
              <div className="card" key={r.routeId}>
                <div className="card-head">
                  <h2>Route #{r.routeId} · {r.distanceKm} km</h2>
                  {r.routeStatus === 'PLANNED'
                    ? <button className="primary" onClick={() => live.run(
                        () => api(`/routes/${r.routeId}/start`, { method: 'PUT' }), 'Route started')}>Start route</button>
                    : <Badge value={r.routeStatus} />}
                </div>
                <CityMap route={r} />
                <ol className="stops">
                  {r.stops.map((s) => (
                    <li key={s.binId} className={s.collected ? 'done' : ''}>
                      {s.location} <small>{s.collected ? 'collected' : `${s.fillLevel}% full`}</small>
                      <a target="_blank" rel="noreferrer"
                        href={`https://www.google.com/maps/dir/?api=1&destination=${s.latitude},${s.longitude}`}>
                        Navigate
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </>
        )}

        {tab === 'History' && (
          <div className="card">
            <h2>Completed pickups</h2>
            <Table head={['ID', 'Bin', 'Completed']} rows={done.map((t) => (
              <tr key={t.collectionId}>
                <td>{t.collectionId}</td>
                <td>{bin(t.binId)?.location || `Bin #${t.binId}`}</td>
                <td>{new Date(t.completedAt).toLocaleString()}</td>
              </tr>
            ))} />
          </div>
        )}
      </>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout} title={`Driver · ${tab}`} tabs={TABS} tab={tab} onTab={setTab} live={live}>
      {content}
    </Layout>
  );
}
