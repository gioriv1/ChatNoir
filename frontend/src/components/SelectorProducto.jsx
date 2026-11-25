import { useMemo, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { Foto } from './ui';
import { money } from '../utils/format';

export const SelectorProducto = ({ productos, onSelect, mostrarStock = false }) => {
    const [texto, setTexto] = useState('');

    const resultados = useMemo(() => {
        const t = texto.trim().toLowerCase();
        if (!t) return [];
        return productos
            .filter(p => [p.nombre, p.marca, p.codigo_barras, p.departamento].some(v => v && v.toLowerCase().includes(t)))
            .slice(0, 8);
    }, [texto, productos]);

    const elegir = (p) => {
        onSelect(p);
        setTexto('');
    };

    return (
        <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-niebla" />
            <input
                className="input pl-10"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Escribe el nombre, marca o código de barras del producto..."
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        if (resultados[0]) elegir(resultados[0]);
                    }
                }}
            />
            {texto.trim() && (
                <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-white/15 bg-carbon shadow-xl shadow-black/60">
                    {resultados.length === 0 ? (
                        <p className="px-4 py-3 text-sm text-humo">No se encontró ningún producto con “{texto}”.</p>
                    ) : resultados.map(p => (
                        <button
                            type="button"
                            key={p.id_producto}
                            onClick={() => elegir(p)}
                            className="flex w-full items-center gap-3 border-b border-white/5 px-3 py-2 text-left last:border-0 hover:bg-white/5"
                        >
                            <Foto src={p.foto} alt={p.nombre} className="h-10 w-10" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold">{p.nombre}</p>
                                <p className="truncate text-xs text-humo">
                                    {[p.marca, p.codigo_barras].filter(Boolean).join(' · ')}
                                    {mostrarStock && <> · Stock: <strong className={p.existencia > 0 ? 'text-emerald-300' : 'text-rojo-claro'}>{p.existencia}</strong></>}
                                </p>
                            </div>
                            <span className="whitespace-nowrap text-sm font-semibold">{money(p.precio_sugerido)}</span>
                            <Plus className="h-4 w-4 text-dorado" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
