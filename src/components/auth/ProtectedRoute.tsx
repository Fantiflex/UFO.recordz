import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

type Props = {
  adminOnly?: boolean;
};

export default function ProtectedRoute({
  adminOnly = false,
}: Props) {
  const { session, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Chargement...
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!role || (adminOnly && role !== "admin")) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Accès non autorisé.
      </div>
    );
  }

  return <Outlet />;
}