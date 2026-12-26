import { Link } from 'react-router-dom';
import { useFetch, fmtDateTime } from '../hooks.js';
import { Spinner, ErrorState, EmptyState, Badge } from '../components/ui.jsx';

export default function MyClaims() {
  const { data, loading, error, reload } = useFetch('/claims/mine');
  return (
    <>
      <div className="page-head"><div><h1>My claims</h1><p>Track the claims you have submitted.</p></div></div>
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (data.length === 0
        ? <EmptyState title="No claims yet" text="Open a found-item report and choose “This is mine” to submit one." action={<Link className="btn btn-found" to="/browse?type=Found">Browse found items</Link>} />
        : <div className="table-wrap"><table>
          <thead><tr><th>Item</th><th>Location</th><th>Submitted</th><th>Claim status</th><th>Reviewed</th></tr></thead>
          <tbody>{data.map((c) => (
            <tr key={c.ClaimId}><td><Link className="title" to={`/items/${c.ItemId}`}>{c.ItemTitle}</Link><div className="muted">{c.CategoryName}</div></td>
              <td>{c.LocationName}</td><td>{fmtDateTime(c.SubmittedAt)}</td><td><Badge>{c.Status}</Badge></td><td>{c.ReviewedAt ? fmtDateTime(c.ReviewedAt) : 'Awaiting review'}</td></tr>
          ))}</tbody></table></div>)}
    </>
  );
}
