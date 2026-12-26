import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useFetch } from '../hooks.js';
import { Spinner, ErrorState, EmptyState, ItemTag } from '../components/ui.jsx';

function Ledger({ data }) {
  const rows = [
    ['Lost reports', data.totalLost, 'lost'],
    ['Found reports', data.totalFound, ''],
    ['Returned to owners', data.itemsReturned, 'ok'],
    ['Claims waiting for a decision', data.pendingClaims, 'wait'],
  ];
  const top = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="ledger" aria-label="Campus totals">
      {rows.map(([label, n, tone]) => (
        <div key={label} className={`ledger-row ${tone}`}>
          <span className="l">{label}</span><span className="n">{n}</span>
          <span className="meter-bar" aria-hidden="true"><i style={{ width: `${(n / top) * 100}%` }} /></span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch('/dashboard');
  return (
    <>
      <section className="hero">
        <div>
          <h1>Hi {user.fullName.split(' ')[0]}, what happened on campus today?</h1>
          <p>Report what you lost or what you found. We will show you the reports that look like a match.</p>
          <div className="row">
            <Link className="btn btn-lost btn-lg" to="/report/new?type=Lost">I lost something</Link>
            <Link className="btn btn-found btn-lg" to="/report/new?type=Found">I found something</Link>
          </div>
        </div>
        {data && <Ledger data={data} />}
      </section>
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <>
          <h2 className="section-title">Recently reported</h2>
          {data.recent.length === 0
            ? <EmptyState title="No reports yet" text="Be the first to report an item." action={<Link className="btn btn-create" to="/report/new">Report an item</Link>} />
            : <div className="tag-grid">{data.recent.map((i) => <ItemTag key={i.ItemId} item={i} />)}</div>}
        </>
      )}
    </>
  );
}
