import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileBarChart, ArrowLeft, Printer, Search, X } from 'lucide-react';
import { useUI } from '../context/contextos';
import { getReporteComprasApi } from '../services/api';
import { PageHeader, Spinner, EmptyState, Field, EstatusCompraBadge } from '../components/ui';
import { money, formatFechaHora, fechaHoraActual } from '../utils/format';

const INICIAL = { estatus: 'TODOS', fecha_inicio: '', fecha_fin: '' };

export const ReporteComprasPage = () => {
    const { notify } = useUI();
    const [form, setForm] = useState(INICIAL);
    const [filtros, setFiltros] = useState(INICIAL);
    const [reporte, setReporte] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let activo = true;
        getReporteComprasApi(filtros)
            .then(data => { if (activo) setReporte(data); })
            .catch(err => { if (activo) notify(err.message, 'error'); })
            .finally(() => { if (activo) setLoading(false); });
        return () => { activo = false; };
    }, [filtros, notify]);

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Link to="/compras" className="no-print mb-4 inline-flex items-center gap-1 text-sm font-semibold text-noir-600 hover:text-noir-900">
                <ArrowLeft className="h-4 w-4" /> Regresar a pedidos de compra
            </Link>
            <PageHeader
                icon={FileBarChart}
                title="Reporte de pedidos de compra"
                description={`Generado: ${fechaHoraActual()}`}
                actions={<button className="btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Imprimir</button>}
                help="Lista todos los productos de los pedidos de compra, del más reciente al más antiguo. Puedes filtrar por estatus o por rango de fechas."
            />

            <div className="no-print card mb-4 p-4">
                <form onSubmit={(e) => { e.preventDefault(); setFiltros({ ...form }); }} className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
                    <Field label="Estatus">
                        <select className="input" value={form.estatus} onChange={(e) => setForm({ ...form, estatus: e.target.value })}>
                            <option value="TODOS">Todos</option>
                            <option value="PENDIENTE">Pendiente</option>
                            <option value="ATENDIDA">Atendida</option>
                            <option value="CANCELADA">Cancelada</option>
                            <option value="ELIMINADA">Eliminada</option>
                        </select>
                    </Field>
                    <Field label="Desde"><input type="date" className="input" value={form.fecha_inicio} onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })} /></Field>
                    <Field label="Hasta"><input type="date" className="input" value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} /></Field>
                    <div className="flex items-end gap-2">
                        <button className="btn-primary"><Search className="h-4 w-4" /> Generar</button>
                        <button type="button" className="btn-outline" onClick={() => { setForm(INICIAL); setFiltros(INICIAL); }} title="Quitar filtros"><X className="h-4 w-4" /></button>
                    </div>
                </form>
            </div>

            <div className="card overflow-hidden">
                {loading ? <Spinner text="Generando reporte..." /> : !reporte || reporte.filas.length === 0 ? (
                    <EmptyState title="Sin compras" message="No hay pedidos de compra con estos filtros." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-base">
                            <thead>
                                <tr>
                                    <th>Id compra</th>
                                    <th>Fecha</th>
                                    <th>Estatus</th>
                                    <th>Producto</th>
                                    <th className="text-center">Cantidad</th>
                                    <th className="text-right">Precio unitario</th>
                                    <th className="text-right">Subtotal</th>
                                    <th className="text-right">IVA</th>
                                    <th className="text-right">Total a pagar</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reporte.filas.map((f, i) => (
                                    <tr key={`${f.id_compra}-${i}`}>
                                        <td className="font-semibold">#{f.id_compra}</td>
                                        <td className="whitespace-nowrap font-mono text-xs">{formatFechaHora(f.fecha)}</td>
                                        <td><EstatusCompraBadge estatus={f.estatus} /></td>
                                        <td>{f.producto}</td>
                                        <td className="text-center">{f.cantidad}</td>
                                        <td className="whitespace-nowrap text-right">{money(f.precio_unitario)}</td>
                                        <td className="whitespace-nowrap text-right">{money(f.subtotal)}</td>
                                        <td className="whitespace-nowrap text-right">{money(f.iva)}</td>
                                        <td className="whitespace-nowrap text-right font-semibold">{money(f.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-noir-50 font-bold">
                                    <td colSpan={4} className="px-3 py-3 text-right">Totales</td>
                                    <td className="px-3 py-3 text-center">{reporte.totales.cantidad}</td>
                                    <td></td>
                                    <td className="px-3 py-3 text-right">{money(reporte.totales.subtotal)}</td>
                                    <td className="px-3 py-3 text-right">{money(reporte.totales.iva)}</td>
                                    <td className="px-3 py-3 text-right">{money(reporte.totales.total)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};
