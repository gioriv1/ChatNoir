import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Plus, Search, Eye, Pencil, Trash2, RotateCcw, Save, Upload, ClipboardList, X } from 'lucide-react';
import { useAuth } from '../context/contextos';
import { useUI } from '../context/contextos';
import {
    getProductosApi,
    getProductoByIdApi,
    crearProductoApi,
    actualizarProductoApi,
    eliminarProductoApi,
    reactivarProductoApi
} from '../services/api';
import { PageHeader, Modal, Field, Spinner, EmptyState, EstatusBadge, Foto, Dato, Checkbox, SectionTitle } from '../components/ui';
import { money, imagenABase64 } from '../utils/format';

const VACIO = {
    nombre: '', descripcion: '', anio_lanzamiento: '', marca: '', presentacion: '', genero: '',
    departamento: '', precio_inventario: '', cantidad: '', precio_sugerido: '', foto: '', ruta_foto: '', codigo_barras: ''
};

const GENEROS = ['Mujer', 'Hombre', 'Unisex', 'Niña', 'Niño'];

export const ProductosPage = () => {
    const { isAdmin, user } = useAuth();
    const { notify, confirm } = useUI();
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const [filtro, setFiltro] = useState('');
    const [mostrarTodos, setMostrarTodos] = useState(false);
    const [detalle, setDetalle] = useState(null);
    const [formAbierto, setFormAbierto] = useState(false);
    const [editando, setEditando] = useState(null);
    const [form, setForm] = useState(VACIO);
    const [guardando, setGuardando] = useState(false);

    const [version, setVersion] = useState(0);
    const cargar = useCallback(() => setVersion(v => v + 1), []);

    useEffect(() => {
        let activo = true;
        getProductosApi({ q: filtro, todos: mostrarTodos ? 'true' : '' })
            .then(data => { if (activo) setProductos(data.productos); })
            .catch(err => { if (activo) notify(err.message, 'error'); })
            .finally(() => { if (activo) setLoading(false); });
        return () => { activo = false; };
    }, [filtro, mostrarTodos, notify, version]);

    const buscar = (e) => {
        e.preventDefault();
        setFiltro(busqueda.trim());
    };

    const limpiarBusqueda = () => {
        setBusqueda('');
        setFiltro('');
    };

    const verDetalle = async (p) => {
        try {
            const data = await getProductoByIdApi(p.id_producto);
            setDetalle(data);
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const abrirForm = (p = null) => {
        setEditando(p);
        if (p) {
            const datos = {};
            Object.keys(VACIO).forEach(k => { datos[k] = p[k] ?? ''; });
            setForm(datos);
        } else {
            setForm(VACIO);
        }
        setFormAbierto(true);
    };

    const cerrarForm = useCallback(() => setFormAbierto(false), []);
    const cerrarDetalle = useCallback(() => setDetalle(null), []);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleFoto = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const base64 = await imagenABase64(file);
            setForm(f => ({ ...f, foto: base64, ruta_foto: f.ruta_foto || `img/productos/${file.name}` }));
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const guardar = async (e) => {
        e.preventDefault();
        if (!form.nombre.trim()) return notify('Escribe el nombre del producto.', 'warning');
        if (form.precio_sugerido === '' || Number(form.precio_sugerido) < 0) return notify('Escribe un precio sugerido válido.', 'warning');
        try {
            setGuardando(true);
            const payload = { ...form, precio_sugerido: Number(form.precio_sugerido) };
            const data = editando
                ? await actualizarProductoApi(editando.id_producto, payload)
                : await crearProductoApi(payload);
            notify(data.mensaje);
            setFormAbierto(false);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setGuardando(false);
        }
    };

    const eliminar = async (p) => {
        const ok = await confirm({
            title: 'Eliminar producto',
            message: `El producto "${p.nombre}" quedará INACTIVO y ya no aparecerá para vender. Puedes reactivarlo después desde "Mostrar también eliminados".`,
            confirmText: 'Sí, eliminar',
            danger: true
        });
        if (!ok) return;
        try {
            const data = await eliminarProductoApi(p.id_producto);
            notify(data.mensaje);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const reactivar = async (p) => {
        try {
            const data = await reactivarProductoApi(p.id_producto);
            notify(data.mensaje);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <PageHeader
                icon={Package}
                title="Productos"
                description={isAdmin ? 'Gestión de los productos de la tienda.' : 'Consulta de productos y su stock.'}
                actions={
                    <>
                        <Link to="/productos/existencias" className="btn-outline"><ClipboardList className="h-4 w-4" /> Reporte de existencias</Link>
                        {isAdmin && <button className="btn-gold" onClick={() => abrirForm()}><Plus className="h-4 w-4" /> Nuevo producto</button>}
                    </>
                }
                help={isAdmin
                    ? <>Usa el buscador para encontrar productos por nombre, marca, departamento o código de barras. Con <Eye className="inline h-4 w-4" /> ves todos sus datos, con <Pencil className="inline h-4 w-4" /> lo modificas y con <Trash2 className="inline h-4 w-4" /> lo eliminas (queda inactivo). El stock aumenta al atender un pedido de compra y disminuye al vender.</>
                    : <>Usa el buscador para encontrar productos. La columna "Stock" muestra las piezas disponibles en tu sucursal ({user.sucursal}). Presiona <Eye className="inline h-4 w-4" /> para ver todos los datos del producto.</>}
            />

            <div className="card mb-4 p-4">
                <form onSubmit={buscar} className="flex flex-col gap-3 md:flex-row md:items-center">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-400" />
                        <input className="input pl-10" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre, marca, departamento, código de barras..." />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button className="btn-primary"><Search className="h-4 w-4" /> Buscar</button>
                        {filtro && <button type="button" className="btn-outline" onClick={limpiarBusqueda}><X className="h-4 w-4" /> Limpiar</button>}
                        {isAdmin && <Checkbox checked={mostrarTodos} onChange={setMostrarTodos} label="Mostrar también eliminados" />}
                    </div>
                </form>
            </div>

            <div className="card overflow-hidden">
                {loading ? <Spinner text="Cargando productos..." /> : productos.length === 0 ? (
                    <EmptyState title="No se encontraron productos" message={filtro ? 'Prueba con otra palabra en el buscador.' : 'Aún no hay productos registrados.'} />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-base">
                            <thead>
                                <tr>
                                    <th>Foto</th>
                                    <th>Nombre</th>
                                    <th>Marca</th>
                                    <th>Departamento</th>
                                    <th>Género</th>
                                    <th>Presentación</th>
                                    <th>Cantidad</th>
                                    <th>Año</th>
                                    <th>Código de barras</th>
                                    <th className="text-right">Precio inventario</th>
                                    <th className="text-right">Precio sugerido</th>
                                    <th className="text-center">Stock</th>
                                    <th>Estatus</th>
                                    <th className="text-center">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {productos.map(p => (
                                    <tr key={p.id_producto} className={p.estatus ? '' : 'opacity-60'}>
                                        <td><Foto src={p.foto} alt={p.nombre} /></td>
                                        <td className="min-w-56">
                                            <p className="font-semibold">{p.nombre}</p>
                                            <p className="line-clamp-2 text-xs text-noir-500">{p.descripcion}</p>
                                        </td>
                                        <td>{p.marca || '—'}</td>
                                        <td>{p.departamento || '—'}</td>
                                        <td>{p.genero || '—'}</td>
                                        <td>{p.presentacion || '—'}</td>
                                        <td>{p.cantidad || '—'}</td>
                                        <td>{p.anio_lanzamiento || '—'}</td>
                                        <td className="font-mono text-xs">{p.codigo_barras || '—'}</td>
                                        <td className="whitespace-nowrap text-right">{p.precio_inventario ? money(p.precio_inventario.replace(/[^0-9.]/g, '')) : '—'}</td>
                                        <td className="whitespace-nowrap text-right font-semibold">{money(p.precio_sugerido)}</td>
                                        <td className="text-center">
                                            <span className={`inline-flex min-w-10 justify-center rounded-lg px-2 py-1 text-sm font-bold ${p.existencia > 5 ? 'bg-emerald-50 text-emerald-700' : p.existencia > 0 ? 'bg-or-100 text-or-700' : 'bg-red-50 text-red-700'}`}>
                                                {p.existencia}
                                            </span>
                                            <p className="mt-0.5 text-[11px] text-noir-400">Total: {p.existencia_total}</p>
                                        </td>
                                        <td><EstatusBadge activo={p.estatus} /></td>
                                        <td>
                                            <div className="flex justify-center gap-1">
                                                <button className="btn-icon" title="Ver todos los datos" onClick={() => verDetalle(p)}><Eye className="h-4 w-4" /></button>
                                                {isAdmin && (
                                                    <>
                                                        <button className="btn-icon" title="Modificar" onClick={() => abrirForm(p)}><Pencil className="h-4 w-4" /></button>
                                                        {p.estatus ? (
                                                            <button className="btn-icon hover:bg-red-50 hover:text-red-700" title="Eliminar" onClick={() => eliminar(p)}><Trash2 className="h-4 w-4" /></button>
                                                        ) : (
                                                            <button className="btn-icon hover:bg-emerald-50 hover:text-emerald-700" title="Reactivar" onClick={() => reactivar(p)}><RotateCcw className="h-4 w-4" /></button>
                                                        )}
                                                    </>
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
            {!loading && <p className="mt-3 text-sm text-noir-500">{productos.length} producto(s) encontrados.</p>}

            <Modal open={!!detalle} onClose={cerrarDetalle} title={detalle?.producto.nombre} subtitle={`Producto #${detalle?.producto.id_producto}`}>
                {detalle && (
                    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
                        <Foto src={detalle.producto.foto} alt={detalle.producto.nombre} className="h-56 w-full md:w-56" />
                        <div>
                            <dl className="grid gap-4 sm:grid-cols-2">
                                <Dato label="Descripción" className="sm:col-span-2">{detalle.producto.descripcion}</Dato>
                                <Dato label="Marca">{detalle.producto.marca}</Dato>
                                <Dato label="Año de lanzamiento">{detalle.producto.anio_lanzamiento}</Dato>
                                <Dato label="Presentación">{detalle.producto.presentacion}</Dato>
                                <Dato label="Cantidad">{detalle.producto.cantidad}</Dato>
                                <Dato label="Género">{detalle.producto.genero}</Dato>
                                <Dato label="Departamento">{detalle.producto.departamento}</Dato>
                                <Dato label="Precio inventario">{detalle.producto.precio_inventario}</Dato>
                                <Dato label="Precio sugerido">{money(detalle.producto.precio_sugerido)}</Dato>
                                <Dato label="Código de barras">{detalle.producto.codigo_barras}</Dato>
                                <Dato label="Ruta de la foto">{detalle.producto.ruta_foto}</Dato>
                                <Dato label="Estatus"><EstatusBadge activo={detalle.producto.estatus} /></Dato>
                            </dl>
                            <SectionTitle>Stock por sucursal</SectionTitle>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {detalle.existencias.map(e => (
                                    <div key={e.id_sucursal} className="flex items-center justify-between rounded-xl border border-noir-100 px-4 py-2.5">
                                        <span className="text-sm">{e.sucursal}</span>
                                        <span className="font-bold">{e.existencia} pzas</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal
                open={formAbierto}
                onClose={cerrarForm}
                title={editando ? 'Modificar producto' : 'Nuevo producto'}
                subtitle="Los campos con * son obligatorios."
                footer={
                    <>
                        <button className="btn-outline" onClick={cerrarForm}>Cancelar</button>
                        <button className="btn-primary" form="form-producto" disabled={guardando}><Save className="h-4 w-4" /> {guardando ? 'Guardando...' : 'Guardar producto'}</button>
                    </>
                }
            >
                <form id="form-producto" onSubmit={guardar} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Nombre comercial" required className="sm:col-span-2 lg:col-span-3" hint="Es el nombre que se muestra en tienda.">
                        <input className="input" name="nombre" value={form.nombre} onChange={handleChange} required />
                    </Field>
                    <Field label="Descripción" className="sm:col-span-2 lg:col-span-3">
                        <textarea className="input min-h-20" name="descripcion" value={form.descripcion} onChange={handleChange} />
                    </Field>
                    <Field label="Marca"><input className="input" name="marca" value={form.marca} onChange={handleChange} /></Field>
                    <Field label="Año de lanzamiento"><input className="input" name="anio_lanzamiento" value={form.anio_lanzamiento} onChange={handleChange} placeholder="Ej. 2024" maxLength={10} /></Field>
                    <Field label="Departamento"><input className="input" name="departamento" value={form.departamento} onChange={handleChange} placeholder="Ej. Perfumería" /></Field>
                    <Field label="Presentación"><input className="input" name="presentacion" value={form.presentacion} onChange={handleChange} placeholder="Ej. Caja, frasco, pieza" /></Field>
                    <Field label="Cantidad" hint="Contenido o talla, ej. 100 ml"><input className="input" name="cantidad" value={form.cantidad} onChange={handleChange} /></Field>
                    <Field label="Género">
                        <select className="input" name="genero" value={form.genero} onChange={handleChange}>
                            <option value="">Selecciona...</option>
                            {GENEROS.map(g => <option key={g}>{g}</option>)}
                        </select>
                    </Field>
                    <Field label="Precio inventario" hint="Precio de compra al proveedor"><input className="input" name="precio_inventario" value={form.precio_inventario} onChange={handleChange} inputMode="decimal" placeholder="0.00" /></Field>
                    <Field label="Precio sugerido" required hint="Precio de venta al cliente"><input className="input" type="number" min="0" step="0.01" name="precio_sugerido" value={form.precio_sugerido} onChange={handleChange} required /></Field>
                    <Field label="Código de barras"><input className="input" name="codigo_barras" value={form.codigo_barras} onChange={handleChange} /></Field>
                    <Field label="Foto" className="sm:col-span-2 lg:col-span-3" hint="Elige una imagen JPG o PNG.">
                        <div className="flex flex-wrap items-center gap-4">
                            <Foto src={form.foto} alt="Vista previa" className="h-20 w-20" />
                            <label className="btn-outline cursor-pointer">
                                <Upload className="h-4 w-4" /> Elegir foto
                                <input type="file" accept="image/*" className="hidden" onChange={handleFoto} />
                            </label>
                            {form.foto && <button type="button" className="btn-outline" onClick={() => setForm({ ...form, foto: '' })}><X className="h-4 w-4" /> Quitar</button>}
                        </div>
                    </Field>
                    <Field label="Ruta de la foto" className="sm:col-span-2 lg:col-span-3">
                        <input className="input" name="ruta_foto" value={form.ruta_foto} onChange={handleChange} placeholder="img/productos/archivo.jpg" />
                    </Field>
                </form>
            </Modal>
        </div>
    );
};
