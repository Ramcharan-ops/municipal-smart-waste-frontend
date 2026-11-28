import { level } from './Widgets.jsx';

const W = 640;
const H = 380;
const PAD = 40;

/** Schematic map drawn from latitude/longitude. Needs no map API key. */
export default function CityMap({ bins, route }) {
  const points = route ? [...route.stops, route.depot] : bins;
  if (!points || !points.length) return <p className="empty">No locations to show.</p>;

  const lats = points.map((p) => p.latitude);
  const lons = points.map((p) => p.longitude);
  const spanLat = Math.max(...lats) - Math.min(...lats) || 0.01;
  const spanLon = Math.max(...lons) - Math.min(...lons) || 0.01;
  const x = (p) => PAD + ((p.longitude - Math.min(...lons)) / spanLon) * (W - 2 * PAD);
  const y = (p) => H - PAD - ((p.latitude - Math.min(...lats)) / spanLat) * (H - 2 * PAD);
  const path = route
    ? [route.depot, ...route.stops, route.depot].map((p) => `${x(p)},${y(p)}`).join(' ')
    : '';

  return (
    <svg className="map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bin locations">
      {route && <polyline points={path} className="route-line" />}
      {route && (
        <g>
          <rect x={x(route.depot) - 9} y={y(route.depot) - 9} width="18" height="18" rx="4" className="depot" />
          <text x={x(route.depot)} y={y(route.depot) + 25}>Depot</text>
        </g>
      )}
      {(route ? route.stops : bins).map((p) => (
        <g key={p.binId}>
          <circle cx={x(p)} cy={y(p)} r="13" className={p.collected ? 'done' : level(p.fillLevel)}>
            <title>{`${p.location}: ${p.fillLevel}%`}</title>
          </circle>
          <text x={x(p)} y={y(p) + 4} className="num">{route ? p.order : p.binId}</text>
        </g>
      ))}
    </svg>
  );
}
