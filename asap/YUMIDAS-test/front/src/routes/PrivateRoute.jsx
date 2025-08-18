import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null; // 필요하면 로딩 UI
  return user ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
