import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useFetch, fmtDate } from '../hooks.js';
import { Spinner, ErrorState, Badge, ItemThumb, Modal, Field, ConfirmDialog, useToast } from '../components/ui.jsx';
import { useAuth } from '../auth.jsx';

function ClaimModal({ item, onClose, onDone }) {
  const [form, setForm] = useState({ explanation: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setError(''); setErrors({});
    try { await api(`/items/${item.ItemId}/claims`, { method: 'POST', body: form }); onDone(); }
    catch (e) { setError(e.message); setErrors(e.details || {}); } finally { setBusy(false); }
  };
  return (
    <Modal title="Claim this item" onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-claim" onClick={submit} disabled={busy}>{busy ? 'Submitting…' : 'Submit claim'}</button></>}>
      {error && <div className="alert" role="alert">{error}</div>}
      <Field label="Why is this yours?" id="exp" error={errors.explanation}><textarea id="exp" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} /></Field>
    </Modal>
  );
}

export default function ItemDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { data: item, loading, error, reload } = useFetch(`/items/${id}`);
  const matches = useFetch(`/items/${id}/matches`);
  const [dialog, setDialog] = useState(null); // 'claim' | 'delete'

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const act = async (fn, msg) => { try { await fn(); toast(msg); reload(); matches.reload(); } catch (e) { toast(e.message, 'error'); } setDialog(null); };
  const isAdmin = user.role === 'admin';
  const claimReason = item.ReportType === 'Lost' ? 'Only found-item reports can be claimed.'
    : item.isOwner ? 'You reported this item, so you cannot claim it.'
    : item.myClaim && item.myClaim.Status !== 'Rejected' ? `You already have a ${item.myClaim.Status.toLowerCase()} claim for this item.`
    : !['Open', 'Claim Pending'].includes(item.Status) ? `This item is ${item.Status.toLowerCase()}.` : '';

  return (
    <>
      <div className="page-head">
        <div><div className="row"><Badge>{item.ReportType}</Badge><Badge>{item.Status}</Badge></div><h1 style={{ marginTop: 8 }}>{item.Title}</h1></div>
        <div className="row">
          {item.canEdit && <Link className="btn btn-edit" to={`/items/${item.ItemId}/edit`}>Edit</Link>}
          {item.canDelete && <button className="btn btn-delete" onClick={() => setDialog('delete')}>Delete</button>}
        </div>
      </div>
      <div className="grid split">
        <section className="card">
          <p>{item.Description}</p>
          <dl className="facts">
            <dt>Category</dt><dd>{item.CategoryName}</dd><dt>Location</dt><dd>{item.LocationName}</dd>
            <dt>{item.ReportType === 'Found' ? 'Date found' : 'Date lost'}</dt><dd>{fmtDate(item.EventDate)}</dd>
            <dt>Reported by</dt><dd>{item.ReporterName}</dd><dt>Reported on</dt><dd>{fmtDate(item.CreatedAt)}</dd>
          </dl>
          {item.ReportType === 'Found' && (
            item.canClaim
              ? <button className="btn btn-claim" onClick={() => setDialog('claim')}>This is mine – submit a claim</button>
              : <div><button className="btn btn-claim" disabled>Submit a claim</button> <span className="muted">{claimReason}</span></div>
          )}
          {item.myClaim && <p>Your claim: <Badge>{item.myClaim.Status}</Badge> <Link to="/my-claims">View my claims</Link></p>}
          {(item.isOwner || isAdmin) && item.pendingClaims > 0 && <p><strong>{item.pendingClaims} pending claim(s).</strong> <Link to="/review">Review claims</Link></p>}
        </section>
        <aside className="card">
          <h2>Possible matches</h2>
          <p className="muted">Scored out of 100 from category, location and date. Rules, not AI.</p>
          {matches.loading && <Spinner />}
          {matches.error && <ErrorState message={matches.error} onRetry={matches.reload} />}
          {matches.data?.length === 0 && <p>No likely matches yet. New reports are checked each time you open this page.</p>}
          {matches.data?.map((m) => (
            <div className="match" key={m.ItemId}>
              <ItemThumb item={m} />
              <div className="grow"><Link to={`/items/${m.ItemId}`} className="title">{m.Title}</Link>
                <div className="reasons">{m.LocationName} · {m.reasons.join(', ')}</div></div>
              <div className="meter" style={{ '--pct': m.score }} title={`Match score ${m.score} out of 100`}><span>{m.score}</span></div>
            </div>
          ))}
        </aside>
      </div>
      {dialog === 'claim' && <ClaimModal item={item} onClose={() => setDialog(null)} onDone={() => { setDialog(null); toast('Claim submitted.'); reload(); }} />}
      {dialog === 'delete' && <ConfirmDialog danger title="Delete this report?" confirmLabel="Delete report" onClose={() => setDialog(null)}
        message="This permanently removes the report." onConfirm={() => act(async () => { await api(`/items/${item.ItemId}`, { method: 'DELETE' }); nav('/my-reports'); }, 'Report deleted.')} />}
    </>
  );
}
