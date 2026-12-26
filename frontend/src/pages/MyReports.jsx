import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useFetch } from '../hooks.js';
import { Spinner, ErrorState, EmptyState, ConfirmDialog, useToast } from '../components/ui.jsx';
import ItemTable from '../components/ItemTable.jsx';

export default function MyReports() {
  const [del, setDel] = useState(null);
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/items', { mine: 1 });
  const remove = async () => {
    try { await api(`/items/${del.ItemId}`, { method: 'DELETE' }); toast('Report deleted.'); reload(); }
    catch (e) { toast(e.message, 'error'); }
    setDel(null);
  };
  return (
    <>
      <div className="page-head"><div><h1>My reports</h1><p>Everything you have reported, including resolved items.</p></div>
        <Link className="btn btn-create" to="/report/new">Report an item</Link></div>
      {loading && <Spinner />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (data.length === 0
        ? <EmptyState title="You have not reported anything yet" action={<Link className="btn btn-create" to="/report/new">Report an item</Link>} />
        : <><ItemTable items={data} renderActions={(i) => {
          const editable = i.Status === 'Open';
          return <>
            {editable ? <Link className="btn btn-edit btn-sm" to={`/items/${i.ItemId}/edit`}>Edit</Link> : <button className="btn btn-edit btn-sm" disabled title={`Reports with status “${i.Status}” cannot be edited`}>Edit</button>}
            <button className="btn btn-delete btn-sm" onClick={() => setDel(i)}>Delete</button></>;
        }} /></>)}
      {del && <ConfirmDialog danger title="Delete this report?" confirmLabel="Delete report" onClose={() => setDel(null)} onConfirm={remove}
        message={`“${del.Title}” will be permanently removed. Reports that already have claims cannot be deleted.`} />}
    </>
  );
}
