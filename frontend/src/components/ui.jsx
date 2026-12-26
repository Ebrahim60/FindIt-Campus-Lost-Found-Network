import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { fmtDate } from '../hooks.js';

export const Spinner = ({ label = 'Loading…' }) => (
  <div className="state" role="status"><span className="spinner" aria-hidden="true" />{label}</div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="state state-error" role="alert">
    <strong>Something went wrong</strong><span>{message}</span>
    {onRetry && <button className="btn btn-ghost" onClick={onRetry}>Try again</button>}
  </div>
);

export const EmptyState = ({ title, text, action }) => (
  <div className="state"><strong>{title}</strong>{text && <span>{text}</span>}{action}</div>
);

const STATUS_CLASS = { 'Open': 'open', 'Claim Pending': 'pending', 'Resolved': 'resolved', 'Pending': 'pending', 'Approved': 'resolved', 'Rejected': 'rejected', 'Lost': 'lost', 'Found': 'found' };
export const Badge = ({ children }) => <span className={`badge badge-${STATUS_CLASS[children] || 'closed'}`}>{children}</span>;

export function Field({ label, error, hint, children, id }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <small>{hint}</small>}
      {error && <small className="err" role="alert">{error}</small>}
    </div>
  );
}

/** Accessible modal: Escape closes, focus moves inside. */
export function Modal({ title, children, onClose, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <h2>{title}</h2>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
      <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy}
        onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{busy ? 'Working…' : confirmLabel}</button>
    </>}>
      <p>{message}</p>
    </Modal>
  );
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, kind = 'success') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`toast toast-${t.kind}`}>{t.message}</div>)}</div>
    </ToastCtx.Provider>
  );
}

export function ItemThumb({ item }) {
  return <div className={`thumb thumb-empty thumb-${item.ReportType?.toLowerCase()}`} aria-hidden="true">{item.ReportType?.[0]}</div>;
}

/** Item card keeps the original hang-tag design and adds clear, full-width actions. */
export function ItemTag({ item }) {
  const kind = item.ReportType.toLowerCase();
  const isFound = kind === 'found';
  const canClaimFromList = isFound && ['Open', 'Claim Pending'].includes(item.Status);
  return (
    <article className={`tag tag-${kind}`}>
      <Link to={`/items/${item.ItemId}`} className="tag-main-link" aria-label={`View ${item.Title} details`}>
        <span className="tag-stub"><i className="tag-hole" aria-hidden="true" /><span className="tag-kind">{item.ReportType}</span></span>
        <span className="tag-body">
          <span className="tag-top">
            <span className="tag-title">{item.Title}</span>
            <span className="tag-no">No. {String(item.ItemId).padStart(4, '0')}</span>
          </span>
          <span className="tag-meta">
            <span><Icon name="grid" />{item.CategoryName}</span>
            <span><Icon name="pin" />{item.LocationName}</span>
            <span><Icon name="calendar" />{fmtDate(item.EventDate)}</span>
          </span>
          <span className="tag-foot">
            <Badge>{item.Status}</Badge>
            {item.ReporterName && <span>by {item.ReporterName}</span>}
          </span>
        </span>
      </Link>
      <div className="tag-actions">
        {canClaimFromList ? (
          <Link to={`/items/${item.ItemId}`} className="btn btn-claim tag-action-primary">Claim this item</Link>
        ) : (
          <Link to={`/items/${item.ItemId}`} className={`btn ${isFound ? 'btn-found' : 'btn-lost'} tag-action-primary`}>View details</Link>
        )}
      </div>
    </article>
  );
}
