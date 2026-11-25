import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/contextos';

const campo = 'input mt-2 h-12 px-4 text-base';

export const LoginForm = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [nombreUsuario, setNombreUsuario] = useState('');
    const [contrasena, setContrasena] = useState('');
    const [error, setError] = useState('');
    const [enviando, setEnviando] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!nombreUsuario.trim() || !contrasena) {
            setError('Escribe tu usuario y tu contraseña.');
            return;
        }
        try {
            setEnviando(true);
            await login(nombreUsuario.trim(), contrasena);
            navigate(location.state?.from?.pathname || '/panel', { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setEnviando(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="mt-8" noValidate>
            <label className="block text-xl text-marfil sm:text-2xl">
                Usuario:
                <input
                    className={campo}
                    value={nombreUsuario}
                    onChange={(e) => setNombreUsuario(e.target.value)}
                    autoComplete="username"
                />
            </label>

            <label className="mt-6 block text-xl text-marfil sm:text-2xl">
                Contraseña:
                <input
                    className={campo}
                    type="password"
                    value={contrasena}
                    onChange={(e) => setContrasena(e.target.value)}
                    autoComplete="current-password"
                />
            </label>

            {error && <p className="mt-5 rounded-xl border border-rojo/50 bg-rojo/20 px-4 py-2.5 text-sm font-medium text-rojo-claro" role="alert">{error}</p>}

            <div className="mt-10 text-center">
                <button
                    type="submit"
                    disabled={enviando}
                    className="btn-gold h-12 w-full max-w-xs text-base font-bold"
                >
                    {enviando ? 'Entrando...' : 'Iniciar sesión'}
                </button>
            </div>
        </form>
    );
};
