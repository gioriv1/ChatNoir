import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Store, BadgeCheck } from 'lucide-react';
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

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="card overflow-hidden">
                <div className="bg-noir-900 px-6 py-8 text-ivoire sm:px-8">
                    <p className="text-sm text-or-400">{saludo},</p>
                    <h1 className="font-display text-3xl font-semibold sm:text-4xl">{user.nombre}</h1>
                    <div className="mt-4 flex flex-wrap gap-3 text-sm">
                        <span className="inline-flex items-center gap-2 rounded-full bg-or-500 px-3 py-1 font-semibold text-noir-950">
                            <BadgeCheck className="h-4 w-4" /> {user.rol_nombre} ({user.rol})
                        </span>
                        <span className="inline-flex items-center gap-2 rounded-full border border-noir-600 px-3 py-1 text-noir-200">
                            <Store className="h-4 w-4 text-or-400" /> {user.sucursal}
                        </span>
                        {user.codigo_empleado && (
                            <span className="inline-flex items-center gap-2 rounded-full border border-noir-600 px-3 py-1 text-noir-200">
                                Código: {user.codigo_empleado}
                            </span>
                        )}
                    </div>
                </div>
                {isAdmin && pendientes > 0 && (
                    <Link to="/compras" className="flex items-center justify-between gap-3 border-t border-or-200 bg-or-100 px-6 py-3 text-sm font-semibold text-noir-800 hover:bg-or-200 sm:px-8">
                        <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-or-700" /> Tienes {pendientes} pedido(s) de compra PENDIENTE(S) por atender.</span>
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                )}
            </div>

            <h2 className="mt-10 font-display text-2xl font-semibold">¿Qué deseas hacer?</h2>
            <p className="mt-1 text-sm text-noir-500">Estas son las operaciones disponibles para tu tipo de usuario. Elige una para comenzar.</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {modulos.map(m => (
                    <Link key={m.to} to={m.to} className="card group flex flex-col p-6 transition hover:-translate-y-0.5 hover:border-or-400 hover:shadow-md">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-noir-900 text-or-400 transition group-hover:bg-or-500 group-hover:text-noir-950">
                            <m.icon className="h-6 w-6" />
                        </div>
                        <h3 className="mt-4 text-lg font-semibold">{m.label}</h3>
                        <p className="mt-1 flex-1 text-sm text-noir-500">{(isAdmin && m.descripcionAdmin) || m.descripcion}</p>
                        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-or-700">
                            Entrar <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
};
