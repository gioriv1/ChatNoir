import { useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { UIContext } from './contextos';

const ICONOS = {
    success: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />,
    error: <XCircle className="h-5 w-5 shrink-0 text-rojo-claro" />,
    warning: <AlertTriangle className="h-5 w-5 shrink-0 text-dorado" />,
    info: <Info className="h-5 w-5 shrink-0 text-sky-300" />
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
                    <div key={t.id} className="flex items-start gap-3 rounded-2xl border border-dorado/30 border-l-4 border-l-dorado bg-tinta px-4 py-3 text-sm text-marfil shadow-2xl shadow-black/60">
                        {ICONOS[t.type] || ICONOS.info}
                        <span className="font-medium leading-snug">{t.message}</span>
                    </div>
                ))}
            </div>

            {dialog && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
                    <div className="w-full max-w-md rounded-[1.75rem] border border-white/10 bg-carbon p-6 shadow-2xl shadow-black/60">
                        <div className="flex items-start gap-4">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${dialog.danger ? 'bg-rojo/20 text-rojo-claro' : 'bg-dorado/15 text-dorado'}`}>
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="font-baskerville text-xl font-bold text-marfil">{dialog.title}</h3>
                                {dialog.message && <p className="mt-2 text-sm leading-relaxed text-humo">{dialog.message}</p>}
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

