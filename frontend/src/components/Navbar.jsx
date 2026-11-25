import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, CalendarDays, Store, LogIn } from 'lucide-react';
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
            <CalendarDays className="h-3.5 w-3.5 text-dorado" />
            {fechaActual(ahora)} {horaActual(ahora)}
        </span>
    );
};

const enlaces = [
    { href: '/#inicio', label: 'Inicio' },
    { href: '/#catalogo', label: 'Catálogo' },
    { href: '/#nosotros', label: 'Nosotros' },
    { href: '/#mision', label: 'Misión & Visión' }
];

const Logo = ({ to }) => (
    <Link to={to} className="shrink-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-dorado">
        <img src="/img/logo-nav.jpg" alt="L'élégant Chat Noir" className="h-10" />
    </Link>
);

const enlacePublico = 'relative py-1 text-marfil/90 transition hover:text-dorado after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-dorado after:transition hover:after:scale-x-100';

const NavPublico = () => {
    const { isAuthenticated } = useAuth();
    const [abierto, setAbierto] = useState(false);
    const destino = isAuthenticated ? '/panel' : '/login';
    const textoBoton = isAuthenticated ? 'Ir a mi panel' : 'Iniciar Sesión';

    return (
        <header className="sticky top-0 z-40 border-b border-dorado/15 bg-carbon/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
                <Logo to="/" />
                <nav className="hidden items-center gap-7 text-[15px] md:flex">
                    {enlaces.map(e => <a key={e.href} href={e.href} className={enlacePublico}>{e.label}</a>)}
                    <Link to={destino} className="btn-primary px-4 py-2"><LogIn className="h-4 w-4" /> {textoBoton}</Link>
                </nav>
                <button className="btn-icon md:hidden" onClick={() => setAbierto(v => !v)} aria-label="Menú">
                    {abierto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
            </div>
            {abierto && (
                <nav className="flex flex-col gap-1 border-t border-white/10 px-4 pb-4 pt-2 md:hidden">
                    {enlaces.map(e => (
                        <a key={e.href} href={e.href} className="rounded-lg px-3 py-2 text-marfil hover:bg-white/5 hover:text-dorado" onClick={() => setAbierto(false)}>{e.label}</a>
                    ))}
                    <Link to={destino} className="btn-primary mt-2"><LogIn className="h-4 w-4" /> {textoBoton}</Link>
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

    if (pathname === '/login') return null;
    if (!isAuthenticated || pathname === '/') return <NavPublico />;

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
        `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-dorado text-tinta shadow-sm shadow-black/40' : 'text-humo hover:bg-white/5 hover:text-marfil'}`;

    const iniciales = (user.nombre || '?').split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase();

    return (
        <header className="no-print sticky top-0 z-40 border-b border-dorado/20 bg-carbon/95 text-marfil backdrop-blur">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <Logo to="/panel" />

                <div className="hidden items-center gap-4 lg:flex">
                    <div className="flex items-center gap-3">
                        <div className="text-right leading-tight">
                            <p className="text-sm font-semibold">{user.nombre}</p>
                            <p className="text-xs font-semibold text-dorado">{user.rol_nombre} · {user.rol}</p>
                            <p className="text-[11px] text-niebla"><Reloj /></p>
                        </div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dorado/60 bg-tinta font-baskerville text-sm font-bold text-dorado">
                            {iniciales}
                        </div>
                    </div>
                    <button onClick={handleLogout} className="btn border border-white/10 bg-white/5 px-3 py-2 text-humo hover:border-rojo/60 hover:bg-rojo/15 hover:text-rojo-claro" title="Cerrar sesión">
                        <LogOut className="h-4 w-4" /> Salir
                    </button>
                </div>
                <button className="btn-icon lg:hidden" onClick={() => setMenuAbierto(v => !v)} aria-label="Abrir menú">
                    {menuAbierto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
            </div>

            <nav className="hidden border-t border-white/5 bg-tinta/70 lg:block">
                <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 py-2 sm:px-6 lg:px-8">
                    {modulos.map(m => (
                        <NavLink key={m.to} to={m.to} className={linkClass}>
                            <m.icon className="h-4 w-4" /> {m.label}
                        </NavLink>
                    ))}
                    <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-humo">
                        <Store className="h-3.5 w-3.5 text-dorado" /> {user.sucursal}
                    </span>
                </div>
            </nav>

            {menuAbierto && (
                <div className="border-t border-white/10 bg-carbon px-4 pb-4 lg:hidden">
                    <div className="flex items-center gap-3 border-b border-white/10 py-3 text-sm">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dorado/60 bg-tinta font-baskerville text-sm font-bold text-dorado">
                            {iniciales}
                        </div>
                        <div>
                            <p className="font-semibold">{user.nombre}</p>
                            <p className="text-xs font-semibold text-dorado">{user.rol_nombre} · {user.rol}</p>
                            <p className="mt-1 text-xs text-niebla"><Reloj /></p>
                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-humo"><Store className="h-3.5 w-3.5 text-dorado" /> {user.sucursal}</p>
                        </div>
                    </div>
                    <nav className="mt-2 flex flex-col gap-1">
                        {modulos.map(m => (
                            <NavLink key={m.to} to={m.to} className={linkClass} onClick={() => setMenuAbierto(false)}>
                                <m.icon className="h-4 w-4" /> {m.label}
                            </NavLink>
                        ))}
                        <button onClick={handleLogout} className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-rojo-claro hover:bg-rojo/15">
                            <LogOut className="h-4 w-4" /> Cerrar sesión
                        </button>
                    </nav>
                </div>
            )}
        </header>
    );
};
