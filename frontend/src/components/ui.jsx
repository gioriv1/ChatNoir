import { useEffect } from 'react';
import { X, Info, PackageOpen, ImageOff } from 'lucide-react';

export const Spinner = ({ text = 'Cargando...' }) => (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-or-500 border-t-transparent" />
        <p className="text-sm font-medium text-noir-500">{text}</p>
    </div>
);

export const EmptyState = ({ title = 'No hay registros', message, icon: Icon = PackageOpen, children }) => (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-14 text-center">
        <Icon className="h-12 w-12 text-noir-300" />
        <p className="font-semibold text-noir-700">{title}</p>
        {message && <p className="max-w-md text-sm text-noir-500">{message}</p>}
        {children}
    </div>
);

export const PageHeader = ({ icon: Icon, title, description, actions, help }) => (
    <div className="mb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-4">
                {Icon && (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-noir-900 text-or-400">
                        <Icon className="h-6 w-6" />
                    </div>
                )}
                <div>
                    <h1 className="font-display text-3xl font-semibold text-noir-900">{title}</h1>
                    {description && <p className="mt-1 text-sm text-noir-500">{description}</p>}
                </div>
            </div>
            {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
        </div>
        {help && (
            <div className="no-print mt-4 flex items-start gap-3 rounded-xl border border-or-200 bg-or-100/60 px-4 py-3 text-sm text-noir-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-or-700" />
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-noir-950/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
            <div className={`flex max-h-[95vh] w-full ${widths[size]} flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl`}>
                <div className="flex items-start justify-between gap-4 border-b border-noir-100 px-5 py-4 sm:px-6">
                    <div>
                        <h2 className="font-display text-xl font-semibold text-noir-900">{title}</h2>
                        {subtitle && <p className="mt-0.5 text-sm text-noir-500">{subtitle}</p>}
                    </div>
                    <button className="btn-icon" onClick={onClose} title="Cerrar ventana" aria-label="Cerrar">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
                {footer && (
                    <div className="flex flex-col-reverse gap-2 border-t border-noir-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};

export const Field = ({ label, required, hint, children, className = '' }) => (
    <label className={`block ${className}`}>
        <span className="mb-1.5 block text-sm font-semibold text-noir-700">
            {label} {required && <span className="text-red-600" title="Obligatorio">*</span>}
        </span>
        {children}
        {hint && <span className="mt-1 block text-xs text-noir-500">{hint}</span>}
    </label>
);

export const SectionTitle = ({ children }) => (
    <h3 className="mb-3 mt-2 border-b border-noir-100 pb-2 text-xs font-bold uppercase tracking-widest text-or-700">{children}</h3>
);

const BADGE_STYLES = {
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    red: 'bg-red-50 text-red-700 ring-red-600/20',
    gold: 'bg-or-100 text-or-700 ring-or-600/30',
    gray: 'bg-noir-100 text-noir-600 ring-noir-500/20',
    blue: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    dark: 'bg-noir-900 text-ivoire ring-noir-900'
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
        <img src={src} alt={alt} className={`${className} rounded-xl border border-noir-100 object-cover`} />
    ) : (
        <div className={`${className} flex items-center justify-center rounded-xl border border-dashed border-noir-200 bg-noir-50 text-noir-300`} title="Sin foto">
            <ImageOff className="h-1/2 w-1/2" />
        </div>
    )
);

export const Dato = ({ label, children, className = '' }) => (
    <div className={className}>
        <dt className="text-xs font-semibold uppercase tracking-wide text-noir-400">{label}</dt>
        <dd className="mt-0.5 break-words text-sm text-noir-900">{children ?? '—'}</dd>
    </div>
);

export const Checkbox = ({ checked, onChange, label }) => (
    <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-xl border border-noir-200 bg-white px-3.5 py-2.5 text-sm font-medium text-noir-700 hover:border-noir-400">
        <input type="checkbox" className="h-4 w-4 accent-noir-900" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {label}
    </label>
);
