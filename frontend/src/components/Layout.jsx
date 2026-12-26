
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Icon from './Icon.jsx';

const MAIN = [['/', 'Overview', 'home'], ['/browse', 'Explore reports', 'compass'], ['/report/new', 'Create a report', 'plus']];
const MINE = [['/my-reports', 'My reports', 'folder'], ['/my-claims', 'My claims', 'check'], ['/review', 'Claim reviews', 'inbox']];
const MORE = [['/insights', 'Campus insights', 'chart']];
export default function Layout() {
  const { user, logout, isDemo, demoRole, switchDemoRole, resetDemo } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // Close after navigation, Escape, or any pointer interaction outside the drawer.
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const sidebar = document.getElementById('primary-sidebar');
    const menuButton = document.querySelector('.menu-btn');
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false); };
    const onPointerDown = (event) => {
      if (sidebar?.contains(event.target) || menuButton?.contains(event.target)) return;
      setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [open]);
  const more = user.role === 'admin' ? [...MORE, ['/admin', 'Administration', 'shield']] : MORE;
  const initials = user.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const group = (title, links) => (
    <div className="nav-group">
      {title && <span className="nav-title">{title}</span>}
      {links.map(([to, label, icon]) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Icon name={icon} /><span>{label}</span>
        </NavLink>
      ))}
    </div>
  );
  return (
    <div className="shell">
      <a href="#main" className="skip">Skip to content</a>
      <aside id="primary-sidebar" className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand-row"><div className="brand"><span className="brand-mark"><Icon name="search" /></span><span>find<span>it</span></span><small>CAMPUS EXCHANGE</small></div><button className="sidebar-close" type="button" aria-label="Close navigation" onPointerDown={(event) => { event.stopPropagation(); setOpen(false); }} onClick={() => setOpen(false)}>×</button></div>
        <div className="workspace-chip"><span className="workspace-dot" /> VAR​ENDRA UNIVERSITY</div>
        <nav aria-label="Main navigation">
          {group('WORKSPACE', MAIN)}
          {group('YOUR ACTIVITY', MINE)}
          {group('DISCOVER', more)}
        </nav>
        <div className="sidebar-bottom">
          {isDemo && <div className="demo-panel">
            <div className="demo-label"><span className="demo-live" /> DEMO ENVIRONMENT</div>
            <div className="role-switch" aria-label="Demo role">
              <button className={demoRole === 'student' ? 'selected' : ''} onClick={async () => { await switchDemoRole('student'); nav('/'); }}>Student</button>
              <button className={demoRole === 'admin' ? 'selected' : ''} onClick={async () => { await switchDemoRole('admin'); nav('/admin'); }}>Admin</button>
            </div>
            <button className="reset-demo btn-reset" onClick={resetDemo}>↻ Reset demo data</button>
          </div>}
          <div className="sidebar-help"><span className="help-icon">?</span><span><b>Need a hand?</b><small>Find your way back to what matters.</small></span></div>
          <p className="sidebar-foot">FindIt · Campus Lost & Found<br/>Made for a connected campus.</p>
        </div>
      </aside>
      <div className={`scrim ${open ? 'show' : ''}`} aria-hidden="true" onPointerDown={() => setOpen(false)} onClick={() => setOpen(false)} />
      <div className="main-col">
        <header className="topbar">
          <button className={`btn btn-ghost btn-sm menu-btn ${open ? 'is-open' : ''}`} aria-label={open ? 'Close navigation' : 'Open navigation'} aria-controls="primary-sidebar" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="menu" /></button>
          <div className="topbar-context"><span className="topbar-kicker">CAMPUS LOST & FOUND</span><span className="topbar-divider">/</span><span>{user.role === 'admin' ? 'Administration workspace' : 'Student workspace'}</span></div>
          <div className="topbar-right">
            {isDemo && <span className="demo-pill"><i /> Demo mode</span>}
            <details className="usermenu">
              <summary><span className="avatar">{initials}</span><span className="who">{user.fullName}<small>{user.role === 'admin' ? 'Administrator' : 'Student account'}</small></span><span className="user-chevron">⌄</span></summary>
              <div><span className="muted">{user.email}</span><button className="btn btn-ghost btn-sm" onClick={() => { logout(); nav('/login'); }}>Sign out</button></div>
            </details>
          </div>
        </header>
        <main id="main" className="content"><Outlet /></main>
        <footer className="app-footer"><span>© 2026 FindIt Campus Network</span><span>Helping good things find their way home.</span></footer>
      </div>
    </div>
  );
}
