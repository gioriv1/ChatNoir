const piezas = [
    { src: 'gato-sombrero', pos: 'md:[grid-column:1] md:[grid-row:1/13]' },
    { src: 'gato-mesa', pos: 'md:[grid-column:1] md:[grid-row:13/19]' },
    { src: 'gato-humo', pos: 'md:[grid-column:1] md:[grid-row:19/29]' },
    { src: 'gato-amarillo', pos: 'md:[grid-column:2] md:[grid-row:1/7]' },
    { src: 'gato-lentes', pos: 'md:[grid-column:2] md:[grid-row:7/22]' },
    { src: 'gato-cafe', pos: 'md:[grid-column:2] md:[grid-row:22/29]' },
    { src: 'gato-rojo', pos: 'md:[grid-column:3] md:[grid-row:1/13]' },
    { src: 'gato-taza', pos: 'md:[grid-column:3] md:[grid-row:13/19]' },
    { src: 'gato-collar', pos: 'md:[grid-column:3] md:[grid-row:19/29]' }
];

export const Imagen = ({ src, className = '' }) => (
    <div className={`pb-3 ${className}`}>
        <div className="h-full w-full overflow-hidden rounded-xl ring-1 ring-white/10">
            <img src={`/img/${src}.jpg`} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
        </div>
    </div>
);

export const Collage = ({ className = '' }) => (
    <div className={`grid grid-cols-3 gap-x-3 [grid-auto-rows:7rem] md:h-[28rem] md:[grid-auto-rows:auto] md:[grid-template-rows:repeat(28,minmax(0,1fr))] ${className}`}>
        {piezas.map(p => <Imagen key={p.src} src={p.src} className={p.pos} />)}
    </div>
);
