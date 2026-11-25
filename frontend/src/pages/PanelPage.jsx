import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Store, BadgeCheck, IdCard } from 'lucide-react';
import { useAuth } from '../context/contextos';
import { modulosPorRol } from '../config/modulos';
import { getComprasApi } from '../services/api';

export const PanelPage = () => {
    const { user, isAdmin } = useAuth();
    const [pendientes, setPendientes] = useState(null);

    useEffect(() => {
        if (!isAdmin) return;
        getComprasApi({ estatus: 'PENDIENTE' })
            .then(data => setPendientes(data.total))
            .catch(() => setPendientes(null));
    }, [isAdmin]);

    const modulos = modulosPorRol(user.rol).filter(m => m.enMenuInicio !== false);
    const hora = new Date().getHours();
    const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
    const [primerNombre, ...resto] = (user.nombre || '').split(' ');

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="card overflow-hidden">
                <div className="relative bg-[url('/img/tienda.jpg')] bg-cover bg-center">
                    <div className="absolute inset-0 bg-gradient-to-r from-tinta via-tinta/85 to-tinta/40" />
                    <div className="relative grid items-center gap-6 px-6 py-10 sm:px-10 md:grid-cols-[1fr_auto]">
                        <div>
                            <p className="font-baskerville text-lg italic text-humo">{saludo},</p>
                            <h1 className="titulo-gato mt-2 text-5xl text-marfil sm:text-6xl">
                                <span className="text-dorado">{primerNombre}</span> {resto.join(' ')}
                            </h1>
                            <div className="mt-6 flex flex-wrap gap-2 text-sm">
                                <span className="inline-flex items-center gap-2 rounded-full bg-dorado px-3 py-1 font-semibold text-tinta">
                                    <BadgeCheck className="h-4 w-4" /> {user.rol_nombre} ({user.rol})
                                </span>
                                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-marfil">
                                    <Store className="h-4 w-4 text-dorado" /> {user.sucursal}
                                </span>
                                {user.codigo_empleado && (
                                    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/30 px-3 py-1 font-mono text-marfil">
                                        <IdCard className="h-4 w-4 text-dorado" /> {user.codigo_empleado}
                                    </span>
                                )}
                            </div>
                        </div>
                        <img src="/img/logo.jpg" alt="" className="hidden h-40 w-40 rounded-2xl border border-dorado/30 object-cover shadow-tarjeta md:block" />
                    </div>
                </div>
                {isAdmin && pendientes > 0 && (
                    <Link to="/compras" className="flex items-center justify-between gap-3 border-t border-dorado/30 bg-dorado/10 px-6 py-3 text-sm font-semibold text-marfil transition hover:bg-dorado/20 sm:px-10">
                        <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-dorado" /> Tienes {pendientes} pedido(s) de compra PENDIENTE(S) por atender.</span>
                        <ArrowRight className="h-4 w-4 text-dorado" />
                    </Link>
                )}
            </div>

            <h2 className="titulo-gato mt-12 text-4xl">
                <span className="text-dorado">¿Qué deseas</span> <span className="text-rojo-claro">hacer?</span>
            </h2>
            <p className="mt-2 text-sm text-humo">Estas son las operaciones disponibles para tu tipo de usuario. Elige una para comenzar.</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {modulos.map(m => (
                    <Link key={m.to} to={m.to} className="card group relative flex flex-col overflow-hidden p-6 transition hover:-translate-y-1 hover:border-dorado/50">
                        <div className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-dorado to-rojo transition group-hover:scale-x-100" />
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-dorado/40 bg-tinta text-dorado transition group-hover:bg-dorado group-hover:text-tinta">
                            <m.icon className="h-6 w-6" />
                        </div>
                        <h3 className="mt-4 font-baskerville text-lg font-bold text-marfil">{m.label}</h3>
                        <p className="mt-1 flex-1 text-sm text-humo">{(isAdmin && m.descripcionAdmin) || m.descripcion}</p>
                        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-dorado">
                            Entrar <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
};
