import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useMeta } from '../hooks.js';
import { Field, Spinner, ErrorState, useToast } from '../components/ui.jsx';

const today = () => new Date().toISOString().slice(0, 10);

export default function ItemForm() {
  const { id } = useParams();
  const editing = !!id;
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const meta = useMeta();
  const [form, setForm] = useState({ title: '', description: '', reportType: sp.get('type') === 'Found' ? 'Found' : 'Lost', categoryId: '', locationId: '', eventDate: today() });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api(`/items/${id}`).then(({ data }) => {
      if (!data.canEdit) { setError(data.isOwner ? `A report with status "${data.Status}" can no longer be edited.` : 'You can only edit your own reports.'); return; }
      setForm({ title: data.Title, description: data.Description, reportType: data.ReportType, categoryId: String(data.CategoryId), locationId: String(data.LocationId), eventDate: data.EventDate.slice(0, 10) });
    }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({}); setError('');
    try {
      const { data } = await api(editing ? `/items/${id}` : '/items', { method: editing ? 'PUT' : 'POST', body: form });
      toast(editing ? 'Report updated.' : 'Report submitted.');
      nav(`/items/${data.ItemId}`);
    } catch (err) { setError(err.message); setErrors(err.details || {}); } finally { setBusy(false); }
  };

  if (loading || !meta) return <Spinner />;
  if (editing && error && !form.title) return <ErrorState message={error} />;
  return (
    <>
      <div className="page-head"><div><h1>{editing ? 'Edit report' : 'Report an item'}</h1><p>Be specific, but leave out details only the real owner would know (put those in the claim step).</p></div></div>
      <form className="card" style={{ maxWidth: 680 }} onSubmit={submit} noValidate>
        {error && <div className="alert" role="alert">{error}</div>}
        <Field label="Report type" id="type" error={errors.reportType}>
          <select id="type" value={form.reportType} onChange={set('reportType')} disabled={editing}><option>Lost</option><option>Found</option></select>
        </Field>
        <Field label="Item title" id="title" error={errors.title}><input id="title" value={form.title} onChange={set('title')} maxLength={120} /></Field>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 200 }}><Field label="Category" id="cat" error={errors.categoryId}>
            <select id="cat" value={form.categoryId} onChange={set('categoryId')}><option value="">Select…</option>{meta.categories.map((c) => <option key={c.CategoryId} value={c.CategoryId}>{c.Name}</option>)}</select></Field></div>
          <div style={{ flex: 1, minWidth: 200 }}><Field label="Location" id="loc" error={errors.locationId}>
            <select id="loc" value={form.locationId} onChange={set('locationId')}><option value="">Select…</option>{meta.locations.map((l) => <option key={l.LocationId} value={l.LocationId}>{l.Name}</option>)}</select></Field></div>
        </div>
        <Field label={`Date ${form.reportType === 'Found' ? 'found' : 'lost'}`} id="date" error={errors.eventDate}><input id="date" type="date" max={today()} value={form.eventDate} onChange={set('eventDate')} /></Field>
        <Field label="Description" id="desc" error={errors.description} hint="Colour, brand, markings, where exactly."><textarea id="desc" value={form.description} onChange={set('description')} maxLength={1000} /></Field>
        <div className="row"><button className={`btn ${editing ? 'btn-edit' : 'btn-create'}`} disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Submit report'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => nav(-1)}>Cancel</button></div>
      </form>
    </>
  );
}
