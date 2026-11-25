import { Link } from 'react-router-dom';
import { LogIn, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/contextos';
import { Collage, Imagen } from '../components/Collage';

const catalogo = [
    { src: 'gato-mesa', pos: 'md:[grid-column:1] md:[grid-row:7/19]' },
    { src: 'gato-humo', pos: 'md:[grid-column:1] md:[grid-row:19/29]' },
    { src: 'gato-lentes', pos: 'md:[grid-column:2] md:[grid-row:7/22]' },
    { src: 'gato-cafe', pos: 'md:[grid-column:2] md:[grid-row:22/29]' },
    { src: 'gato-rojo', pos: 'md:[grid-column:3] md:[grid-row:1/13]' },
    { src: 'gato-taza', pos: 'md:[grid-column:3] md:[grid-row:13/19]' },
    { src: 'gato-collar', pos: 'md:[grid-column:3] md:[grid-row:19/29]' },
    { src: 'gato-sombrero', pos: 'md:[grid-column:4] md:[grid-row:1/13]' },
    { src: 'gato-mesa', pos: 'md:[grid-column:4] md:[grid-row:13/19]' },
    { src: 'gato-humo', pos: 'md:[grid-column:4] md:[grid-row:19/29]' },
    { src: 'gato-amarillo', pos: 'md:[grid-column:5] md:[grid-row:1/7]' },
    { src: 'gato-lentes', pos: 'md:[grid-column:5] md:[grid-row:7/22]' },
    { src: 'gato-cafe', pos: 'md:[grid-column:5] md:[grid-row:22/29]' },
    { src: 'gato-rojo', pos: 'md:[grid-column:6] md:[grid-row:1/13]' },
    { src: 'gato-taza', pos: 'md:[grid-column:6] md:[grid-row:13/19]' },
    { src: 'gato-collar', pos: 'md:[grid-column:6] md:[grid-row:19/29]' }
];

const Tarjeta = ({ children, className = '' }) => (
    <div className={`rounded-2xl border border-white/5 bg-carbon/95 px-5 py-5 text-[13px] leading-relaxed text-marfil/90 shadow-tarjeta sm:text-sm ${className}`}>
        {children}
    </div>
);

export const LandingPage = () => {
    const { isAuthenticated } = useAuth();

    return (
        <div>
            <section id="inicio" className="relative scroll-mt-16 bg-[url('/img/tienda.jpg')] bg-cover bg-center">
                <div className="absolute inset-0 bg-black/45" />
                <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-16 lg:px-8">
                    <div>
                        <h1 className="titulo-gato text-5xl text-white drop-shadow sm:text-6xl">
                            L’elegant
                            <span className="mt-3 block">
                                <span className="text-dorado">Chat</span> Noir
                            </span>
                        </h1>
                        <p className="mt-4 font-titulo text-2xl italic leading-snug text-white sm:text-3xl">
                            Tu tienda Departamental de Confianza
                        </p>
                        <img src="/img/logo-horizontal.jpg" alt="L'élégant Chat Noir Departamental" className="mt-6 w-full max-w-sm rounded-md border border-dorado/20 shadow-tarjeta" />
                        <div className="mt-6 flex flex-wrap gap-3">
                            {isAuthenticated ? (
                                <Link to="/panel" className="btn-gold"><LayoutDashboard className="h-4 w-4" /> Ir a mi panel</Link>
                            ) : (
                                <Link to="/login" className="btn-gold"><LogIn className="h-4 w-4" /> Iniciar sesión</Link>
                            )}
                            <a href="#catalogo" className="btn-outline backdrop-blur">Ver catálogo</a>
                        </div>
                    </div>

                    <Tarjeta className="border-t-2 border-t-dorado bg-carbon/85 backdrop-blur md:ml-auto md:max-w-md">
                        <h2 className="mb-4 font-baskerville text-lg font-bold uppercase tracking-wide text-dorado">Bienvenido a Chat Noir</h2>
                        <p className="text-justify">
                            Somos una tienda departamental de León, Guanajuato. En nuestras sucursales encuentras ropa para dama y
                            caballero, perfumería, calzado, accesorios, relojería y artículos para el hogar, todo con el estilo
                            clásico que nos distingue.
                        </p>
                        <p className="mt-4 text-justify">
                            Trabajamos con marcas de buena calidad y precios justos. Nuestra matriz está en el centro de León y
                            contamos con una sucursal en Plaza Mayor, donde nuestro personal te atiende con gusto todos los días.
                        </p>
                    </Tarjeta>
                </div>
            </section>

            <section id="catalogo" className="scroll-mt-16 bg-grafito">
                <div className="mx-auto max-w-6xl px-4 py-12 lg:px-8">
                    <div className="grid grid-cols-2 gap-x-3 [grid-auto-rows:7rem] sm:grid-cols-3 md:h-[30rem] md:grid-cols-6 md:[grid-auto-rows:auto] md:[grid-template-rows:repeat(28,minmax(0,1fr))]">
                        <h2 className="titulo-gato col-span-2 row-span-1 self-center text-3xl uppercase sm:col-span-3 md:[grid-column:1/3] md:[grid-row:1/7] md:text-[2.4rem]">
                            <span className="block text-dorado">Nuestro</span>
                            <span className="mt-2 block text-rojo">Catalogo</span>
                        </h2>
                        {catalogo.map((p, i) => <Imagen key={i} src={p.src} className={p.pos} />)}
                    </div>
                </div>
            </section>

            <section id="nosotros" className="scroll-mt-16 bg-pizarra">
                <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 lg:px-8">
                    <div>
                        <h2 className="titulo-gato ml-3 text-5xl text-white">Nosotros</h2>
                        <Tarjeta className="mt-4">
                            <p className="text-justify">
                                L’élégant Chat Noir nació en León con la idea de ofrecer moda y artículos para el hogar con un toque
                                elegante, sin que eso signifique pagar de más. Poco a poco crecimos y hoy atendemos a cientos de familias
                                en nuestras dos sucursales.
                            </p>
                            <p className="mt-4 text-justify">
                                Lo que nos mueve son nuestros valores: elegancia en cada detalle, buen servicio, honestidad con clientes
                                y proveedores, trabajo en equipo entre sucursales y calidad en todo lo que vendemos. Detrás de cada
                                venta hay un equipo que conoce la tienda y a sus clientes.
                            </p>
                        </Tarjeta>
                    </div>
                    <Collage className="md:ml-auto md:w-full lg:w-[26rem]" />
                </div>
            </section>

            <section id="mision" className="relative scroll-mt-16 bg-[url('/img/fondo-mision.jpg')] bg-cover bg-center">
                <div className="absolute inset-0 bg-black/55" />
                <div className="relative mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-2 md:gap-8 lg:px-8">
                    <div className="space-y-3">
                        <Tarjeta>
                            <h2 className="titulo-gato mb-2 text-4xl text-rojo">Misión</h2>
                            <p className="text-justify">
                                Ofrecer a nuestros clientes productos de moda, belleza y hogar con calidad y estilo, dando una atención
                                amable y rápida gracias a un personal capacitado y a una buena organización de nuestras compras y ventas.
                            </p>
                        </Tarjeta>
                        <img src="/img/vision.jpg" alt="" className="aspect-[305/118] w-full rounded-2xl object-cover" />
                    </div>
                    <div className="space-y-3 md:pt-1">
                        <img src="/img/mision.jpg" alt="" className="aspect-[305/119] w-full rounded-2xl object-cover" />
                        <Tarjeta className="pb-8">
                            <h2 className="titulo-gato mb-2 text-4xl text-dorado">Visión</h2>
                            <p className="text-justify">
                                Ser la tienda departamental preferida del Bajío, reconocida por su elegancia, su servicio y por usar la
                                tecnología para atender mejor a sus clientes en cada sucursal.
                            </p>
                        </Tarjeta>
                    </div>
                </div>
            </section>
        </div>
    );
};
