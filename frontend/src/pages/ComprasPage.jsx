import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, Plus, Search, Eye, CheckCircle2, Ban, Trash2, X, Save, FileBarChart, Store, User, Clock } from 'lucide-react';
import { useAuth } from '../context/contextos';
import { useUI } from '../context/contextos';
import {
    getComprasApi,
    getCompraByIdApi,
    crearCompraApi,
    atenderCompraApi,
    cancelarCompraApi,
    eliminarCompraApi,
    getProductosApi
} from '../services/api';
import { PageHeader, Modal, Field, Spinner, EmptyState, EstatusCompraBadge, Dato, SectionTitle } from '../components/ui';
import { SelectorProducto } from '../components/SelectorProducto';
import { money, formatFechaHora, fechaHoraActual, aNumero } from '../utils/format';

const IVA = 0.16;
const r2 = (n) => Math.round(n * 100) / 100;

const ESTATUS = [
    { value: 'PENDIENTE', label: 'Pendientes' },
    { value: 'ATENDIDA', label: 'Atendidas' },
    { value: 'CANCELADA', label: 'Canceladas' },
    { value: 'ELIMINADA', label: 'Eliminadas' },
    { value: 'TODOS', label: 'Todas' }
];

const FILTROS_INICIALES = { estatus: 'PENDIENTE', q: '', fecha_inicio: '', fecha_fin: '' };

