import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/contextos';
import { LoginForm } from '../components/LoginForm';

export const LoginPage = () => {
    const { isAuthenticated, loading } = useAuth();

    if (!loading && isAuthenticated) return <Navigate to="/panel" replace />;

    return (
        <div className="relative flex min-h-screen items-center justify-center bg-[url('/img/tienda.jpg')] bg-cover bg-center px-4 py-10">
            <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-black/30 to-black/60" />
            <div className="relative grid w-full max-w-[74rem] gap-6 rounded-[1.75rem] border border-dorado/20 bg-carbon/95 p-3 shadow-2xl shadow-black/60 backdrop-blur sm:p-4 md:grid-cols-[1fr_1.07fr] md:gap-6 md:py-6 md:pr-9 md:pl-3">
                <img src="/img/logo.jpg" alt="L'élégant Chat Noir Departamental" className="mx-auto w-full max-w-xs rounded-2xl md:max-w-none md:-my-3" />

                <div className="flex flex-col justify-center rounded-[1.75rem] border border-white/5 bg-acero px-6 py-8 sm:px-11">
                    <h1 className="text-center font-baskerville text-3xl tracking-tight sm:text-[2.7rem]">
                        <span className="text-dorado">INICIAR</span> <span className="text-rojo-claro">SESIÓN</span>
                    </h1>
                    <LoginForm />
                    <Link to="/" className="mt-8 inline-flex items-center gap-1.5 self-start text-base text-humo underline underline-offset-4 transition hover:text-dorado">
                        <ArrowLeft className="h-4 w-4" /> Regresar al inicio
                    </Link>
                </div>
            </div>
        </div>
    );
};
