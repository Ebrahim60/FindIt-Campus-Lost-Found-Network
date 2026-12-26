import { useState } from 'react';
import { api } from '../api/client.js';
import { useFetch, fmtDate } from '../hooks.js';
import { Spinner, ErrorState, EmptyState, ConfirmDialog, useToast } from '../components/ui.jsx';
import ItemTable from '../components/ItemTable.jsx';

function Overview() {
  const { data, loading, error, reload } = useFetch('/admin/stats');
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const cards = [['Users', data.users, ''], ['Reports', data.reports, 'lost'], ['Pending claims', data.pendingClaims, 'red'], ['Items returned', data.returnedItems, 'green']];
  return <div className="stats">{cards.map(([l, n, c]) => <div key={l} className={`card stat ${c}`}><div className="num">{n}</div><div className="lbl">{l}</div></div>)}</div>;
}

function Users() {
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useFetch('/admin/users', { search });
  return (
    <>
      <form className="search" style={{ marginBottom: 16 }} onSubmit={(e) => { e.preventDefault(); setSearch(e.target.elements.q.value.trim()); }}>
        <label className="sr" htmlFor="usearch">Search users</label><input id="usearch" name="q" placeholder="Name, email or student ID" style={{ paddingLeft: 12, borderRadius: 10 }} /><button className="btn btn-search">Search</button>
      </form>
      {loading && <Spinner />}{error && <ErrorState message={error} onRetry={reload} />}
      {data && (data.length === 0 ? <EmptyState title="No users found" /> :
        <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Student ID</th><th>Role</th><th>Reports</th><th>Claims</th><th>Joined</th></tr></thead>
          <tbody>{data.map((u) => (
            <tr key={u.UserId}><td>{u.FullName}</td><td>{u.Email}</td><td>{u.StudentId}</td><td>{u.Role}</td><td>{u.reportCount}</td><td>{u.claimCount}</td><td>{fmtDate(u.CreatedAt)}</td></tr>))}</tbody></table></div>)}
    </>
  );
}

function Reports() {
  const toast = useToast();
  const [type, setType] = useState('');
  const [del, setDel] = useState(null);
  const { data, loading, error, reload } = useFetch('/items', { scope: 'admin', type });
  const remove = async () => {
    try { await api(`/items/${del.ItemId}`, { method: 'DELETE' }); toast('Report deleted.'); reload(); } catch (e) { toast(e.message, 'error'); }
    setDel(null);
  };
  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}><label htmlFor="atype">Type</label>
        <select id="atype" style={{ width: 'auto' }} value={type} onChange={(e) => setType(e.target.value)}><option value="">All</option><option>Lost</option><option>Found</option></select></div>
      {loading && <Spinner />}{error && <ErrorState message={error} onRetry={reload} />}
      {data && (data.length === 0 ? <EmptyState title="No reports" /> : <ItemTable items={data} showReporter renderActions={(i) =>
        <button className="btn btn-delete btn-sm" onClick={() => setDel(i)}>Delete</button>} />)}
      {del && <ConfirmDialog danger title="Delete this report?" confirmLabel="Delete report" onClose={() => setDel(null)} onConfirm={remove}
        message="Inappropriate reports can be removed here. Reports that already have claims cannot be deleted." />}
    </>
  );
}

const TABS = [['overview', 'Overview'], ['users', 'Users'], ['reports', 'Reports']];
export default function Admin() {
  const [tab, setTab] = useState('overview');
  return (
    <>
      <div className="page-head"><div><h1>Admin panel</h1><p>Overview, user list and report moderation. Claims are reviewed under Claims to review. Permissions are enforced by the API.</p></div></div>
      <div className="tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'overview' && <Overview />}{tab === 'users' && <Users />}{tab === 'reports' && <Reports />}
    </>
  );
}
