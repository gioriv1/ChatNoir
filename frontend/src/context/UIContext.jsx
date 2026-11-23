import { useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { UIContext } from './contextos';

const ICONOS = {
    success: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />,
    error: <XCircle className="h-5 w-5 shrink-0 text-red-400" />,
    warning: <AlertTriangle className="h-5 w-5 shrink-0 text-or-400" />,
    info: <Info className="h-5 w-5 shrink-0 text-sky-400" />
};

export const UIProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const [dialog, setDialog] = useState(null);
    const resolver = useRef(null);

    const notify = useCallback((message, type = 'success') => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500);
    }, []);

    const confirm = useCallback((options) => new Promise((resolve) => {
        resolver.current = resolve;
        setDialog({
            title: '¿Estás seguro?',
            confirmText: 'Sí, continuar',
            cancelText: 'No, regresar',
            danger: false,
            ...options
        });
    }), []);

    const cerrarDialogo = (respuesta) => {
        setDialog(null);
        if (resolver.current) resolver.current(respuesta);
        resolver.current = null;
    };

    return (
        <UIContext.Provider value={{ notify, confirm }}>
            {children}

            <div className="no-print fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
                {toasts.map(t => (
                    <div key={t.id} className="flex items-start gap-3 rounded-2xl border border-or-500/30 bg-noir-900 px-4 py-3 text-sm text-ivoire shadow-2xl">
                        {ICONOS[t.type] || ICONOS.info}
                        <span className="font-medium leading-snug">{t.message}</span>
                    </div>
                ))}
            </div>

            {dialog && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-noir-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="flex items-start gap-4">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${dialog.danger ? 'bg-red-100 text-red-700' : 'bg-or-100 text-or-700'}`}>
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="font-display text-xl font-semibold text-noir-900">{dialog.title}</h3>
                                {dialog.message && <p className="mt-2 text-sm leading-relaxed text-noir-600">{dialog.message}</p>}
                            </div>
                        </div>
                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button className="btn-outline" onClick={() => cerrarDialogo(false)}>{dialog.cancelText}</button>
                            <button className={dialog.danger ? 'btn-danger' : 'btn-primary'} onClick={() => cerrarDialogo(true)} autoFocus>
                                {dialog.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </UIContext.Provider>
    );
};

