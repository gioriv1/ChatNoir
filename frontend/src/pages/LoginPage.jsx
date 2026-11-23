import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/contextos';
import { LoginForm } from '../components/LoginForm';

export const LoginPage = () => {
    const { isAuthenticated, loading } = useAuth();

    if (!loading && isAuthenticated) return <Navigate to="/panel" replace />;

    return (
        <div className="relative flex min-h-screen items-center justify-center bg-[url('/img/tienda.jpg')] bg-cover bg-center px-4 py-10 font-open">
            <div className="absolute inset-0 bg-black/25" />
            <div className="relative grid w-full max-w-[74rem] gap-6 rounded-[1.75rem] bg-carbon p-3 sm:p-4 md:grid-cols-[1fr_1.07fr] md:gap-6 md:py-6 md:pr-9 md:pl-3">
                <img src="/img/logo.jpg" alt="L'élégant Chat Noir Departamental" className="mx-auto w-full max-w-xs rounded-2xl md:max-w-none md:-my-3" />

                <div className="flex flex-col justify-center rounded-[1.75rem] bg-acero px-6 py-8 sm:px-11">
                    <h1 className="text-center font-baskerville text-3xl tracking-tight sm:text-[2.7rem]">
                        <span className="text-dorado">INICIAR</span> <span className="text-rojo">SESION</span>
                    </h1>
                    <LoginForm />
                    <Link to="/" className="mt-6 ml-6 self-start text-lg text-black underline hover:text-white">
                        &lt;&lt;regresar
                    </Link>
                </div>
            </div>
        </div>
    );
};
