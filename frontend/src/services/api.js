const API_BASE = '/api';
export const TOKEN_KEY = 'chatnoir_token';

const getHeaders = (tokenRequired = true) => {
    const headers = { 'Content-Type': 'application/json' };
    if (tokenRequired) {
        const token = localStorage.getItem(TOKEN_KEY);
        if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

const toQuery = (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') query.append(key, value);
    });
    const str = query.toString();
    return str ? `?${str}` : '';
};

const request = async (path, { method = 'GET', body, auth = true, defaultError = 'Ocurrió un error' } = {}) => {
    let res;
    try {
        res = await fetch(`${API_BASE}${path}`, {
            method,
            headers: getHeaders(auth),
            body: body !== undefined ? JSON.stringify(body) : undefined
        });
    } catch {
        throw new Error('No se pudo conectar con el servidor. Verifica que esté encendido.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const error = new Error(data.error || defaultError);
        error.status = res.status;
        throw error;
    }
    return data;
};

export const loginApi = (nombre_usuario, contrasena) =>
    request('/auth/login', { method: 'POST', body: { nombre_usuario, contrasena }, auth: false, defaultError: 'Error al iniciar sesión' });

export const logoutApi = () =>
    request('/auth/logout', { method: 'POST' }).catch(() => ({ mensaje: 'Sesión finalizada localmente' }));

export const getMeApi = () => request('/auth/me', { defaultError: 'Sesión inválida' });

export const cambiarContrasenaApi = (contrasena_actual, contrasena_nueva) =>
    request('/auth/password', { method: 'PUT', body: { contrasena_actual, contrasena_nueva } });

export const actualizarPerfilApi = (datos) => request('/auth/perfil', { method: 'PUT', body: datos });

export const getProductosApi = (params = {}) => request(`/productos${toQuery(params)}`, { defaultError: 'Error al obtener productos' });
export const getProductoByIdApi = (id) => request(`/productos/${id}`);
export const crearProductoApi = (producto) => request('/productos', { method: 'POST', body: producto });
export const actualizarProductoApi = (id, producto) => request(`/productos/${id}`, { method: 'PUT', body: producto });
export const eliminarProductoApi = (id) => request(`/productos/${id}`, { method: 'DELETE' });
export const reactivarProductoApi = (id) => request(`/productos/${id}/reactivar`, { method: 'PATCH' });

export const getEmpleadosApi = (params = {}) => request(`/empleados${toQuery(params)}`);
export const getEmpleadoByIdApi = (id) => request(`/empleados/${id}`);
export const crearEmpleadoApi = (empleado) => request('/empleados', { method: 'POST', body: empleado });
export const actualizarEmpleadoApi = (id, empleado) => request(`/empleados/${id}`, { method: 'PUT', body: empleado });
export const eliminarEmpleadoApi = (id) => request(`/empleados/${id}`, { method: 'DELETE' });
export const reactivarEmpleadoApi = (id) => request(`/empleados/${id}/reactivar`, { method: 'PATCH' });

export const getComprasApi = (params = {}) => request(`/compras${toQuery(params)}`);
export const getCompraByIdApi = (id) => request(`/compras/${id}`);
export const crearCompraApi = (compra) => request('/compras', { method: 'POST', body: compra });
export const atenderCompraApi = (id) => request(`/compras/${id}/atender`, { method: 'PATCH' });
export const cancelarCompraApi = (id) => request(`/compras/${id}/cancelar`, { method: 'PATCH' });
export const eliminarCompraApi = (id) => request(`/compras/${id}`, { method: 'DELETE' });

export const getVentasApi = (params = {}) => request(`/ventas${toQuery(params)}`);
export const getVentaByIdApi = (id) => request(`/ventas/${id}`);
export const crearVentaApi = (venta) => request('/ventas', { method: 'POST', body: venta });
export const cancelarVentaApi = (id, motivo) => request(`/ventas/${id}/cancelar`, { method: 'PATCH', body: { motivo } });

export const getReporteComprasApi = (params = {}) => request(`/reportes/compras${toQuery(params)}`);
export const getReporteInventarioApi = (params = {}) => request(`/reportes/inventario${toQuery(params)}`);

export const getSucursalesApi = () => request('/sucursales');
export const getClientesApi = (params = {}) => request(`/clientes${toQuery(params)}`);
export const crearClienteApi = (cliente) => request('/clientes', { method: 'POST', body: cliente });
