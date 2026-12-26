import { Link } from 'react-router-dom';
import { Badge, ItemThumb } from './ui.jsx';
import { fmtDate } from '../hooks.js';

export default function ItemTable({ items, renderActions, showReporter }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Item</th><th>Type</th><th>Category</th><th>Location</th><th>Date</th><th>Status</th>{showReporter && <th>Reporter</th>}{renderActions && <th>Actions</th>}</tr></thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.ItemId}>
              <td><div className="cell-item"><ItemThumb item={i} /><Link className="title" to={`/items/${i.ItemId}`}>{i.Title}</Link></div></td>
              <td><Badge>{i.ReportType}</Badge></td>
              <td>{i.CategoryName}</td><td>{i.LocationName}</td><td>{fmtDate(i.EventDate)}</td>
              <td><Badge>{i.Status}</Badge></td>
              {showReporter && <td>{i.ReporterName}</td>}
              {renderActions && <td><div className="row">{renderActions(i)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
