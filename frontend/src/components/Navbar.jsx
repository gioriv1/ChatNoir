import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, CalendarDays, Store } from 'lucide-react';
import { useAuth } from '../context/contextos';
import { useUI } from '../context/contextos';
import { modulosPorRol } from '../config/modulos';
import { fechaActual, horaActual } from '../utils/format';

const Reloj = ({ className = '' }) => {
    const [ahora, setAhora] = useState(() => new Date());
    useEffect(() => {
        const t = setInterval(() => setAhora(new Date()), 1000);
        return () => clearInterval(t);
    }, []);
    return (
        <span className={`inline-flex items-center gap-1.5 tabular-nums ${className}`}>
            <CalendarDays className="h-3.5 w-3.5 text-or-500" />
            {fechaActual(ahora)} {horaActual(ahora)}
        </span>
    );
};

const enlaces = [
    { href: '/#inicio', label: 'Inicio' },
    { href: '/#nosotros', label: 'Nosotros' },
    { href: '/#mision', label: 'Misión & Visión' }
];

const NavPublico = () => {
    const [abierto, setAbierto] = useState(false);
    const enlace = 'text-white underline underline-offset-2 hover:text-dorado';

    return (
        <header className="sticky top-0 z-40 bg-carbon font-open">
            <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-3">
                <a href="/#inicio">
                    <img src="/img/logo-nav.jpg" alt="L'élégant Chat Noir" className="h-9" />
                </a>
                <nav className="hidden items-center gap-5 text-[15px] md:flex">
                    {enlaces.map(e => <a key={e.href} href={e.href} className={enlace}>{e.label}</a>)}
                    <Link to="/login" className="rounded-md bg-dorado px-2 py-0.5 text-white underline underline-offset-2 hover:bg-dorado-claro">
                        Iniciar Sesión
                    </Link>
                </nav>
                <button className="text-white md:hidden" onClick={() => setAbierto(v => !v)} aria-label="Menú">
                    {abierto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
            </div>
            {abierto && (
                <nav className="flex flex-col gap-3 px-4 pb-4 text-[15px] md:hidden">
                    {enlaces.map(e => <a key={e.href} href={e.href} className={enlace} onClick={() => setAbierto(false)}>{e.label}</a>)}
                    <Link to="/login" className="self-start rounded-md bg-dorado px-2 py-0.5 text-white underline">Iniciar Sesión</Link>
                </nav>
            )}
        </header>
    );
};

export const Navbar = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const { pathname } = useLocation();
    const { confirm } = useUI();
    const navigate = useNavigate();
    const [menuAbierto, setMenuAbierto] = useState(false);

    if (!isAuthenticated) return pathname === '/login' ? null : <NavPublico />;

    const modulos = modulosPorRol(user.rol);

    const handleLogout = async () => {
        const ok = await confirm({
            title: 'Cerrar sesión',
            message: '¿Deseas salir del sistema? Tendrás que volver a escribir tu usuario y contraseña para entrar.',
            confirmText: 'Sí, cerrar sesión'
        });
        if (!ok) return;
        setMenuAbierto(false);
        await logout();
        navigate('/');
    };

    const linkClass = ({ isActive }) =>
        `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-or-500 text-noir-950' : 'text-noir-200 hover:bg-noir-800 hover:text-ivoire'}`;

    return (
        <header className="no-print sticky top-0 z-40 border-b border-or-500/20 bg-noir-900 text-ivoire">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <Link to="/panel">
                    <img src="/img/logo-nav.jpg" alt="L'élégant Chat Noir" className="h-10" />
                </Link>

                    <div className="hidden items-center gap-4 lg:flex">
                        <div className="text-right leading-tight">
                            <p className="text-sm font-semibold">{user.nombre}</p>
                            <p className="text-xs text-or-400">{user.rol_nombre} · {user.rol}</p>
                            <p className="text-[11px] text-noir-300"><Reloj /></p>
                        </div>
                        <button onClick={handleLogout} className="btn border border-noir-700 bg-noir-800 px-3 py-2 text-noir-100 hover:border-red-500/50 hover:bg-red-950/60 hover:text-red-300" title="Cerrar sesión">
                            <LogOut className="h-4 w-4" /> Salir
                        </button>
                    </div>
                    <button className="btn-icon text-ivoire hover:bg-noir-800 hover:text-ivoire lg:hidden" onClick={() => setMenuAbierto(v => !v)} aria-label="Abrir menú">
                        {menuAbierto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
            </div>

                <nav className="hidden border-t border-noir-800 bg-noir-950/40 lg:block">
                    <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 py-2 sm:px-6 lg:px-8">
                        {modulos.map(m => (
                            <NavLink key={m.to} to={m.to} className={linkClass}>
                                <m.icon className="h-4 w-4" /> {m.label}
                            </NavLink>
                        ))}
                        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-noir-300">
                            <Store className="h-3.5 w-3.5 text-or-500" /> {user.sucursal}
                        </span>
                    </div>
                </nav>

                {menuAbierto && (
                    <div className="border-t border-noir-800 bg-noir-900 px-4 pb-4 lg:hidden">
                        <div className="border-b border-noir-800 py-3 text-sm">
                            <p className="font-semibold">{user.nombre}</p>
                            <p className="text-xs text-or-400">{user.rol_nombre} · {user.rol}</p>
                            <p className="mt-1 text-xs text-noir-300"><Reloj /></p>
                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-noir-300"><Store className="h-3.5 w-3.5 text-or-500" /> {user.sucursal}</p>
                        </div>
                        <nav className="mt-2 flex flex-col gap-1">
                            {modulos.map(m => (
                                <NavLink key={m.to} to={m.to} className={linkClass} onClick={() => setMenuAbierto(false)}>
                                    <m.icon className="h-4 w-4" /> {m.label}
                                </NavLink>
                            ))}
                            <button onClick={handleLogout} className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-950/60">
                                <LogOut className="h-4 w-4" /> Cerrar sesión
                            </button>
                        </nav>
                    </div>
                )}
        </header>
    );
};
