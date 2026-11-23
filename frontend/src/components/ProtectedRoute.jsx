import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/contextos';
import { Spinner } from './ui';

export const ProtectedRoute = ({ roles }) => {
    const { user, isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) return <Spinner text="Verificando sesión..." />;

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (roles && !roles.includes(user.rol)) {
        return <Navigate to="/panel" replace />;
    }

    return <Outlet />;
};
