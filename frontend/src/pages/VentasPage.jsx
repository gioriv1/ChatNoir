import { useCallback, useEffect, useState } from 'react';
import { ShoppingCart, Plus, Search, Eye, Ban, X, Save, Store, User, Clock, UserPlus, Minus } from 'lucide-react';
import { useAuth } from '../context/contextos';
import { useUI } from '../context/contextos';
import {
    getVentasApi,
    getVentaByIdApi,
    crearVentaApi,
    cancelarVentaApi,
    getProductosApi,
    getClientesApi,
    crearClienteApi
} from '../services/api';
import { PageHeader, Modal, Field, Spinner, EmptyState, EstatusBadge, Dato, SectionTitle, Checkbox } from '../components/ui';
import { SelectorProducto } from '../components/SelectorProducto';
import { money, formatFechaHora, fechaHoraActual } from '../utils/format';

const FILTROS_INICIALES = { q: '', fecha_inicio: '', fecha_fin: '' };
const CLIENTE_VACIO = { nombre: '', rfc: '', telefono: '', email: '' };

export const VentasPage = () => {
    const { user, isAdmin } = useAuth();
    const { notify, confirm } = useUI();
    const [ventas, setVentas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mostrarTodas, setMostrarTodas] = useState(false);
    const [form, setForm] = useState(FILTROS_INICIALES);
    const [filtros, setFiltros] = useState(FILTROS_INICIALES);
    const [detalle, setDetalle] = useState(null);
    const [nuevaAbierta, setNuevaAbierta] = useState(false);
    const [productos, setProductos] = useState([]);
    const [clientes, setClientes] = useState([]);
    const [idCliente, setIdCliente] = useState('');
    const [lineas, setLineas] = useState([]);
    const [guardando, setGuardando] = useState(false);
    const [ahora, setAhora] = useState(fechaHoraActual());
    const [clienteNuevo, setClienteNuevo] = useState(null);
    const [motivo, setMotivo] = useState('');
    const [ventaACancelar, setVentaACancelar] = useState(null);

    const [version, setVersion] = useState(0);
    const cargar = useCallback(() => setVersion(v => v + 1), []);

    useEffect(() => {
        let activo = true;
        getVentasApi({ ...filtros, todos: mostrarTodas ? 'true' : '' })
            .then(data => { if (activo) setVentas(data.ventas); })
            .catch(err => { if (activo) notify(err.message, 'error'); })
            .finally(() => { if (activo) setLoading(false); });
        return () => { activo = false; };
    }, [filtros, mostrarTodas, notify, version]);

    useEffect(() => {
        if (!nuevaAbierta) return;
        const t = setInterval(() => setAhora(fechaHoraActual()), 1000);
        return () => clearInterval(t);
    }, [nuevaAbierta]);

    const aplicarFiltros = (e) => {
        e.preventDefault();
        if (form.fecha_inicio && form.fecha_fin && form.fecha_inicio > form.fecha_fin) {
            notify('La fecha inicial no puede ser mayor que la fecha final.', 'warning');
            return;
        }
        setFiltros({ ...form });
    };

    const verDetalle = async (v) => {
        try {
            setDetalle(await getVentaByIdApi(v.id_venta));
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const cerrarDetalle = useCallback(() => setDetalle(null), []);
    const cerrarNueva = useCallback(() => setNuevaAbierta(false), []);
    const cerrarCancelar = useCallback(() => setVentaACancelar(null), []);
    const cerrarClienteNuevo = useCallback(() => setClienteNuevo(null), []);

    const abrirNueva = async () => {
        setLineas([]);
        setNuevaAbierta(true);
        try {
            const [p, c] = await Promise.all([getProductosApi(), getClientesApi()]);
            setProductos(p.productos);
            setClientes(c.clientes);
            setIdCliente(c.clientes[0] ? String(c.clientes[0].id_cliente) : '');
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const cambiarCantidad = (id, valor) => {
        const linea = lineas.find(l => l.id_producto === id);
        if (!linea) return;
        let cantidad = valor === '' ? '' : Math.max(1, Math.floor(Number(valor) || 1));
        if (cantidad !== '' && cantidad > linea.existencia) {
            notify(`Solo hay ${linea.existencia} pieza(s) de "${linea.nombre}" en tu sucursal.`, 'warning');
            cantidad = linea.existencia;
        }
        setLineas(lineas.map(l => (l.id_producto === id ? { ...l, cantidad } : l)));
    };

    const agregarLinea = (p) => {
        if (p.existencia <= 0) {
            notify(`"${p.nombre}" no tiene stock en tu sucursal.`, 'warning');
            return;
        }
        const existente = lineas.find(l => l.id_producto === p.id_producto);
        if (existente) {
            cambiarCantidad(p.id_producto, (Number(existente.cantidad) || 0) + 1);
            return;
        }
        setLineas([...lineas, { id_producto: p.id_producto, nombre: p.nombre, marca: p.marca, precio: p.precio_sugerido, existencia: p.existencia, cantidad: 1 }]);
    };

    const total = lineas.reduce((acc, l) => acc + (Number(l.cantidad) || 0) * l.precio, 0);
    const piezas = lineas.reduce((acc, l) => acc + (Number(l.cantidad) || 0), 0);

    const guardarVenta = async () => {
        if (!idCliente) return notify('Selecciona el cliente.', 'warning');
        if (lineas.length === 0) return notify('Agrega al menos un producto a la venta.', 'warning');
        if (lineas.some(l => !Number(l.cantidad))) return notify('Revisa las cantidades de los productos.', 'warning');
        try {
            setGuardando(true);
            const data = await crearVentaApi({
                id_cliente: Number(idCliente),
                productos: lineas.map(l => ({ id_producto: l.id_producto, cantidad: Number(l.cantidad) }))
            });
            notify(`${data.mensaje} Total: ${money(data.total)}`);
            setNuevaAbierta(false);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setGuardando(false);
        }
    };

    const guardarCliente = async (e) => {
        e.preventDefault();
        if (!clienteNuevo.nombre.trim()) return notify('Escribe el nombre del cliente.', 'warning');
        try {
            const data = await crearClienteApi(clienteNuevo);
            setClientes(prev => [...prev, data.cliente]);
            setIdCliente(String(data.cliente.id_cliente));
            setClienteNuevo(null);
            notify(data.mensaje);
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const pedirCancelacion = async (v) => {
        const ok = await confirm({
            title: `Cancelar venta #${v.id_venta}`,
            message: `La venta de ${money(v.total)} quedará CANCELADA y los productos regresarán al stock de ${v.sucursal}.`,
            confirmText: 'Continuar',
            danger: true
        });
        if (!ok) return;
        setMotivo('');
        setVentaACancelar(v);
    };

    const confirmarCancelacion = async () => {
        try {
            const data = await cancelarVentaApi(ventaACancelar.id_venta, motivo);
            notify(data.mensaje);
            setVentaACancelar(null);
            setDetalle(null);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <PageHeader
                icon={ShoppingCart}
                title="Ventas"
                description="Registro y consulta de ventas."
                actions={<button className="btn-gold" onClick={abrirNueva}><Plus className="h-4 w-4" /> Nueva venta</button>}
                help={<>Para vender presiona <strong>“Nueva venta”</strong>, elige al cliente, busca los productos y presiona <strong>“Registrar venta”</strong>. El stock de tu sucursal baja automáticamente. Por defecto solo se muestran las ventas activas.{isAdmin && ' Como administrador puedes cancelar ventas con el botón de cancelar.'}</>}
            />

            <div className="card mb-4 p-4">
                <form onSubmit={aplicarFiltros} className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
                    <Field label="Buscar">
                        <input className="input" value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} placeholder="Folio, cliente, vendedor, producto..." />
                    </Field>
                    <Field label="Desde"><input type="date" className="input" value={form.fecha_inicio} onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })} /></Field>
                    <Field label="Hasta"><input type="date" className="input" value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} /></Field>
                    <div className="flex items-end gap-2">
                        <button className="btn-primary"><Search className="h-4 w-4" /> Buscar</button>
                        <button type="button" className="btn-outline" onClick={() => { setForm(FILTROS_INICIALES); setFiltros(FILTROS_INICIALES); }} title="Quitar filtros"><X className="h-4 w-4" /></button>
                    </div>
                </form>
                <div className="mt-3">
                    <Checkbox checked={mostrarTodas} onChange={setMostrarTodas} label="Mostrar también ventas canceladas" />
                </div>
            </div>

            <div className="card overflow-hidden">
                {loading ? <Spinner text="Cargando ventas..." /> : ventas.length === 0 ? (
                    <EmptyState title="No hay ventas" message="Registra una nueva venta o cambia los filtros de búsqueda." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-base">
                            <thead>
                                <tr>
                                    <th>Folio</th>
                                    <th>Fecha</th>
                                    <th>Cliente</th>
                                    <th>Sucursal</th>
                                    <th>Vendedor</th>
                                    <th>Productos</th>
                                    <th className="text-center">Piezas</th>
                                    <th className="text-right">Total</th>
                                    <th>Estatus</th>
                                    <th className="text-center">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ventas.map(v => (
                                    <tr key={v.id_venta} className={v.estatus ? '' : 'opacity-60'}>
                                        <td className="font-semibold">#{v.id_venta}</td>
                                        <td className="whitespace-nowrap font-mono text-xs">{formatFechaHora(v.fecha)}</td>
                                        <td>{v.cliente}</td>
                                        <td>{v.sucursal}</td>
                                        <td>{v.vendedor}</td>
                                        <td className="max-w-64"><p className="line-clamp-2 text-xs">{v.productos}</p></td>
                                        <td className="text-center">{v.articulos}</td>
                                        <td className="whitespace-nowrap text-right font-semibold">{money(v.total)}</td>
                                        <td><EstatusBadge activo={v.estatus} textoActivo="Activa" textoInactivo="Cancelada" /></td>
                                        <td>
                                            <div className="flex justify-center gap-1">
                                                <button className="btn-icon" title="Ver detalle" onClick={() => verDetalle(v)}><Eye className="h-4 w-4" /></button>
                                                {isAdmin && v.estatus === 1 && (
                                                    <button className="btn-icon hover:bg-red-50 hover:text-red-700" title="Cancelar venta" onClick={() => pedirCancelacion(v)}><Ban className="h-4 w-4" /></button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            {!loading && <p className="mt-3 text-sm text-noir-500">{ventas.length} venta(s) encontradas.</p>}

            <Modal
                open={!!detalle}
                onClose={cerrarDetalle}
                title={`Venta #${detalle?.venta.id_venta ?? ''}`}
                subtitle={detalle && formatFechaHora(detalle.venta.fecha)}
                footer={detalle && (
                    <>
                        <button className="btn-outline" onClick={cerrarDetalle}>Cerrar</button>
                        {isAdmin && detalle.venta.estatus === 1 && (
                            <button className="btn-danger" onClick={() => pedirCancelacion(detalle.venta)}><Ban className="h-4 w-4" /> Cancelar venta</button>
                        )}
                    </>
                )}
            >
                {detalle && (
                    <>
                        <dl className="grid gap-4 sm:grid-cols-4">
                            <Dato label="Estatus"><EstatusBadge activo={detalle.venta.estatus} textoActivo="Activa" textoInactivo="Cancelada" /></Dato>
                            <Dato label="Cliente">{detalle.venta.cliente}</Dato>
                            <Dato label="Sucursal">{detalle.venta.sucursal}</Dato>
                            <Dato label="Vendedor">{detalle.venta.vendedor} ({detalle.venta.nombre_usuario})</Dato>
                            {!detalle.venta.estatus && (
                                <>
                                    <Dato label="Fecha de cancelación">{formatFechaHora(detalle.venta.fecha_cancelacion)}</Dato>
                                    <Dato label="Motivo" className="sm:col-span-3">{detalle.venta.motivo_cancelacion}</Dato>
                                </>
                            )}
                        </dl>
                        <SectionTitle>Productos vendidos</SectionTitle>
                        <div className="overflow-x-auto rounded-xl border border-noir-100">
                            <table className="table-base">
                                <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th className="text-center">Cantidad</th>
                                        <th className="text-right">Precio unitario</th>
                                        <th className="text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {detalle.detalles.map(d => (
                                        <tr key={d.id_detalle_venta}>
                                            <td><p className="font-semibold">{d.nombre}</p><p className="text-xs text-noir-500">{[d.marca, d.codigo_barras].filter(Boolean).join(' · ')}</p></td>
                                            <td className="text-center">{d.cantidad}</td>
                                            <td className="text-right">{money(d.precio_unitario)}</td>
                                            <td className="text-right">{money(d.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="mt-4 flex justify-end text-lg font-bold">Total a pagar: <span className="ml-2">{money(detalle.venta.total)}</span></div>
                    </>
                )}
            </Modal>

            <Modal
                open={nuevaAbierta}
                onClose={cerrarNueva}
                title="Nueva venta"
                subtitle="La fecha, la hora, la sucursal y el vendedor se registran automáticamente."
                size="xl"
                footer={
                    <>
                        <button className="btn-outline" onClick={cerrarNueva}>Cancelar</button>
                        <button className="btn-primary" onClick={guardarVenta} disabled={guardando || lineas.length === 0}>
                            <Save className="h-4 w-4" /> {guardando ? 'Registrando...' : `Registrar venta (${money(total)})`}
                        </button>
                    </>
                }
            >
                <div className="mb-5 grid gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-xl bg-noir-50 px-4 py-3"><Store className="h-5 w-5 text-or-600" /><Dato label="Sucursal">{user.sucursal}</Dato></div>
                    <div className="flex items-center gap-3 rounded-xl bg-noir-50 px-4 py-3"><User className="h-5 w-5 text-or-600" /><Dato label="Vendedor">{user.nombre}</Dato></div>
                    <div className="flex items-center gap-3 rounded-xl bg-noir-50 px-4 py-3"><Clock className="h-5 w-5 text-or-600" /><Dato label="Fecha y hora"><span className="font-mono">{ahora}</span></Dato></div>
                </div>

                <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                    <Field label="1. ¿A qué cliente se le vende?" required>
                        <select className="input" value={idCliente} onChange={(e) => setIdCliente(e.target.value)}>
                            {clientes.map(c => <option key={c.id_cliente} value={c.id_cliente}>{c.nombre}</option>)}
                        </select>
                    </Field>
                    <div className="flex items-end">
                        <button type="button" className="btn-outline w-full" onClick={() => setClienteNuevo(CLIENTE_VACIO)}><UserPlus className="h-4 w-4" /> Nuevo cliente</button>
                    </div>
                </div>

                <Field label="2. Busca y agrega los productos" className="mt-4" hint="Solo puedes vender productos con stock en tu sucursal.">
                    <SelectorProducto productos={productos} onSelect={agregarLinea} mostrarStock />
                </Field>

                <SectionTitle>3. Revisa las cantidades</SectionTitle>
                {lineas.length === 0 ? (
                    <EmptyState title="La venta está vacía" message="Usa el buscador para agregar productos." icon={ShoppingCart} />
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-noir-100">
                        <table className="table-base">
                            <thead>
                                <tr>
                                    <th>Producto</th>
                                    <th className="text-center">Stock</th>
                                    <th className="w-44 text-center">Cantidad</th>
                                    <th className="text-right">Precio unitario</th>
                                    <th className="text-right">Subtotal</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {lineas.map(l => (
                                    <tr key={l.id_producto}>
                                        <td><p className="font-semibold">{l.nombre}</p><p className="text-xs text-noir-500">{l.marca}</p></td>
                                        <td className="text-center text-noir-500">{l.existencia}</td>
                                        <td>
                                            <div className="flex items-center justify-center gap-1">
                                                <button type="button" className="btn-icon border border-noir-200" onClick={() => cambiarCantidad(l.id_producto, (Number(l.cantidad) || 1) - 1)} title="Quitar uno"><Minus className="h-4 w-4" /></button>
                                                <input type="number" min="1" max={l.existencia} className="input w-16 text-center" value={l.cantidad} onChange={(e) => cambiarCantidad(l.id_producto, e.target.value)} />
                                                <button type="button" className="btn-icon border border-noir-200" onClick={() => cambiarCantidad(l.id_producto, (Number(l.cantidad) || 0) + 1)} title="Agregar uno"><Plus className="h-4 w-4" /></button>
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap text-right">{money(l.precio)}</td>
                                        <td className="whitespace-nowrap text-right font-semibold">{money((Number(l.cantidad) || 0) * l.precio)}</td>
                                        <td><button className="btn-icon hover:bg-red-50 hover:text-red-700" title="Quitar de la venta" onClick={() => setLineas(lineas.filter(x => x.id_producto !== l.id_producto))}><X className="h-4 w-4" /></button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="mt-5 ml-auto max-w-xs rounded-xl bg-noir-900 p-4 text-ivoire">
                    <div className="flex justify-between text-sm"><span>Piezas</span><span>{piezas}</span></div>
                    <div className="mt-2 flex justify-between border-t border-noir-700 pt-2 text-lg font-bold text-or-400"><span>Total a pagar</span><span>{money(total)}</span></div>
                </div>
            </Modal>

            <Modal
                open={!!clienteNuevo}
                onClose={cerrarClienteNuevo}
                title="Registrar nuevo cliente"
                size="sm"
                footer={
                    <>
                        <button className="btn-outline" onClick={cerrarClienteNuevo}>Cancelar</button>
                        <button className="btn-primary" form="form-cliente"><Save className="h-4 w-4" /> Guardar cliente</button>
                    </>
                }
            >
                {clienteNuevo && (
                    <form id="form-cliente" onSubmit={guardarCliente} className="space-y-4">
                        <Field label="Nombre completo" required><input className="input" value={clienteNuevo.nombre} onChange={(e) => setClienteNuevo({ ...clienteNuevo, nombre: e.target.value })} autoFocus /></Field>
                        <Field label="RFC"><input className="input uppercase" value={clienteNuevo.rfc} onChange={(e) => setClienteNuevo({ ...clienteNuevo, rfc: e.target.value })} maxLength={13} /></Field>
                        <Field label="Teléfono"><input className="input" value={clienteNuevo.telefono} onChange={(e) => setClienteNuevo({ ...clienteNuevo, telefono: e.target.value })} /></Field>
                        <Field label="Correo electrónico"><input className="input" type="email" value={clienteNuevo.email} onChange={(e) => setClienteNuevo({ ...clienteNuevo, email: e.target.value })} /></Field>
                    </form>
                )}
            </Modal>

            <Modal
                open={!!ventaACancelar}
                onClose={cerrarCancelar}
                title={`Cancelar venta #${ventaACancelar?.id_venta ?? ''}`}
                size="sm"
                footer={
                    <>
                        <button className="btn-outline" onClick={cerrarCancelar}>Regresar</button>
                        <button className="btn-danger" onClick={confirmarCancelacion}><Ban className="h-4 w-4" /> Confirmar cancelación</button>
                    </>
                }
            >
                <Field label="Motivo de la cancelación (opcional)">
                    <textarea className="input min-h-24" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={255} placeholder="Ej. El cliente devolvió el producto" />
                </Field>
            </Modal>
        </div>
    );
};
