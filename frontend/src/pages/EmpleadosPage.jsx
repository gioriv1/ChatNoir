import { useCallback, useEffect, useState } from 'react';
import { Users, Plus, Search, Eye, Pencil, Trash2, RotateCcw, Save, Upload, X, KeyRound, CheckCircle2 } from 'lucide-react';
import { useUI } from '../context/contextos';
import {
    getEmpleadosApi,
    crearEmpleadoApi,
    actualizarEmpleadoApi,
    eliminarEmpleadoApi,
    reactivarEmpleadoApi,
    getSucursalesApi
} from '../services/api';
import { PageHeader, Modal, Field, Spinner, EmptyState, EstatusBadge, Foto, Dato, Checkbox, SectionTitle, Badge } from '../components/ui';
import { formatFecha, money, nombreCompleto, imagenABase64, ROLES, fechaHoraActual, formatFechaHora } from '../utils/format';

const VACIO = {
    nombre: '', apellido_paterno: '', apellido_materno: '', genero: '', fecha_nacimiento: '', rfc: '', curp: '',
    foto: '', domicilio: '', codigo_postal: '', ciudad: '', estado: '', telefono: '',
    fecha_ingreso: '', puesto: '', salario_bruto: '', email: '', id_sucursal: '', rol: 'EMPS',
    nombre_usuario: '', contrasena: ''
};

const GENEROS = ['Femenino', 'Masculino', 'Otro'];
const hoy = () => fechaHoraActual().slice(0, 10);

const previewCodigo = (fecha) => {
    const m = /^(\d{4})-(\d{2})/.exec(fecha || '');
    return m ? `${m[1].slice(2)}${m[2]}####` : 'AAMM####';
};

