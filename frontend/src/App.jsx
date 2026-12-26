
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import { Login, Register } from './pages/AuthPages.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Browse from './pages/Browse.jsx';
import ItemDetail from './pages/ItemDetail.jsx';
import ItemForm from './pages/ItemForm.jsx';
import MyReports from './pages/MyReports.jsx';
import MyClaims from './pages/MyClaims.jsx';
import ReviewClaims from './pages/ReviewClaims.jsx';
import Insights from './pages/Insights.jsx';
import Admin from './pages/Admin.jsx';

function Protected({ children, admin }) {
  const { user, loading, isDemo } = useAuth();
  const loc = useLocation();
  if (isDemo) {
    if (admin && user?.role !== 'admin') return <Navigate to="/" replace />;
    return children;
  }
  if (loading) return <Spinner label="Checking your session…" />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="browse" element={<Browse />} />
        <Route path="items/:id" element={<ItemDetail />} />
        <Route path="report/new" element={<ItemForm />} />
        <Route path="items/:id/edit" element={<ItemForm />} />
        <Route path="my-reports" element={<MyReports />} />
        <Route path="my-claims" element={<MyClaims />} />
        <Route path="review" element={<ReviewClaims />} />
        <Route path="insights" element={<Insights />} />
        <Route path="admin" element={<Protected admin><Admin /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
