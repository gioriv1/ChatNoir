const { ADMIN_ROLES } = require('../config/constantes');

const CAMPOS = [
    'nombre', 'descripcion', 'anio_lanzamiento', 'marca', 'presentacion', 'genero',
    'departamento', 'precio_inventario', 'cantidad', 'precio_sugerido', 'foto',
    'ruta_foto', 'codigo_barras'
];

const limpiarDatos = (body = {}) => {
    const datos = {};
    for (const campo of CAMPOS) {
        if (body[campo] === undefined) continue;
        let valor = body[campo];
        if (campo === 'precio_sugerido') {
            datos[campo] = Number(valor);
            continue;
        }
        if (valor === null) {
            datos[campo] = null;
            continue;
        }
        valor = String(valor).trim();
        datos[campo] = valor === '' ? null : valor;
    }
    return datos;
};

const validar = (datos, esNuevo) => {
    if (esNuevo || datos.nombre !== undefined) {
        if (!datos.nombre) return 'El nombre del producto es obligatorio.';
    }
    if (esNuevo || datos.precio_sugerido !== undefined) {
        if (datos.precio_sugerido === undefined || isNaN(datos.precio_sugerido) || datos.precio_sugerido < 0) {
            return 'El precio sugerido debe ser un número mayor o igual a 0.';
        }
    }
    return null;
};

const manejarDuplicado = (error, res) => {
    if (error.code === 'ER_DUP_ENTRY') {
        res.status(400).json({ error: 'Ya existe otro producto con ese código de barras.' });
        return true;
    }
    return false;
};

const getProductos = async (req, res) => {
    const db = req.app.locals.db;
    const { q, todos } = req.query;
    const esAdmin = ADMIN_ROLES.includes(req.user.rol);

    try {
        const params = [req.user.id_sucursal];
        const condiciones = [];

        if (!(todos === 'true' && esAdmin)) {
            condiciones.push('p.estatus = 1');
        }

        if (q && q.trim() !== '') {
            const like = `%${q.trim()}%`;
            const columnas = ['p.nombre', 'p.descripcion', 'p.marca', 'p.departamento', 'p.genero',
                'p.presentacion', 'p.codigo_barras', 'p.anio_lanzamiento', 'p.cantidad'];
            condiciones.push(`(${columnas.map(c => `${c} LIKE ?`).join(' OR ')} OR p.id_producto = ?)`);
            params.push(...columnas.map(() => like), q.trim());
        }

        let sql = `
            SELECT p.*,
                   COALESCE(inv.existencia, 0) AS existencia,
                   COALESCE(tot.total, 0) AS existencia_total
            FROM productos p
            LEFT JOIN inventario inv ON inv.id_producto = p.id_producto AND inv.id_sucursal = ?
            LEFT JOIN (SELECT id_producto, SUM(existencia) AS total FROM inventario GROUP BY id_producto) tot
                   ON tot.id_producto = p.id_producto
        `;
        if (condiciones.length) sql += ' WHERE ' + condiciones.join(' AND ');
        sql += ' ORDER BY p.nombre ASC';

        const [productos] = await db.query(sql, params);
        res.json({ total: productos.length, productos });
    } catch (error) {
        console.error('Error al obtener productos:', error);
        res.status(500).json({ error: 'Error al consultar los productos.' });
    }
};

const getProductoById = async (req, res) => {
    const db = req.app.locals.db;
    const { id } = req.params;

    try {
        const [rows] = await db.query('SELECT * FROM productos WHERE id_producto = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado.' });

        const [existencias] = await db.query(`
            SELECT s.id_sucursal, s.nombre AS sucursal, COALESCE(i.existencia, 0) AS existencia
            FROM sucursales s
            LEFT JOIN inventario i ON i.id_sucursal = s.id_sucursal AND i.id_producto = ?
            ORDER BY s.id_sucursal
        `, [id]);

        res.json({ producto: rows[0], existencias });
    } catch (error) {
        console.error('Error al obtener producto:', error);
        res.status(500).json({ error: 'Error al obtener el producto.' });
    }
};

const crearProducto = async (req, res) => {
    const db = req.app.locals.db;
    const datos = limpiarDatos(req.body);
    const errorValidacion = validar(datos, true);
    if (errorValidacion) return res.status(400).json({ error: errorValidacion });

    try {
        const [result] = await db.query('INSERT INTO productos SET ?', [{ ...datos, estatus: 1 }]);
        res.status(201).json({ mensaje: 'Producto registrado correctamente.', id_producto: result.insertId });
    } catch (error) {
        if (manejarDuplicado(error, res)) return;
        console.error('Error al crear producto:', error);
        res.status(500).json({ error: 'Error al registrar el producto.' });
    }
};

const actualizarProducto = async (req, res) => {
    const db = req.app.locals.db;
    const { id } = req.params;
    const datos = limpiarDatos(req.body);
    const errorValidacion = validar(datos, false);
    if (errorValidacion) return res.status(400).json({ error: errorValidacion });
    if (Object.keys(datos).length === 0) return res.status(400).json({ error: 'No se enviaron datos para actualizar.' });

    try {
        const [result] = await db.query('UPDATE productos SET ? WHERE id_producto = ?', [datos, id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Producto no encontrado.' });
        res.json({ mensaje: 'Producto actualizado correctamente.' });
    } catch (error) {
        if (manejarDuplicado(error, res)) return;
        console.error('Error al actualizar producto:', error);
        res.status(500).json({ error: 'Error al actualizar el producto.' });
    }
};

const eliminarProducto = async (req, res) => {
    const db = req.app.locals.db;
    try {
        const [result] = await db.query('UPDATE productos SET estatus = 0 WHERE id_producto = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Producto no encontrado.' });
        res.json({ mensaje: 'Producto eliminado (inactivo).' });
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        res.status(500).json({ error: 'Error al eliminar el producto.' });
    }
};

const reactivarProducto = async (req, res) => {
    const db = req.app.locals.db;
    try {
        const [result] = await db.query('UPDATE productos SET estatus = 1 WHERE id_producto = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Producto no encontrado.' });
        res.json({ mensaje: 'Producto reactivado.' });
    } catch (error) {
        console.error('Error al reactivar producto:', error);
        res.status(500).json({ error: 'Error al reactivar el producto.' });
    }
};

module.exports = {
    getProductos,
    getProductoById,
    crearProducto,
    actualizarProducto,
    eliminarProducto,
    reactivarProducto
};