export const EmpleadosPage = () => {
    const { notify, confirm } = useUI();
    const [empleados, setEmpleados] = useState([]);
    const [sucursales, setSucursales] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const [filtro, setFiltro] = useState('');
    const [mostrarTodos, setMostrarTodos] = useState(false);
    const [detalle, setDetalle] = useState(null);
    const [formAbierto, setFormAbierto] = useState(false);
    const [editando, setEditando] = useState(null);
    const [form, setForm] = useState(VACIO);
    const [guardando, setGuardando] = useState(false);
    const [credenciales, setCredenciales] = useState(null);

    const [version, setVersion] = useState(0);
    const cargar = useCallback(() => setVersion(v => v + 1), []);

    useEffect(() => {
        let activo = true;
        getEmpleadosApi({ q: filtro, todos: mostrarTodos ? 'true' : '' })
            .then(data => { if (activo) setEmpleados(data.empleados); })
            .catch(err => { if (activo) notify(err.message, 'error'); })
            .finally(() => { if (activo) setLoading(false); });
        return () => { activo = false; };
    }, [filtro, mostrarTodos, notify, version]);

    useEffect(() => {
        getSucursalesApi().then(d => setSucursales(d.sucursales)).catch(() => {});
    }, []);

    const cerrarForm = useCallback(() => setFormAbierto(false), []);
    const cerrarDetalle = useCallback(() => setDetalle(null), []);
    const cerrarCredenciales = useCallback(() => setCredenciales(null), []);

    const abrirForm = (e = null) => {
        setEditando(e);
        if (e) {
            const datos = {};
            Object.keys(VACIO).forEach(k => { datos[k] = e[k] ?? ''; });
            datos.contrasena = '';
            datos.id_sucursal = String(e.id_sucursal);
            setForm(datos);
        } else {
            setForm({ ...VACIO, fecha_ingreso: hoy(), id_sucursal: sucursales[0] ? String(sucursales[0].id_sucursal) : '' });
        }
        setFormAbierto(true);
    };

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleFoto = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const base64 = await imagenABase64(file, 400);
            setForm(f => ({ ...f, foto: base64 }));
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const guardar = async (e) => {
        e.preventDefault();
        if (!form.nombre.trim() || !form.apellido_paterno.trim()) return notify('Escribe el nombre y el apellido paterno.', 'warning');
        if (!form.fecha_ingreso) return notify('Indica la fecha de ingreso.', 'warning');
        if (!form.id_sucursal) return notify('Selecciona la sucursal.', 'warning');
        if (form.contrasena && form.contrasena.length < 6) return notify('La nueva contraseña debe tener al menos 6 caracteres.', 'warning');

        const payload = { ...form, salario_bruto: Number(form.salario_bruto) || 0 };
        if (!editando) {
            delete payload.nombre_usuario;
            delete payload.contrasena;
        } else if (!payload.contrasena) {
            delete payload.contrasena;
        }

        try {
            setGuardando(true);
            if (editando) {
                const data = await actualizarEmpleadoApi(editando.id_empleado, payload);
                notify(data.mensaje);
            } else {
                const data = await crearEmpleadoApi(payload);
                setCredenciales({ ...data.credenciales, nombre: nombreCompleto(form) });
            }
            setFormAbierto(false);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setGuardando(false);
        }
    };

    const eliminar = async (emp) => {
        const ok = await confirm({
            title: 'Dar de baja empleado',
            message: `${nombreCompleto(emp)} quedará INACTIVO y ya no podrá entrar al sistema. Puedes reactivarlo después desde "Mostrar también dados de baja".`,
            confirmText: 'Sí, dar de baja',
            danger: true
        });
        if (!ok) return;
        try {
            const data = await eliminarEmpleadoApi(emp.id_empleado);
            notify(data.mensaje);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const reactivar = async (emp) => {
        try {
            const data = await reactivarEmpleadoApi(emp.id_empleado);
            notify(data.mensaje);
            cargar();
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <PageHeader
                icon={Users}
                title="Empleados"
                description="Gestión del personal de la tienda y sus usuarios de acceso."
                actions={<button className="btn-gold" onClick={() => abrirForm()}><Plus className="h-4 w-4" /> Nuevo empleado</button>}
                help={<>Al dar de alta un empleado, el sistema genera su <strong>código de empleado</strong> (año y mes de ingreso + consecutivo) y le crea un usuario: su <strong>usuario y contraseña inicial son ese código</strong>. Puedes buscar por cualquier dato: nombre, código, RFC, CURP, puesto, ciudad, etc.</>}
            />

            <div className="card mb-4 p-4">
                <form onSubmit={(e) => { e.preventDefault(); setFiltro(busqueda.trim()); }} className="flex flex-col gap-3 md:flex-row md:items-center">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-400" />
                        <input className="input pl-10" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre, código, RFC, CURP, puesto, ciudad, teléfono..." />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button className="btn-primary"><Search className="h-4 w-4" /> Buscar</button>
                        {filtro && <button type="button" className="btn-outline" onClick={() => { setBusqueda(''); setFiltro(''); }}><X className="h-4 w-4" /> Limpiar</button>}
                        <Checkbox checked={mostrarTodos} onChange={setMostrarTodos} label="Mostrar también dados de baja" />
                    </div>
                </form>
            </div>

            <div className="card overflow-hidden">
                {loading ? <Spinner text="Cargando empleados..." /> : empleados.length === 0 ? (
                    <EmptyState title="No se encontraron empleados" message={filtro ? 'Prueba con otro dato en el buscador.' : 'Registra al primer empleado con el botón “Nuevo empleado”.'} icon={Users} />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-base">
                            <thead>
                                <tr>
                                    <th>Foto</th>
                                    <th>Código</th>
                                    <th>Nombre</th>
                                    <th>Género</th>
                                    <th>Nacimiento</th>
                                    <th>RFC</th>
                                    <th>CURP</th>
                                    <th>Domicilio</th>
                                    <th>Teléfono</th>
                                    <th>Email</th>
                                    <th>Puesto</th>
                                    <th>Sucursal</th>
                                    <th>Ingreso</th>
                                    <th className="text-right">Salario</th>
                                    <th>Usuario / Rol</th>
                                    <th>Estatus</th>
                                    <th className="text-center">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {empleados.map(e => (
                                    <tr key={e.id_empleado} className={e.estatus ? '' : 'opacity-60'}>
                                        <td><Foto src={e.foto} alt={e.nombre} className="h-11 w-11" /></td>
                                        <td className="font-mono font-semibold">{e.codigo_empleado}</td>
                                        <td className="min-w-44 font-semibold">{nombreCompleto(e)}</td>
                                        <td>{e.genero || '—'}</td>
                                        <td className="whitespace-nowrap">{formatFecha(e.fecha_nacimiento)}</td>
                                        <td className="font-mono text-xs">{e.rfc || '—'}</td>
                                        <td className="font-mono text-xs">{e.curp || '—'}</td>
                                        <td className="min-w-48 text-xs">{[e.domicilio, e.codigo_postal, e.ciudad, e.estado].filter(Boolean).join(', ') || '—'}</td>
                                        <td className="whitespace-nowrap">{e.telefono || '—'}</td>
                                        <td>{e.email || '—'}</td>
                                        <td>{e.puesto || '—'}</td>
                                        <td>{e.sucursal}</td>
                                        <td className="whitespace-nowrap">{formatFecha(e.fecha_ingreso)}</td>
                                        <td className="whitespace-nowrap text-right">{money(e.salario_bruto)}</td>
                                        <td>
                                            <p className="font-mono text-xs">{e.nombre_usuario}</p>
                                            <Badge color={e.rol === 'ADMS' ? 'dark' : 'gold'}>{e.rol}</Badge>
                                        </td>
                                        <td><EstatusBadge activo={e.estatus} textoInactivo="Baja" /></td>
                                        <td>
                                            <div className="flex justify-center gap-1">
                                                <button className="btn-icon" title="Ver todos los datos" onClick={() => setDetalle(e)}><Eye className="h-4 w-4" /></button>
                                                <button className="btn-icon" title="Modificar" onClick={() => abrirForm(e)}><Pencil className="h-4 w-4" /></button>
                                                {e.estatus ? (
                                                    <button className="btn-icon hover:bg-red-50 hover:text-red-700" title="Dar de baja" onClick={() => eliminar(e)}><Trash2 className="h-4 w-4" /></button>
                                                ) : (
                                                    <button className="btn-icon hover:bg-emerald-50 hover:text-emerald-700" title="Reactivar" onClick={() => reactivar(e)}><RotateCcw className="h-4 w-4" /></button>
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
            {!loading && <p className="mt-3 text-sm text-noir-500">{empleados.length} empleado(s) encontrados.</p>}

            <Modal open={!!detalle} onClose={cerrarDetalle} title={detalle ? nombreCompleto(detalle) : ''} subtitle={detalle && `Código de empleado: ${detalle.codigo_empleado}`}>
                {detalle && (
                    <div className="grid gap-6 md:grid-cols-[180px_1fr]">
                        <Foto src={detalle.foto} alt={detalle.nombre} className="h-44 w-44" />
                        <div>
                            <SectionTitle>Datos personales</SectionTitle>
                            <dl className="grid gap-4 sm:grid-cols-3">
                                <Dato label="Nombre">{detalle.nombre}</Dato>
                                <Dato label="Apellido paterno">{detalle.apellido_paterno}</Dato>
                                <Dato label="Apellido materno">{detalle.apellido_materno}</Dato>
                                <Dato label="Género">{detalle.genero}</Dato>
                                <Dato label="Fecha de nacimiento">{formatFecha(detalle.fecha_nacimiento)}</Dato>
                                <Dato label="Teléfono">{detalle.telefono}</Dato>
                                <Dato label="RFC">{detalle.rfc}</Dato>
                                <Dato label="CURP">{detalle.curp}</Dato>
                                <Dato label="Email">{detalle.email}</Dato>
                                <Dato label="Domicilio" className="sm:col-span-3">{detalle.domicilio}</Dato>
                                <Dato label="Código postal">{detalle.codigo_postal}</Dato>
                                <Dato label="Ciudad">{detalle.ciudad}</Dato>
                                <Dato label="Estado">{detalle.estado}</Dato>
                            </dl>
                            <SectionTitle>Datos laborales</SectionTitle>
                            <dl className="grid gap-4 sm:grid-cols-3">
                                <Dato label="Código de empleado"><span className="font-mono">{detalle.codigo_empleado}</span></Dato>
                                <Dato label="Puesto">{detalle.puesto}</Dato>
                                <Dato label="Sucursal">{detalle.sucursal}</Dato>
                                <Dato label="Fecha de ingreso">{formatFecha(detalle.fecha_ingreso)}</Dato>
                                <Dato label="Salario bruto mensual">{money(detalle.salario_bruto)}</Dato>
                                <Dato label="Estatus"><EstatusBadge activo={detalle.estatus} textoInactivo="Baja" /></Dato>
                            </dl>
                            <SectionTitle>Acceso al sistema</SectionTitle>
                            <dl className="grid gap-4 sm:grid-cols-3">
                                <Dato label="Usuario"><span className="font-mono">{detalle.nombre_usuario}</span></Dato>
                                <Dato label="Rol">{detalle.rol} · {ROLES[detalle.rol]}</Dato>
                                <Dato label="Último acceso">{detalle.ultimo_acceso ? formatFechaHora(detalle.ultimo_acceso) : 'Nunca'}</Dato>
                            </dl>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal
                open={formAbierto}
                onClose={cerrarForm}
                title={editando ? `Modificar empleado ${editando.codigo_empleado}` : 'Nuevo empleado'}
                subtitle="Los campos con * son obligatorios."
                size="xl"
                footer={
                    <>
                        <button className="btn-outline" onClick={cerrarForm}>Cancelar</button>
                        <button className="btn-primary" form="form-empleado" disabled={guardando}><Save className="h-4 w-4" /> {guardando ? 'Guardando...' : 'Guardar empleado'}</button>
                    </>
                }
            >
                <form id="form-empleado" onSubmit={guardar}>
                    <SectionTitle>Datos personales</SectionTitle>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Field label="Nombre(s)" required><input className="input" name="nombre" value={form.nombre} onChange={handleChange} required /></Field>
                        <Field label="Apellido paterno" required><input className="input" name="apellido_paterno" value={form.apellido_paterno} onChange={handleChange} required /></Field>
                        <Field label="Apellido materno"><input className="input" name="apellido_materno" value={form.apellido_materno} onChange={handleChange} /></Field>
                        <Field label="Género">
                            <select className="input" name="genero" value={form.genero} onChange={handleChange}>
                                <option value="">Selecciona...</option>
                                {GENEROS.map(g => <option key={g}>{g}</option>)}
                            </select>
                        </Field>
                        <Field label="Fecha de nacimiento" hint={form.fecha_nacimiento ? `Se mostrará como ${formatFecha(form.fecha_nacimiento)}` : 'Se muestra como DD/MM/AAAA'}>
                            <input type="date" className="input" name="fecha_nacimiento" value={form.fecha_nacimiento} onChange={handleChange} max={hoy()} />
                        </Field>
                        <Field label="Teléfono"><input className="input" name="telefono" value={form.telefono} onChange={handleChange} inputMode="tel" /></Field>
                        <Field label="RFC"><input className="input uppercase" name="rfc" value={form.rfc} onChange={handleChange} maxLength={13} /></Field>
                        <Field label="CURP"><input className="input uppercase" name="curp" value={form.curp} onChange={handleChange} maxLength={18} /></Field>
                        <Field label="Email"><input type="email" className="input" name="email" value={form.email} onChange={handleChange} /></Field>
                        <Field label="Domicilio" className="sm:col-span-2 lg:col-span-3"><input className="input" name="domicilio" value={form.domicilio} onChange={handleChange} placeholder="Calle, número y colonia" /></Field>
                        <Field label="Código postal"><input className="input" name="codigo_postal" value={form.codigo_postal} onChange={handleChange} maxLength={10} inputMode="numeric" /></Field>
                        <Field label="Ciudad"><input className="input" name="ciudad" value={form.ciudad} onChange={handleChange} /></Field>
                        <Field label="Estado"><input className="input" name="estado" value={form.estado} onChange={handleChange} /></Field>
                        <Field label="Foto" className="sm:col-span-2 lg:col-span-3">
                            <div className="flex flex-wrap items-center gap-4">
                                <Foto src={form.foto} alt="Vista previa" className="h-20 w-20" />
                                <label className="btn-outline cursor-pointer">
                                    <Upload className="h-4 w-4" /> Elegir foto
                                    <input type="file" accept="image/*" className="hidden" onChange={handleFoto} />
                                </label>
                                {form.foto && <button type="button" className="btn-outline" onClick={() => setForm({ ...form, foto: '' })}><X className="h-4 w-4" /> Quitar</button>}
                            </div>
                        </Field>
                    </div>

                    <SectionTitle>Datos laborales</SectionTitle>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Field label="Código de empleado" hint={editando ? 'El código no se puede modificar.' : 'Se genera automáticamente al guardar.'}>
                            <input className="input font-mono" value={editando ? editando.codigo_empleado : previewCodigo(form.fecha_ingreso)} disabled />
                        </Field>
                        <Field label="Fecha de ingreso" required><input type="date" className="input" name="fecha_ingreso" value={form.fecha_ingreso} onChange={handleChange} required /></Field>
                        <Field label="Puesto"><input className="input" name="puesto" value={form.puesto} onChange={handleChange} placeholder="Ej. Vendedor" /></Field>
                        <Field label="Salario bruto mensual"><input type="number" min="0" step="0.01" className="input" name="salario_bruto" value={form.salario_bruto} onChange={handleChange} /></Field>
                        <Field label="Sucursal" required>
                            <select className="input" name="id_sucursal" value={form.id_sucursal} onChange={handleChange} required>
                                <option value="">Selecciona...</option>
                                {sucursales.map(s => <option key={s.id_sucursal} value={s.id_sucursal}>{s.nombre}</option>)}
                            </select>
                        </Field>
                        <Field label="Rol en el sistema" required>
                            <select className="input" name="rol" value={form.rol} onChange={handleChange}>
                                <option value="EMPS">EMPS · Empleado de sucursal</option>
                                <option value="ADMS">ADMS · Administrador de sucursal</option>
                            </select>
                        </Field>
                    </div>

                    {editando && (
                        <>
                            <SectionTitle>Acceso al sistema</SectionTitle>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Nombre de usuario" required><input className="input font-mono" name="nombre_usuario" value={form.nombre_usuario} onChange={handleChange} /></Field>
                                <Field label="Nueva contraseña" hint="Déjalo vacío si no quieres cambiarla. Mínimo 6 caracteres.">
                                    <div className="relative">
                                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-400" />
                                        <input type="text" className="input pl-10" name="contrasena" value={form.contrasena} onChange={handleChange} autoComplete="new-password" />
                                    </div>
                                </Field>
                            </div>
                        </>
                    )}
                </form>
            </Modal>

            <Modal
                open={!!credenciales}
                onClose={cerrarCredenciales}
                title="Empleado registrado"
                size="sm"
                footer={<button className="btn-primary" onClick={cerrarCredenciales}>Entendido</button>}
            >
                {credenciales && (
                    <div className="text-center">
                        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                        <p className="mt-3 font-semibold">{credenciales.nombre}</p>
                        <p className="mt-1 text-sm text-noir-500">Entrega estos datos al empleado para que pueda entrar al sistema:</p>
                        <div className="mt-4 space-y-2 rounded-xl bg-noir-900 p-4 text-left text-ivoire">
                            <p className="flex justify-between"><span className="text-noir-300">Usuario</span><strong className="font-mono text-or-400">{credenciales.nombre_usuario}</strong></p>
                            <p className="flex justify-between"><span className="text-noir-300">Contraseña</span><strong className="font-mono text-or-400">{credenciales.contrasena}</strong></p>
                            <p className="flex justify-between"><span className="text-noir-300">Rol</span><strong>{credenciales.rol}</strong></p>
                        </div>
                        <p className="mt-3 text-xs text-noir-500">Recomiéndale cambiar su contraseña en “Mi perfil” al entrar por primera vez.</p>
                    </div>
                )}
            </Modal>
        </div>
    );
};
