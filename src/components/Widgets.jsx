export const level = (fill) => (fill >= 80 ? 'critical' : fill >= 50 ? 'warning' : 'normal');

export function Stat({ label, value, tone = '' }) {
  return (
    <div className={`stat ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function FillBar({ value }) {
  return (
    <div className="fill">
      <div className="track"><div className={level(value)} style={{ width: `${value}%` }} /></div>
      <b>{value}%</b>
    </div>
  );
}

export function Badge({ value }) {
  return <span className={`badge ${value.toLowerCase()}`}>{value.replace('_', ' ')}</span>;
}

export function Table({ head, rows, empty = 'Nothing here yet.' }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}
