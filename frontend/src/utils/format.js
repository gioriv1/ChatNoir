const pad = (n) => String(n).padStart(2, '0');

export const formatFecha = (valor) => {
    if (!valor) return '—';
    const m = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(valor);
};

export const formatFechaHora = (valor) => {
    if (!valor) return '—';
    const m = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
    return m ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}-${m[5]}-${m[6]}` : String(valor);
};

export const fechaHoraActual = (d = new Date()) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;

export const fechaActual = (d = new Date()) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

export const horaActual = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

const moneyFormatter = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const money = (n) => moneyFormatter.format(Number(n) || 0);

export const aNumero = (valor) => Number(String(valor ?? '').replace(/[^0-9.]/g, '')) || 0;

export const ROLES = {
    ADMC: 'Administrador general',
    ADMS: 'Administrador de sucursal',
    EMPS: 'Empleado de sucursal'
};

export const esAdminRol = (rol) => rol === 'ADMC' || rol === 'ADMS';

export const nombreCompleto = (e) =>
    [e?.nombre, e?.apellido_paterno, e?.apellido_materno].filter(Boolean).join(' ');

export const imagenABase64 = (file, maxLado = 600) =>
    new Promise((resolve, reject) => {
        if (!file.type.startsWith('image/')) {
            reject(new Error('El archivo seleccionado no es una imagen.'));
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('La imagen no es válida.'));
            img.onload = () => {
                const escala = Math.min(1, maxLado / Math.max(img.width, img.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * escala);
                canvas.height = Math.round(img.height * escala);
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.82));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
