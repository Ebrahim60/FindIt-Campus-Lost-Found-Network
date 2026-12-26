import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth.jsx';
import { useFetch, fmtDateTime } from '../hooks.js';
import { Spinner, ErrorState, EmptyState, Badge, ConfirmDialog, useToast } from './ui.jsx';

export default function ClaimReviewList() {
  const { user } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState('Pending');
  const [pending, setPending] = useState(null); // { claim, decision }
  const { data, meta, loading, error, reload } = useFetch('/claims/review', { status });

  const decide = async () => {
    try {
      await api(`/claims/${pending.claim.ClaimId}/review`, { method: 'PATCH', body: { decision: pending.decision } });
      toast(`Claim ${pending.decision.toLowerCase()}.`);
      reload();
    } catch (e) { toast(e.message, 'error'); }
    setPending(null);
  };

  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}>
        <label htmlFor="cstatus">Show</label>
        <select id="cstatus" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="Pending">Pending</option><option value="Approved">Approved</option><option value="Rejected">Rejected</option><option value="">All</option>
        </select>
        {meta?.scope === 'all' && <span className="muted">Administrator view: all claims</span>}
      </div>
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="No claims here" text="Claims on your found-item reports will appear in this list." />}
      {data?.map((c) => {
        const own = c.ClaimantId === user.userId;
        return (
          <article key={c.ClaimId} className="card claim-card">
            <header>
              <div><h3><Link to={`/items/${c.ItemId}`}>{c.ItemTitle}</Link></h3>
                <span className="muted">{c.CategoryName} · {c.LocationName} · reported by {c.OwnerName}</span></div>
              <div><Badge>{c.Status}</Badge></div>
            </header>
            <p><strong>{c.ClaimantName}</strong> <span className="muted">({c.ClaimantStudentId}) · {fmtDateTime(c.SubmittedAt)}</span></p>
            <p>{c.Explanation}</p>
            {c.Status === 'Pending' ? (
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn btn-approve" disabled={own} onClick={() => setPending({ claim: c, decision: 'Approved' })}>Approve</button>
                <button className="btn btn-reject" disabled={own} onClick={() => setPending({ claim: c, decision: 'Rejected' })}>Reject</button>
                {own && <span className="muted">You cannot review your own claim.</span>}
              </div>
            ) : <p className="muted">Reviewed {fmtDateTime(c.ReviewedAt)}{c.ReviewerName ? ` by ${c.ReviewerName}` : ''}.</p>}
          </article>
        );
      })}
      {pending && (
        <ConfirmDialog title={`${pending.decision === 'Approved' ? 'Approve' : 'Reject'} this claim?`} danger={pending.decision === 'Rejected'}
          confirmLabel={pending.decision === 'Approved' ? 'Approve claim' : 'Reject claim'} onClose={() => setPending(null)} onConfirm={decide}
          message={pending.decision === 'Approved'
            ? `Approving marks "${pending.claim.ItemTitle}" as resolved and rejects any other pending claims on it.`
            : `${pending.claim.ClaimantName} will see this claim as rejected.`} />
      )}
    </>
  );
}
