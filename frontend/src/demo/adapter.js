
import { initialItems, initialClaims, categories, locations, demoUsers } from './data.js';

const STORAGE_KEY = 'findit_demo_state_v1';
const ROLE_KEY = 'findit_demo_role';
const safeRead = (key) => {
  try { return window.localStorage.getItem(key); } catch { return null; }
};
const safeWrite = (key, value) => {
  try { window.localStorage.setItem(key, value); } catch (error) {
    console.warn('FindIt demo data could not be saved to localStorage.', error);
  }
};
const defaultState = () => ({
  items: structuredClone(initialItems),
  claims: structuredClone(initialClaims),
});
const readState = () => {
  try {
    const saved = JSON.parse(safeRead(STORAGE_KEY) || 'null');
    if (saved && Array.isArray(saved.items) && Array.isArray(saved.claims)) {
      return { items: saved.items, claims: saved.claims };
    }
  } catch (error) {
    console.warn('FindIt demo data was invalid; restoring starter data.', error);
  }
  return defaultState();
};
let { items, claims } = readState();
let activeRole = safeRead(ROLE_KEY) === 'admin' ? 'admin' : 'student';
let nextItemId = Math.max(0, ...items.map((x) => Number(x.ItemId) || 0)) + 1;
let nextClaimId = Math.max(0, ...claims.map((x) => Number(x.ClaimId) || 0)) + 1;
const persistState = () => safeWrite(STORAGE_KEY, JSON.stringify({ items, claims }));

