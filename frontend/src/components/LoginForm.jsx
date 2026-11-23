import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/contextos';

const campo = 'mt-1 h-12 w-full rounded-xl bg-campo px-4 text-base text-black outline-none focus:ring-2 focus:ring-dorado';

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
            <label className="block text-2xl text-white sm:text-[1.7rem]">
                Usuario:
                <input
                    className={campo}
                    value={nombreUsuario}
                    onChange={(e) => setNombreUsuario(e.target.value)}
                    autoComplete="username"
                />
            </label>

            <label className="mt-6 block text-2xl text-white sm:text-[1.7rem]">
                Contraseña:
                <input
                    className={campo}
                    type="password"
                    value={contrasena}
                    onChange={(e) => setContrasena(e.target.value)}
                    autoComplete="current-password"
                />
            </label>

            {error && <p className="mt-4 rounded-lg bg-rojo/90 px-3 py-2 text-sm text-white" role="alert">{error}</p>}

            <div className="mt-10 text-center">
                <button
                    type="submit"
                    disabled={enviando}
                    className="h-12 w-full max-w-xs rounded-xl bg-dorado text-base font-bold uppercase text-white underline transition hover:bg-dorado-claro disabled:opacity-60"
                >
                    {enviando ? 'Entrando...' : 'Iniciar sesion'}
                </button>
            </div>
        </form>
    );
};
