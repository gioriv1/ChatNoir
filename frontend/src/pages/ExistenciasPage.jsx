import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, ArrowLeft, Printer, Search } from 'lucide-react';
import { useUI } from '../context/contextos';
import { getReporteInventarioApi, getSucursalesApi } from '../services/api';
import { PageHeader, Spinner, EmptyState } from '../components/ui';
import { money, fechaHoraActual } from '../utils/format';

export const ExistenciasPage = () => {
    const { notify } = useUI();
    const [sucursales, setSucursales] = useState([]);
    const [idSucursal, setIdSucursal] = useState('');
    const [busqueda, setBusqueda] = useState('');
    const [filtro, setFiltro] = useState('');
    const [reporte, setReporte] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getSucursalesApi().then(d => setSucursales(d.sucursales)).catch(() => {});
    }, []);

    useEffect(() => {
        let activo = true;
        getReporteInventarioApi({ id_sucursal: idSucursal, q: filtro })
            .then(data => { if (activo) setReporte(data); })
            .catch(err => { if (activo) notify(err.message, 'error'); })
            .finally(() => { if (activo) setLoading(false); });
        return () => { activo = false; };
    }, [idSucursal, filtro, notify]);

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Link to="/productos" className="no-print mb-4 inline-flex items-center gap-1 text-sm font-semibold text-noir-600 hover:text-noir-900">
                <ArrowLeft className="h-4 w-4" /> Regresar a productos
            </Link>
            <PageHeader
                icon={ClipboardList}
                title="Reporte de existencias en inventario"
                description={`Generado: ${fechaHoraActual()}`}
                actions={<button className="btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Imprimir</button>}
                help="Muestra cuántas piezas hay de cada producto activo en cada sucursal. Puedes filtrar por sucursal o buscar un producto. Usa “Imprimir” para obtener el reporte en papel o PDF."
            />

            <div className="no-print card mb-4 p-4">
                <form onSubmit={(e) => { e.preventDefault(); setFiltro(busqueda.trim()); }} className="flex flex-col gap-3 md:flex-row">
                    <select className="input md:w-64" value={idSucursal} onChange={(e) => setIdSucursal(e.target.value)}>
                        <option value="">Todas las sucursales</option>
                        {sucursales.map(s => <option key={s.id_sucursal} value={s.id_sucursal}>{s.nombre}</option>)}
                    </select>
                    <input className="input flex-1" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar producto, marca, departamento o código..." />
                    <button className="btn-primary"><Search className="h-4 w-4" /> Buscar</button>
                </form>
            </div>

            <div className="card overflow-hidden">
                {loading ? <Spinner text="Generando reporte..." /> : !reporte || reporte.filas.length === 0 ? (
                    <EmptyState title="Sin resultados" message="No hay productos que coincidan con el filtro." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-base">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Producto</th>
                                    <th>Marca</th>
                                    <th>Departamento</th>
                                    <th>Código de barras</th>
                                    <th>Sucursal</th>
                                    <th className="text-right">Precio inventario</th>
                                    <th className="text-right">Precio sugerido</th>
                                    <th className="text-center">Existencia</th>
                                    <th className="text-right">Valor inventario</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reporte.filas.map(f => (
                                    <tr key={`${f.id_producto}-${f.id_sucursal}`}>
                                        <td>{f.id_producto}</td>
                                        <td className="font-semibold">{f.nombre}</td>
                                        <td>{f.marca || '—'}</td>
                                        <td>{f.departamento || '—'}</td>
                                        <td className="font-mono text-xs">{f.codigo_barras || '—'}</td>
                                        <td>{f.sucursal}</td>
                                        <td className="text-right">{f.precio_inventario || '—'}</td>
                                        <td className="text-right">{money(f.precio_sugerido)}</td>
                                        <td className={`text-center font-bold ${f.existencia === 0 ? 'text-red-700' : ''}`}>{f.existencia}</td>
                                        <td className="text-right">{money(f.valor_inventario)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-noir-50 font-bold">
                                    <td colSpan={8} className="px-3 py-3 text-right">Totales</td>
                                    <td className="px-3 py-3 text-center">{reporte.totales.existencia}</td>
                                    <td className="px-3 py-3 text-right">{money(reporte.totales.valor_inventario)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};
