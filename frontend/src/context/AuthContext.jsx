import { useState, useEffect, useCallback } from 'react';
import { loginApi, logoutApi, getMeApi, TOKEN_KEY } from '../services/api';
import { esAdminRol } from '../utils/format';
import { AuthContext } from './contextos';

const USER_KEY = 'chatnoir_user';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            const saved = localStorage.getItem(USER_KEY);
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
    const [loading, setLoading] = useState(true);

    const limpiarSesion = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setToken(null);
        setUser(null);
    }, []);

    const refreshUser = useCallback(async () => {
        const data = await getMeApi();
        setUser(data.usuario);
        localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
        return data;
    }, []);

    useEffect(() => {
        const verifySession = async () => {
            if (localStorage.getItem(TOKEN_KEY)) {
                try {
                    await refreshUser();
                } catch (err) {
                    console.warn('Sesión no válida o expirada:', err.message);
                    limpiarSesion();
                }
            }
            setLoading(false);
        };
        verifySession();
    }, [refreshUser, limpiarSesion]);

    const login = async (nombre_usuario, contrasena) => {
        const data = await loginApi(nombre_usuario, contrasena);
        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
        setToken(data.token);
        setUser(data.usuario);
        return data;
    };

    const logout = async () => {
        try {
            await logoutApi();
        } finally {
            limpiarSesion();
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            token,
            isAuthenticated: !!user && !!token,
            isAdmin: esAdminRol(user?.rol),
            loading,
            login,
            logout,
            refreshUser
        }}>
            {children}
        </AuthContext.Provider>
    );
};