export function setDemoRole(role) {
  activeRole = role === 'admin' ? 'admin' : 'student';
  safeWrite(ROLE_KEY, activeRole);
}
export function resetDemoData() {
  ({ items, claims } = defaultState());
  nextItemId = Math.max(...items.map((x) => x.ItemId)) + 1;
  nextClaimId = Math.max(...claims.map((x) => x.ClaimId)) + 1;
  persistState();
}
// Keep a second open tab in sync when the demo dataset changes elsewhere.
if (typeof window !== 'undefined' && !window.__finditDemoStorageSync) {
  window.__finditDemoStorageSync = true;
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === ROLE_KEY) window.location.reload();
  });
}
const me = () => demoUsers[activeRole];
const envelope = (data, meta) => ({ data, meta });
const clone = (x) => structuredClone(x);
const byId = (id) => items.find((x) => x.ItemId === Number(id));
const visible = (x) => x.Status !== 'Removed';
function dashboard() {
  const live = items.filter(visible);
  return {
    totalLost: live.filter(x => x.ReportType === 'Lost').length,
    totalFound: live.filter(x => x.ReportType === 'Found').length,
    itemsReturned: live.filter(x => x.Status === 'Resolved').length,
    pendingClaims: claims.filter(x => x.Status === 'Pending').length,
    recent: clone(live.slice().sort((a,b) => b.ItemId-a.ItemId).slice(0,4))
  };
}
function insights() {
  const live = items.filter(visible);
  const names = [...new Set(live.map(x => x.CategoryName))];
  const byCategory = names.map(category => {
    const rows = live.filter(x => x.CategoryName === category);
    return { category, lost: rows.filter(x=>x.ReportType==='Lost').length, found: rows.filter(x=>x.ReportType==='Found').length, total: rows.length };
  });
  const byStatus = [...new Set(live.map(x=>x.Status))].map(status=>({status,total:live.filter(x=>x.Status===status).length}));
  const topLocations = [...new Set(live.map(x=>x.LocationName))].map(location=>({location,total:live.filter(x=>x.LocationName===location).length})).sort((a,b)=>b.total-a.total).slice(0,5);
  const claimsByStatus = ['Pending','Approved','Rejected'].map(status=>({status,total:claims.filter(c=>c.Status===status).length})).filter(x=>x.total);
  return {byCategory,byStatus,topLocations,claimsByStatus,returned:live.filter(x=>x.Status==='Resolved').map(x=>({ItemId:x.ItemId,Title:x.Title,category:x.CategoryName,location:x.LocationName,returnedAt:x.UpdatedAt}))};
}
function itemDetails(id) {
  const x = byId(id);
  if (!x || !visible(x)) throw new Error('This report could not be found.');
  const isOwner = x.ReporterId === me().userId;
  const myClaim = claims.find(c=>c.ItemId===x.ItemId && c.ClaimantId===me().userId);
  return {...clone(x), isOwner, canEdit:isOwner && x.Status==='Open', canDelete:isOwner && !claims.some(c=>c.ItemId===x.ItemId), canClaim:x.ReportType==='Found' && !isOwner && x.Status!=='Resolved' && (!myClaim || myClaim.Status==='Rejected'), myClaim:myClaim?clone(myClaim):null, pendingClaims:claims.filter(c=>c.ItemId===x.ItemId && c.Status==='Pending').length};
}
function filteredItems(params={}) {
  let rows = items.filter(visible);
  if (params.mine) rows=rows.filter(x=>x.ReporterId===me().userId);
  if (params.scope==='admin' && activeRole!=='admin') rows=[];
  if (params.type) rows=rows.filter(x=>x.ReportType===params.type);
  if (params.categoryId) rows=rows.filter(x=>String(x.CategoryId)===String(params.categoryId));
  if (params.locationId) rows=rows.filter(x=>String(x.LocationId)===String(params.locationId));
  if (params.search) { const q=String(params.search).toLowerCase(); rows=rows.filter(x=>(x.Title+' '+x.Description).toLowerCase().includes(q)); }
  return clone(rows.slice().sort((a,b)=>b.ItemId-a.ItemId));
}
export async function demoApi(path, {method='GET',body,params={}}={}) {
  const p=path.split('?')[0];
  const m=method.toUpperCase();
  if (p==='/meta') return envelope({categories:clone(categories),locations:clone(locations)});
  if (p==='/dashboard') return envelope(dashboard());
  if (p==='/reports') return envelope(insights());
  if (p==='/admin/stats') return envelope({users:demoUsers.student.userId===2?4:4,reports:items.filter(visible).length,pendingClaims:claims.filter(c=>c.Status==='Pending').length,returnedItems:items.filter(x=>x.Status==='Resolved').length});
  if (p==='/admin/users') {
    const rows = [
      {UserId:1,FullName:'Ayesha Rahman',Email:'ayesha@campus.edu',StudentId:'VU-2301',Role:'student',reportCount:items.filter(x=>x.ReporterId===1 && visible(x)).length,claimCount:claims.filter(x=>x.ClaimantId===1).length,CreatedAt:'2026-09-18'},
      {UserId:2,FullName:'Tanvir Ahmed',Email:'tanvir@campus.edu',StudentId:'VU-2208',Role:'student',reportCount:items.filter(x=>x.ReporterId===2 && visible(x)).length,claimCount:claims.filter(x=>x.ClaimantId===2).length,CreatedAt:'2026-08-22'},
      {UserId:3,FullName:'Nusrat Jahan',Email:'nusrat@campus.edu',StudentId:'VU-2303',Role:'student',reportCount:items.filter(x=>x.ReporterId===3 && visible(x)).length,claimCount:claims.filter(x=>x.ClaimantId===3).length,CreatedAt:'2026-10-12'},
      {UserId:99,FullName:'FindIt Administrator',Email:'admin@campus.edu',StudentId:'ADMIN',Role:'admin',reportCount:items.filter(x=>x.ReporterId===99 && visible(x)).length,claimCount:claims.filter(x=>x.ClaimantId===99).length,CreatedAt:'2026-07-01'}
    ];
    return envelope(clone(rows.filter(u=>!params.search || (u.FullName+u.Email+u.StudentId).toLowerCase().includes(String(params.search).toLowerCase()))));
  }
  if (p==='/items' && m==='GET') return envelope(filteredItems(params));
  if (p==='/items' && m==='POST') {
    const now=new Date().toISOString();
    const cat=categories.find(c=>c.CategoryId===Number(body.categoryId));
    const loc=locations.find(l=>l.LocationId===Number(body.locationId));
    const row={ItemId:nextItemId++,Title:body.title,Description:body.description,ReportType:body.reportType,CategoryId:Number(body.categoryId),CategoryName:cat?.Name||'Other',LocationId:Number(body.locationId),LocationName:loc?.Name||'Campus',EventDate:body.eventDate,Status:'Open',ReporterId:me().userId,ReporterName:me().fullName,CreatedAt:now,UpdatedAt:now};
    items.unshift(row); persistState(); return envelope(clone(row));
  }
  if (p==='/claims/mine') return envelope(clone(claims.filter(c=>c.ClaimantId===me().userId)));
  if (p==='/claims/review') {
    let rows=claims.filter(c=>activeRole==='admin' || items.some(i=>i.ItemId===c.ItemId && i.ReporterId===me().userId));
    if (params.status) rows=rows.filter(c=>c.Status===params.status);
    return envelope(clone(rows),{scope:activeRole==='admin'?'all':'owner'});
  }
  const claimReview=p.match(/^\/claims\/(\d+)\/review$/);
  if (claimReview && m==='PATCH') {
    const c=claims.find(x=>x.ClaimId===Number(claimReview[1]));
    if (!c || c.Status!=='Pending') throw new Error('This claim is no longer pending.');
    c.Status=body.decision; c.ReviewedAt=new Date().toISOString(); c.ReviewerName=me().fullName;
    const it=byId(c.ItemId);
    if (body.decision==='Approved') { it.Status='Resolved'; claims.filter(x=>x.ItemId===it.ItemId && x.ClaimId!==c.ClaimId && x.Status==='Pending').forEach(x=>x.Status='Rejected'); }
    else if (!claims.some(x=>x.ItemId===it.ItemId && x.Status==='Pending')) it.Status='Open';
    persistState();
    return envelope(clone(c));
  }
  const match=p.match(/^\/items\/(\d+)(?:\/(matches|claims))?$/);
  if (match) {
    const id=Number(match[1]), suffix=match[2], item=byId(id);
    if (suffix==='matches' && m==='GET') return envelope(clone(items.filter(x=>x.ItemId!==id && x.ReportType!==item?.ReportType && x.CategoryId===item?.CategoryId).slice(0,3).map(x=>({...x,score:75,reasons:['Same category','Similar location']}))));
    if (suffix==='claims' && m==='POST') {
      if (!item || item.ReportType!=='Found' || item.ReporterId===me().userId) throw new Error('This item cannot be claimed in demo mode.');
      if (claims.some(c=>c.ItemId===id && c.ClaimantId===me().userId && c.Status!=='Rejected')) throw new Error('You already have an active claim.');
      const c={ClaimId:nextClaimId++,ItemId:id,ItemTitle:item.Title,CategoryName:item.CategoryName,LocationName:item.LocationName,OwnerName:item.ReporterName,ClaimantId:me().userId,ClaimantName:me().fullName,ClaimantStudentId:me().studentId,Explanation:body.explanation||'I can provide identifying details.',Status:'Pending',SubmittedAt:new Date().toISOString(),ReviewedAt:null};
      claims.unshift(c); item.Status='Claim Pending'; persistState(); return envelope(clone(c));
    }
    if (m==='GET' && !suffix) return envelope(itemDetails(id));
    if (m==='PUT' && !suffix) {
      if (!item || item.ReporterId!==me().userId || item.Status!=='Open') throw new Error('This report cannot be edited.');
      const cat=categories.find(c=>c.CategoryId===Number(body.categoryId)), loc=locations.find(l=>l.LocationId===Number(body.locationId));
      Object.assign(item,{Title:body.title,Description:body.description,CategoryId:Number(body.categoryId),CategoryName:cat?.Name||item.CategoryName,LocationId:Number(body.locationId),LocationName:loc?.Name||item.LocationName,EventDate:body.eventDate});
      persistState();
      return envelope(clone(item));
    }
    if (m==='DELETE' && !suffix) {
      if (!item || claims.some(c=>c.ItemId===id)) throw new Error('Reports with claims cannot be deleted.');
      item.Status='Removed'; persistState(); return envelope({ItemId:id});
    }
  }
  throw new Error(`Demo mode does not recognize ${method} ${path}`);
}
