import { useEffect, useState } from 'react';
import { UserCircle, KeyRound, Save, Upload } from 'lucide-react';
import { useAuth } from '../context/contextos';
import { useUI } from '../context/contextos';
import { getMeApi, cambiarContrasenaApi, actualizarPerfilApi } from '../services/api';
import { PageHeader, Field, Dato, Foto, Spinner, SectionTitle } from '../components/ui';
import { formatFecha, imagenABase64, money } from '../utils/format';

const CAMPOS_CONTACTO = [
    { name: 'telefono', label: 'Teléfono' },
    { name: 'email', label: 'Correo electrónico', type: 'email' },
    { name: 'domicilio', label: 'Domicilio', span: true },
    { name: 'codigo_postal', label: 'Código postal' },
    { name: 'ciudad', label: 'Ciudad' },
    { name: 'estado', label: 'Estado' }
];

export const PerfilPage = () => {
    const { user } = useAuth();
    const { notify } = useUI();
    const [empleado, setEmpleado] = useState(null);
    const [contacto, setContacto] = useState({});
    const [loading, setLoading] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [pass, setPass] = useState({ actual: '', nueva: '', confirmar: '' });

    useEffect(() => {
        getMeApi()
            .then(data => {
                setEmpleado(data.empleado);
                if (data.empleado) {
                    const inicial = {};
                    [...CAMPOS_CONTACTO.map(c => c.name), 'foto'].forEach(c => { inicial[c] = data.empleado[c] || ''; });
                    setContacto(inicial);
                }
            })
            .catch(err => notify(err.message, 'error'))
            .finally(() => setLoading(false));
    }, [notify]);

    const handleFoto = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            setContacto(c => ({ ...c, foto: '' }));
            const base64 = await imagenABase64(file, 400);
            setContacto(c => ({ ...c, foto: base64 }));
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    const guardarContacto = async (e) => {
        e.preventDefault();
        try {
            setGuardando(true);
            const data = await actualizarPerfilApi(contacto);
            notify(data.mensaje);
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setGuardando(false);
        }
    };

    const cambiarPass = async (e) => {
        e.preventDefault();
        if (pass.nueva !== pass.confirmar) {
            notify('La nueva contraseña y su confirmación no coinciden.', 'warning');
            return;
        }
        try {
            const data = await cambiarContrasenaApi(pass.actual, pass.nueva);
            notify(data.mensaje);
            setPass({ actual: '', nueva: '', confirmar: '' });
        } catch (err) {
            notify(err.message, 'error');
        }
    };

    if (loading) return <Spinner text="Cargando tu perfil..." />;

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <PageHeader
                icon={UserCircle}
                title="Mi perfil"
                description="Consulta tus datos y cambia tu contraseña."
                help="Puedes cambiar tu contraseña y tus datos de contacto. Tu nombre de usuario y tus datos laborales solo los puede cambiar un administrador."
            />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <div className="card p-6">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                            <Foto src={contacto.foto || empleado?.foto} alt={user.nombre} className="h-24 w-24" />
                            <div>
                                <p className="font-baskerville text-2xl font-bold">{user.nombre}</p>
                                <p className="text-sm text-dorado">{user.rol_nombre} ({user.rol})</p>
                                <p className="text-sm text-humo">Usuario: <strong>{user.nombre_usuario}</strong> · {user.sucursal}</p>
                            </div>
                        </div>

                        {empleado && (
                            <dl className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
                                <Dato label="Código de empleado">{empleado.codigo_empleado}</Dato>
                                <Dato label="Puesto">{empleado.puesto}</Dato>
                                <Dato label="Fecha de ingreso">{formatFecha(empleado.fecha_ingreso)}</Dato>
                                <Dato label="Fecha de nacimiento">{formatFecha(empleado.fecha_nacimiento)}</Dato>
                                <Dato label="RFC">{empleado.rfc}</Dato>
                                <Dato label="CURP">{empleado.curp}</Dato>
                                <Dato label="Salario bruto mensual">{money(empleado.salario_bruto)}</Dato>
                                <Dato label="Género">{empleado.genero}</Dato>
                            </dl>
                        )}
                    </div>

                    {empleado && (
                        <form onSubmit={guardarContacto} className="card p-6">
                            <SectionTitle>Mis datos de contacto</SectionTitle>
                            <div className="grid gap-4 sm:grid-cols-2">
                                {CAMPOS_CONTACTO.map(c => (
                                    <Field key={c.name} label={c.label} className={c.span ? 'sm:col-span-2' : ''}>
                                        <input
                                            className="input"
                                            type={c.type || 'text'}
                                            value={contacto[c.name]}
                                            onChange={(e) => setContacto({ ...contacto, [c.name]: e.target.value })}
                                        />
                                    </Field>
                                ))}
                                <Field label="Foto" className="sm:col-span-2" hint="Formatos JPG o PNG. Se ajusta automáticamente.">
                                    <label className="btn-outline cursor-pointer">
                                        <Upload className="h-4 w-4" /> Elegir foto
                                        <input type="file" accept="image/*" className="hidden" onChange={handleFoto} />
                                    </label>
                                </Field>
                            </div>
                            <div className="mt-5 flex justify-end">
                                <button className="btn-primary" disabled={guardando}>
                                    <Save className="h-4 w-4" /> {guardando ? 'Guardando...' : 'Guardar mis datos'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                <form onSubmit={cambiarPass} className="card h-fit p-6">
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-dorado/40 bg-tinta text-dorado"><KeyRound className="h-5 w-5" /></div>
                        <h2 className="font-baskerville text-lg font-bold text-dorado">Cambiar mi contraseña</h2>
                    </div>
                    <div className="space-y-4">
                        <Field label="Contraseña actual" required>
                            <input className="input" type="password" value={pass.actual} onChange={(e) => setPass({ ...pass, actual: e.target.value })} autoComplete="current-password" required />
                        </Field>
                        <Field label="Nueva contraseña" required hint="Mínimo 6 caracteres.">
                            <input className="input" type="password" value={pass.nueva} onChange={(e) => setPass({ ...pass, nueva: e.target.value })} autoComplete="new-password" minLength={6} required />
                        </Field>
                        <Field label="Confirma la nueva contraseña" required>
                            <input className="input" type="password" value={pass.confirmar} onChange={(e) => setPass({ ...pass, confirmar: e.target.value })} autoComplete="new-password" required />
                        </Field>
                        <button className="btn-gold w-full"><KeyRound className="h-4 w-4" /> Cambiar contraseña</button>
                    </div>
                </form>
            </div>
        </div>
    );
};