export const ComprasPage = () => {
    const { user } = useAuth();
    const { notify, confirm } = useUI();
    const [compras, setCompras] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState(FILTROS_INICIALES);
    const [filtros, setFiltros] = useState(FILTROS_INICIALES);
    const [detalle, setDetalle] = useState(null);
    const [nuevoAbierto, setNuevoAbierto] = useState(false);
    const [productos, setProductos] = useState([]);
    const [lineas, setLineas] = useState([]);
    const [observaciones, setObservaciones] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [ahora, setAhora] = useState(fechaHoraActual());

    const [version, setVersion] = useState(0);
    const cargar = useCallback(() => setVersion(v => v + 1), []);

    useEffect(() => {
        let activo = true;
        getComprasApi(filtros)
            .then(data => { if (activo) setCompras(data.compras); })
            .catch(err => { if (activo) notify(err.message, 'error'); })
            .finally(() => { if (activo) setLoading(false); });
        return () => { activo = false; };
    }, [filtros, notify, version]);

    useEffect(() => {
        if (!nuevoAbierto) return;
        const t = setInterval(() => setAhora(fechaHoraActual()), 1000);
        return () => clearInterval(t);
    }, [nuevoAbierto]);

    const aplicarFiltros = (e) => {
        e.preventDefault();
        if (form.fecha_inicio && form.fecha_fin && form.fecha_inicio > form.fecha_fin) {
            notify('La fecha inicial no puede ser mayor que la fecha final.', 'warning');
            return;
        }
        setFiltros({ ...form });
    };

    const limpiar = () => {
        setForm(FILTROS_INICIALES);
        setFiltros(FILTROS_INICIALES);
    };

    const cambiarEstatusFiltro = (estatus) => {
        const nuevos = { ...form, estatus };
        setForm(nuevos);
        setFiltros(nuevos);
    };

    const verDetalle = async (c) => {
        try {
            setDetalle(await getCompraByIdApi(c.id_compra));
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const cerrarDetalle = useCallback(() => setDetalle(null), []);
    const cerrarNuevo = useCallback(() => setNuevoAbierto(false), []);

    const atender = async (compra) => {
        const ok = await confirm({
            title: `Atender pedido #${compra.id_compra}`,
            message: 'Al confirmar, el pedido cambiará a ATENDIDA y se sumarán las cantidades al stock de la sucursal. Esta acción no se puede deshacer.',
            confirmText: 'Sí, atender pedido'
        });
        if (!ok) return;
        try {
            const data = await atenderCompraApi(compra.id_compra);
            notify(data.mensaje);
            setDetalle(null);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const cancelar = async (compra) => {
        const ok = await confirm({
            title: `Cancelar pedido #${compra.id_compra}`,
            message: 'El pedido quedará CANCELADO y ya no podrá atenderse.',
            confirmText: 'Sí, cancelar pedido',
            danger: true
        });
        if (!ok) return;
        try {
            const data = await cancelarCompraApi(compra.id_compra);
            notify(data.mensaje);
            setDetalle(null);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const eliminar = async (compra) => {
        const ok = await confirm({
            title: `Eliminar pedido #${compra.id_compra}`,
            message: 'El pedido quedará marcado como ELIMINADO. Podrás seguir consultándolo con el filtro "Eliminadas".',
            confirmText: 'Sí, eliminar',
            danger: true
        });
        if (!ok) return;
        try {
            const data = await eliminarCompraApi(compra.id_compra);
            notify(data.mensaje);
            setDetalle(null);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const abrirNuevo = async () => {
        setLineas([]);
        setObservaciones('');
        setNuevoAbierto(true);
        try {
            const data = await getProductosApi();
            setProductos(data.productos);
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const agregarLinea = (p) => {
        if (lineas.some(l => l.id_producto === p.id_producto)) {
            notify(`"${p.nombre}" ya está en el pedido. Cambia la cantidad en la tabla.`, 'info');
            return;
        }
        setLineas([...lineas, { id_producto: p.id_producto, nombre: p.nombre, marca: p.marca, cantidad: 1, precio_compra: aNumero(p.precio_inventario) }]);
    };

    const actualizarLinea = (id, campo, valor) =>
        setLineas(lineas.map(l => (l.id_producto === id ? { ...l, [campo]: valor } : l)));

    const subtotal = r2(lineas.reduce((acc, l) => acc + (Number(l.cantidad) || 0) * (Number(l.precio_compra) || 0), 0));
    const iva = r2(subtotal * IVA);
    const total = r2(subtotal + iva);

    const guardarCompra = async () => {
        if (lineas.length === 0) return notify('Agrega al menos un producto al pedido.', 'warning');
        const invalida = lineas.find(l => !Number.isInteger(Number(l.cantidad)) || Number(l.cantidad) <= 0 || Number(l.precio_compra) < 0 || l.precio_compra === '');
        if (invalida) return notify(`Revisa la cantidad y el precio de "${invalida.nombre}".`, 'warning');
        try {
            setGuardando(true);
            const data = await crearCompraApi({
                productos: lineas.map(l => ({ id_producto: l.id_producto, cantidad: Number(l.cantidad), precio_compra: Number(l.precio_compra) })),
                observaciones
            });
            notify(data.mensaje);
            setNuevoAbierto(false);
            cambiarEstatusFiltro('PENDIENTE');
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setGuardando(false);
        }
    };

    const renderAcciones = (c, conTexto = false) => (
        <>
            {c.estatus === 'PENDIENTE' && (
                <>
                    <button className={conTexto ? 'btn-gold' : 'btn-icon hover:bg-emerald-50 hover:text-emerald-700'} title="Atender pedido" onClick={() => (conTexto ? atender(c) : verDetalle(c))}>
                        <CheckCircle2 className="h-4 w-4" /> {conTexto && 'Atender pedido'}
                    </button>
                    <button className={conTexto ? 'btn-outline' : 'btn-icon'} title="Cancelar pedido" onClick={() => cancelar(c)}>
                        <Ban className="h-4 w-4" /> {conTexto && 'Cancelar'}
                    </button>
                </>
            )}
            {(c.estatus === 'PENDIENTE' || c.estatus === 'CANCELADA') && (
                <button className={conTexto ? 'btn-danger' : 'btn-icon hover:bg-red-50 hover:text-red-700'} title="Eliminar pedido" onClick={() => eliminar(c)}>
                    <Trash2 className="h-4 w-4" /> {conTexto && 'Eliminar'}
                </button>
            )}
        </>
    );

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <PageHeader
                icon={Truck}
                title="Pedidos de compra"
                description="Control y seguimiento de los pedidos de compra a proveedores."
                actions={
                    <>
                        <Link to="/compras/reporte" className="btn-outline"><FileBarChart className="h-4 w-4" /> Reporte de compras</Link>
                        <button className="btn-gold" onClick={abrirNuevo}><Plus className="h-4 w-4" /> Nuevo pedido</button>
                    </>
                }
                help={<>Por defecto se muestran los pedidos <strong>PENDIENTES</strong>. Para atender uno, presiona <CheckCircle2 className="inline h-4 w-4" />: primero verás los productos del pedido y después podrás confirmarlo. Al atenderlo, el stock aumenta automáticamente.</>}
            />

            <div className="mb-4 flex flex-wrap gap-2">
                {ESTATUS.map(e => (
                    <button
                        key={e.value}
                        onClick={() => cambiarEstatusFiltro(e.value)}
                        className={`rounded-full px-4 py-2 text-sm font-semibold transition ${filtros.estatus === e.value ? 'bg-noir-900 text-ivoire' : 'border border-noir-200 bg-white text-noir-600 hover:border-noir-400'}`}
                    >
                        {e.label}
                    </button>
                ))}
            </div>

            <div className="card mb-4 p-4">
                <form onSubmit={aplicarFiltros} className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
                    <Field label="Buscar en cualquier campo">
                        <input className="input" value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} placeholder="Folio, producto, sucursal, empleado, total..." />
                    </Field>
                    <Field label="Desde">
                        <input type="date" className="input" value={form.fecha_inicio} onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })} />
                    </Field>
                    <Field label="Hasta">
                        <input type="date" className="input" value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} />
                    </Field>
                    <div className="flex items-end gap-2">
                        <button className="btn-primary"><Search className="h-4 w-4" /> Buscar</button>
                        <button type="button" className="btn-outline" onClick={limpiar} title="Quitar filtros"><X className="h-4 w-4" /></button>
                    </div>
                </form>
            </div>

            <div className="card overflow-hidden">
                {loading ? <Spinner text="Cargando pedidos..." /> : compras.length === 0 ? (
                    <EmptyState title="No hay pedidos con estos filtros" message="Cambia el estatus o el rango de fechas, o registra un nuevo pedido." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-base">
                            <thead>
                                <tr>
                                    <th>Folio</th>
                                    <th>Fecha</th>
                                    <th>Sucursal</th>
                                    <th>Solicitó</th>
                                    <th>Productos</th>
                                    <th className="text-center">Piezas</th>
                                    <th className="text-right">Subtotal</th>
                                    <th className="text-right">IVA</th>
                                    <th className="text-right">Total</th>
                                    <th>Estatus</th>
                                    <th className="text-center">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {compras.map(c => (
                                    <tr key={c.id_compra}>
                                        <td className="font-semibold">#{c.id_compra}</td>
                                        <td className="whitespace-nowrap font-mono text-xs">{formatFechaHora(c.fecha)}</td>
                                        <td>{c.sucursal}</td>
                                        <td>{c.solicitante}</td>
                                        <td className="max-w-64"><p className="line-clamp-2 text-xs">{c.productos}</p></td>
                                        <td className="text-center">{c.articulos}</td>
                                        <td className="whitespace-nowrap text-right">{money(c.subtotal)}</td>
                                        <td className="whitespace-nowrap text-right">{money(c.iva)}</td>
                                        <td className="whitespace-nowrap text-right font-semibold">{money(c.total)}</td>
                                        <td><EstatusCompraBadge estatus={c.estatus} /></td>
                                        <td>
                                            <div className="flex justify-center gap-1">
                                                <button className="btn-icon" title="Ver detalle" onClick={() => verDetalle(c)}><Eye className="h-4 w-4" /></button>
                                                {renderAcciones(c)}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            {!loading && <p className="mt-3 text-sm text-noir-500">{compras.length} pedido(s) encontrados.</p>}

            <Modal
                open={!!detalle}
                onClose={cerrarDetalle}
                title={`Pedido de compra #${detalle?.compra.id_compra ?? ''}`}
                subtitle={detalle && formatFechaHora(detalle.compra.fecha)}
                footer={detalle && (
                    <>
                        <button className="btn-outline" onClick={cerrarDetalle}>Cerrar</button>
                        {renderAcciones(detalle.compra, true)}
                    </>
                )}
            >
                {detalle && (
                    <>
                        {detalle.compra.estatus === 'PENDIENTE' && (
                            <div className="mb-4 rounded-xl border border-or-200 bg-or-100/60 px-4 py-3 text-sm">
                                Revisa los productos del pedido. Si todo es correcto, presiona <strong>“Atender pedido”</strong> para sumarlos al stock de <strong>{detalle.compra.sucursal}</strong>.
                            </div>
                        )}
                        <dl className="grid gap-4 sm:grid-cols-4">
                            <Dato label="Estatus"><EstatusCompraBadge estatus={detalle.compra.estatus} /></Dato>
                            <Dato label="Sucursal">{detalle.compra.sucursal}</Dato>
                            <Dato label="Solicitó">{detalle.compra.solicitante} ({detalle.compra.nombre_usuario})</Dato>
                            <Dato label="Fecha">{formatFechaHora(detalle.compra.fecha)}</Dato>
                            {detalle.compra.fecha_atencion && <Dato label="Atendida">{formatFechaHora(detalle.compra.fecha_atencion)} por {detalle.compra.atendida_por}</Dato>}
                            {detalle.compra.observaciones && <Dato label="Observaciones" className="sm:col-span-3">{detalle.compra.observaciones}</Dato>}
                        </dl>
                        <SectionTitle>Productos requeridos</SectionTitle>
                        <div className="overflow-x-auto rounded-xl border border-noir-100">
                            <table className="table-base">
                                <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th>Código</th>
                                        <th className="text-center">Cantidad</th>
                                        <th className="text-right">Precio de compra</th>
                                        <th className="text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {detalle.detalles.map(d => (
                                        <tr key={d.id_detalle_compra}>
                                            <td><p className="font-semibold">{d.nombre}</p><p className="text-xs text-noir-500">{[d.marca, d.presentacion].filter(Boolean).join(' · ')}</p></td>
                                            <td className="font-mono text-xs">{d.codigo_barras || '—'}</td>
                                            <td className="text-center font-semibold">{d.cantidad}</td>
                                            <td className="text-right">{money(d.precio_compra)}</td>
                                            <td className="text-right">{money(d.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="mt-4 ml-auto w-full max-w-xs space-y-1 text-sm">
                            <div className="flex justify-between"><span>Subtotal</span><span>{money(detalle.compra.subtotal)}</span></div>
                            <div className="flex justify-between"><span>IVA (16%)</span><span>{money(detalle.compra.iva)}</span></div>
                            <div className="flex justify-between border-t border-noir-200 pt-1 text-base font-bold"><span>Total</span><span>{money(detalle.compra.total)}</span></div>
                        </div>
                    </>
                )}
            </Modal>

            <Modal
                open={nuevoAbierto}
                onClose={cerrarNuevo}
                title="Nuevo pedido de compra"
                subtitle="La sucursal, el empleado, la fecha y la hora se registran automáticamente."
                size="xl"
                footer={
                    <>
                        <button className="btn-outline" onClick={cerrarNuevo}>Cancelar</button>
                        <button className="btn-primary" onClick={guardarCompra} disabled={guardando || lineas.length === 0}>
                            <Save className="h-4 w-4" /> {guardando ? 'Guardando...' : 'Registrar pedido'}
                        </button>
                    </>
                }
            >
                <div className="mb-5 grid gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-xl bg-noir-50 px-4 py-3"><Store className="h-5 w-5 text-or-600" /><Dato label="Sucursal">{user.sucursal}</Dato></div>
                    <div className="flex items-center gap-3 rounded-xl bg-noir-50 px-4 py-3"><User className="h-5 w-5 text-or-600" /><Dato label="Empleado">{user.nombre}</Dato></div>
                    <div className="flex items-center gap-3 rounded-xl bg-noir-50 px-4 py-3"><Clock className="h-5 w-5 text-or-600" /><Dato label="Fecha y hora"><span className="font-mono">{ahora}</span></Dato></div>
                </div>

                <Field label="1. Busca y agrega los productos" hint="Escribe al menos una letra y elige el producto de la lista.">
                    <SelectorProducto productos={productos} onSelect={agregarLinea} />
                </Field>

                <SectionTitle>2. Indica cantidad y precio de compra</SectionTitle>
                {lineas.length === 0 ? (
                    <EmptyState title="El pedido está vacío" message="Usa el buscador de arriba para agregar productos." />
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-noir-100">
                        <table className="table-base">
                            <thead>
                                <tr>
                                    <th>Producto</th>
                                    <th className="w-32">Cantidad</th>
                                    <th className="w-40">Precio de compra</th>
                                    <th className="text-right">Subtotal</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {lineas.map(l => (
                                    <tr key={l.id_producto}>
                                        <td><p className="font-semibold">{l.nombre}</p><p className="text-xs text-noir-500">{l.marca}</p></td>
                                        <td><input type="number" min="1" step="1" className="input" value={l.cantidad} onChange={(e) => actualizarLinea(l.id_producto, 'cantidad', e.target.value)} /></td>
                                        <td><input type="number" min="0" step="0.01" className="input" value={l.precio_compra} onChange={(e) => actualizarLinea(l.id_producto, 'precio_compra', e.target.value)} /></td>
                                        <td className="whitespace-nowrap text-right font-semibold">{money((Number(l.cantidad) || 0) * (Number(l.precio_compra) || 0))}</td>
                                        <td><button className="btn-icon hover:bg-red-50 hover:text-red-700" title="Quitar del pedido" onClick={() => setLineas(lineas.filter(x => x.id_producto !== l.id_producto))}><X className="h-4 w-4" /></button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="mt-5 grid gap-4 md:grid-cols-[1fr_280px]">
                    <Field label="Observaciones (opcional)">
                        <textarea className="input min-h-20" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={255} placeholder="Ej. Proveedor, urgencia, notas..." />
                    </Field>
                    <div className="space-y-1 rounded-xl bg-noir-900 p-4 text-sm text-ivoire">
                        <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                        <div className="flex justify-between"><span>IVA (16%)</span><span>{money(iva)}</span></div>
                        <div className="flex justify-between border-t border-noir-700 pt-2 text-lg font-bold text-or-400"><span>Total</span><span>{money(total)}</span></div>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
