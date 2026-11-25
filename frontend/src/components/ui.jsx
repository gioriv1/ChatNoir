import { useEffect } from 'react';
import { X, Info, PackageOpen, ImageOff } from 'lucide-react';

export const Spinner = ({ text = 'Cargando...' }) => (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-dorado border-t-transparent" />
        <p className="text-sm font-medium text-humo">{text}</p>
    </div>
);

export const EmptyState = ({ title = 'No hay registros', message, icon: Icon = PackageOpen, children }) => (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-14 text-center">
        <div className="mb-1 flex h-16 w-16 items-center justify-center rounded-full border border-dorado/20 bg-tinta">
            <Icon className="h-8 w-8 text-dorado/70" />
        </div>
        <p className="font-semibold text-marfil">{title}</p>
        {message && <p className="max-w-md text-sm text-humo">{message}</p>}
        {children}
    </div>
);

export const PageHeader = ({ icon: Icon, title, description, actions, help }) => (
    <div className="mb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-4">
                {Icon && (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-dorado/40 bg-tinta text-dorado shadow-tarjeta">
                        <Icon className="h-7 w-7" />
                    </div>
                )}
                <div>
                    <h1 className="titulo-gato text-4xl text-marfil sm:text-5xl">{title}</h1>
                    <div className="mt-2 h-0.5 w-16 rounded-full bg-gradient-to-r from-dorado to-rojo" />
                    {description && <p className="mt-2 text-sm text-humo">{description}</p>}
                </div>
            </div>
            {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
        </div>
        {help && (
            <div className="no-print mt-5 flex items-start gap-3 rounded-xl border border-dorado/25 border-l-4 border-l-dorado bg-dorado/10 px-4 py-3 text-sm text-marfil/90">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-dorado" />
                <div className="leading-relaxed">{help}</div>
            </div>
        )}
    </div>
);

export const Modal = ({ open, onClose, title, subtitle, children, footer, size = 'lg' }) => {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [open, onClose]);

    if (!open) return null;
    const widths = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' };

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
            <div className={`flex max-h-[95vh] w-full ${widths[size]} flex-col overflow-hidden rounded-t-[1.75rem] border border-white/10 bg-carbon shadow-2xl shadow-black/60 sm:rounded-[1.75rem]`}>
                <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-tinta px-5 py-4 sm:px-6">
                    <div>
                        <h2 className="font-baskerville text-xl font-bold text-dorado">{title}</h2>
                        {subtitle && <p className="mt-0.5 text-sm text-humo">{subtitle}</p>}
                    </div>
                    <button className="btn-icon" onClick={onClose} title="Cerrar ventana" aria-label="Cerrar">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
                {footer && (
                    <div className="flex flex-col-reverse gap-2 border-t border-white/10 bg-tinta/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};

export const Field = ({ label, required, hint, children, className = '' }) => (
    <label className={`block ${className}`}>
        <span className="mb-1.5 block text-sm font-semibold text-marfil/90">
            {label} {required && <span className="text-rojo-claro" title="Obligatorio">*</span>}
        </span>
        {children}
        {hint && <span className="mt-1 block text-xs text-niebla">{hint}</span>}
    </label>
);

export const SectionTitle = ({ children }) => (
    <h3 className="mb-3 mt-5 border-b border-white/10 pb-2 font-baskerville text-sm font-bold uppercase tracking-widest text-dorado">{children}</h3>
);

const BADGE_STYLES = {
    green: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
    red: 'bg-rojo/20 text-rojo-claro ring-rojo/40',
    gold: 'bg-dorado/15 text-dorado-claro ring-dorado/40',
    gray: 'bg-white/10 text-humo ring-white/15',
    blue: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
    dark: 'bg-tinta text-marfil ring-white/10'
};

export const Badge = ({ color = 'gray', children }) => (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${BADGE_STYLES[color]}`}>
        {children}
    </span>
);

export const EstatusBadge = ({ activo, textoActivo = 'Activo', textoInactivo = 'Inactivo' }) => (
    <Badge color={activo ? 'green' : 'red'}>{activo ? textoActivo : textoInactivo}</Badge>
);

const COLOR_COMPRA = { PENDIENTE: 'gold', ATENDIDA: 'green', CANCELADA: 'gray', ELIMINADA: 'red' };
export const EstatusCompraBadge = ({ estatus }) => <Badge color={COLOR_COMPRA[estatus] || 'gray'}>{estatus}</Badge>;

export const Foto = ({ src, alt, className = 'h-12 w-12' }) => (
    src ? (
        <img src={src} alt={alt} className={`${className} rounded-xl border border-white/10 object-cover`} />
    ) : (
        <div className={`${className} flex items-center justify-center rounded-xl border border-dashed border-white/15 bg-acero/50 text-niebla`} title="Sin foto">
            <ImageOff className="h-1/2 w-1/2" />
        </div>
    )
);

export const Dato = ({ label, children, className = '' }) => (
    <div className={className}>
        <dt className="text-xs font-semibold uppercase tracking-wide text-niebla">{label}</dt>
        <dd className="mt-0.5 break-words text-sm text-marfil">{children ?? '—'}</dd>
    </div>
);

export const Checkbox = ({ checked, onChange, label }) => (
    <label className={`inline-flex cursor-pointer select-none items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${checked ? 'border-dorado/60 bg-dorado/10 text-marfil' : 'border-white/15 bg-white/5 text-humo hover:border-dorado/40'}`}>
        <input type="checkbox" className="h-4 w-4 accent-dorado" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {label}
    </label>
);
