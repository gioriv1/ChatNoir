import { useAuth } from '../context/contextos';

export const Footer = () => {
    const { isAuthenticated } = useAuth();
    if (!isAuthenticated) return null;

    return (
        <footer className="no-print mt-auto border-t border-or-500/20 bg-noir-950 text-noir-300">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs sm:flex-row sm:px-6 lg:px-8">
                <img src="/img/logo-nav.jpg" alt="L'élégant Chat Noir" className="h-8" />
                <p>© {new Date().getFullYear()} L'élégant Chat Noir · León, Guanajuato</p>
            </div>
        </footer>
    );
};
