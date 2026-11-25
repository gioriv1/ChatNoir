import { useLocation } from 'react-router-dom';

export const Footer = () => {
    const { pathname } = useLocation();
    if (pathname === '/login') return null;

    return (
        <footer className="no-print mt-auto border-t border-dorado/20 bg-carbon text-humo">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs sm:flex-row sm:px-6 lg:px-8">
                <img src="/img/logo-nav.jpg" alt="L'élégant Chat Noir" className="h-9" />
                <p className="font-baskerville italic text-marfil/80">Tu tienda departamental de confianza</p>
                <p>© {new Date().getFullYear()} L'élégant Chat Noir · León, Guanajuato</p>
            </div>
        </footer>
    );
};
