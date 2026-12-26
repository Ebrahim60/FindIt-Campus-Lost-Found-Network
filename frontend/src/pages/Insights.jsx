import { Link } from 'react-router-dom';
import { useFetch, fmtDate } from '../hooks.js';
import { Spinner, ErrorState, EmptyState } from '../components/ui.jsx';

function Bars({ rows, label, max, render }) {
  const top = Math.max(1, ...rows.map((r) => r[max]));
  return rows.map((r) => (
    <div className="bar-row" key={r[label]}><span>{r[label]}</span>
      <div className="bar" aria-hidden="true">{render(r, top)}</div><strong>{r[max]}</strong></div>
  ));
}

export default function Insights() {
  const { data, loading, error, reload } = useFetch('/reports');
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const pct = (v, top) => ({ width: `${(v / top) * 100}%` });
  return (
    <>
      <div className="page-head"><div><h1>Campus insights</h1><p>Live reports computed in SQL Server with GROUP BY and joins.</p></div></div>
      <div className="grid two-col">
        <section className="card"><h2>Reports by category</h2><p className="muted">Lost (amber) and found (teal)</p>
          <Bars rows={data.byCategory} label="category" max="total" render={(r, top) => <><i className="l" style={pct(r.lost, top)} /><i className="f" style={pct(r.found, top)} /></>} /></section>
        <section className="card"><h2>Reports by status</h2>
          {data.byStatus.length === 0 ? <p>No reports yet.</p> : <Bars rows={data.byStatus} label="status" max="total" render={(r, top) => <i className="s" style={pct(r.total, top)} />} />}</section>
        <section className="card"><h2>Most reported locations</h2>
          <Bars rows={data.topLocations} label="location" max="total" render={(r, top) => <i className="s" style={pct(r.total, top)} />} /></section>
        <section className="card"><h2>Claims by status</h2>
          {data.claimsByStatus.length === 0 ? <p>No claims yet.</p> : <Bars rows={data.claimsByStatus} label="status" max="total" render={(r, top) => <i className="s" style={pct(r.total, top)} />} />}</section>
      </div>
      <h2 style={{ marginTop: 24 }}>Successfully returned items</h2>
      {data.returned.length === 0 ? <EmptyState title="Nothing returned yet" text="Approved claims appear here." /> :
        <div className="table-wrap"><table><thead><tr><th>Item</th><th>Category</th><th>Location</th><th>Returned</th></tr></thead>
          <tbody>{data.returned.map((r) => <tr key={r.ItemId}><td><Link className="title" to={`/items/${r.ItemId}`}>{r.Title}</Link></td><td>{r.category}</td><td>{r.location}</td><td>{fmtDate(r.returnedAt)}</td></tr>)}</tbody></table></div>}
    </>
  );
}
