import { useSearchParams, Link } from 'react-router-dom';
import { useFetch, useMeta } from '../hooks.js';
import { Spinner, ErrorState, EmptyState, Field, ItemTag } from '../components/ui.jsx';

export default function Browse() {
  const [sp, setSp] = useSearchParams();
  const meta = useMeta();
  const params = Object.fromEntries(sp.entries());
  const { data, loading, error, reload } = useFetch('/items', params);
  const set = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n); };
  const filtered = ['type', 'categoryId', 'locationId', 'search'].some((k) => sp.get(k));

  return (
    <>
      <div className="page-head"><div><h1>Browse reports</h1><p>Active lost and found reports. Use the filters to narrow the list.</p></div>
        <Link className="btn btn-create" to="/report/new">Report an item</Link></div>
      <form className="filters card" onSubmit={(e) => e.preventDefault()} aria-label="Filters">
        <Field label="Search" id="f-search"><input id="f-search" defaultValue={sp.get('search') || ''} key={sp.get('search') || 'none'} placeholder="Title or description"
          onKeyDown={(e) => e.key === 'Enter' && set('search', e.target.value.trim())} onBlur={(e) => e.target.value.trim() !== (sp.get('search') || '') && set('search', e.target.value.trim())} /></Field>
        <Field label="Type" id="f-type"><select id="f-type" value={sp.get('type') || ''} onChange={(e) => set('type', e.target.value)}><option value="">All</option><option>Lost</option><option>Found</option></select></Field>
        <Field label="Category" id="f-cat"><select id="f-cat" value={sp.get('categoryId') || ''} onChange={(e) => set('categoryId', e.target.value)}><option value="">All</option>{meta?.categories.map((c) => <option key={c.CategoryId} value={c.CategoryId}>{c.Name}</option>)}</select></Field>
        <Field label="Location" id="f-loc"><select id="f-loc" value={sp.get('locationId') || ''} onChange={(e) => set('locationId', e.target.value)}><option value="">All</option>{meta?.locations.map((l) => <option key={l.LocationId} value={l.LocationId}>{l.Name}</option>)}</select></Field>
        {filtered && <button type="button" className="btn btn-filter-clear" onClick={() => setSp({})}>Clear filters</button>}
      </form>
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (data.length === 0
        ? <EmptyState title="No reports match" text={filtered ? 'Try removing a filter or searching with different words.' : 'Nothing has been reported yet.'} />
        : <div className="tag-grid">{data.map((i) => <ItemTag key={i.ItemId} item={i} />)}</div>)}
    </>
  );
}
