const { ESTATUS_COMPRA, IVA, redondear } = require('../config/constantes');

const aNumero = (valor) => Number(String(valor || '0').replace(/[^0-9.]/g, '')) || 0;

const reporteCompras = async (req, res) => {
    const db = req.app.locals.db;
    const { estatus, fecha_inicio, fecha_fin } = req.query;

    try {
        const condiciones = [];
        const params = [IVA, IVA];

        if (estatus && estatus !== 'TODOS') {
            if (!ESTATUS_COMPRA.includes(estatus)) return res.status(400).json({ error: 'Estatus no válido.' });
            condiciones.push('c.estatus = ?');
            params.push(estatus);
        }
        if (fecha_inicio) { condiciones.push('c.fecha >= ?'); params.push(`${fecha_inicio} 00:00:00`); }
        if (fecha_fin) { condiciones.push('c.fecha <= ?'); params.push(`${fecha_fin} 23:59:59`); }

        let sql = `
            SELECT c.id_compra, c.fecha, c.estatus, s.nombre AS sucursal,
                   p.nombre AS producto, p.codigo_barras,
                   d.cantidad, d.precio_compra AS precio_unitario, d.subtotal,
                   ROUND(d.subtotal * ?, 2) AS iva,
                   ROUND(d.subtotal * (1 + ?), 2) AS total
            FROM detalle_compra d
            JOIN compras c ON c.id_compra = d.id_compra
            JOIN productos p ON p.id_producto = d.id_producto
            JOIN sucursales s ON s.id_sucursal = c.id_sucursal
        `;
        if (condiciones.length) sql += ' WHERE ' + condiciones.join(' AND ');
        sql += ' ORDER BY c.fecha DESC, c.id_compra DESC, d.id_detalle_compra ASC';

        const [filas] = await db.query(sql, params);
        const totales = filas.reduce((acc, f) => ({
            cantidad: acc.cantidad + f.cantidad,
            subtotal: redondear(acc.subtotal + f.subtotal),
            iva: redondear(acc.iva + f.iva),
            total: redondear(acc.total + f.total)
        }), { cantidad: 0, subtotal: 0, iva: 0, total: 0 });

        res.json({ total_filas: filas.length, filas, totales });
    } catch (error) {
        console.error('Error en reporte de compras:', error);
        res.status(500).json({ error: 'Error al generar el reporte de compras.' });
    }
};

const reporteInventario = async (req, res) => {
    const db = req.app.locals.db;
    const { id_sucursal, q } = req.query;

    try {
        const condiciones = ['p.estatus = 1', 's.estatus = 1'];
        const params = [];

        if (id_sucursal) { condiciones.push('s.id_sucursal = ?'); params.push(id_sucursal); }
        if (q && q.trim() !== '') {
            const like = `%${q.trim()}%`;
            condiciones.push('(p.nombre LIKE ? OR p.marca LIKE ? OR p.departamento LIKE ? OR p.codigo_barras LIKE ?)');
            params.push(like, like, like, like);
        }

        const [rows] = await db.query(`
            SELECT p.id_producto, p.nombre, p.marca, p.departamento, p.presentacion, p.codigo_barras,
                   p.precio_inventario, p.precio_sugerido,
                   s.id_sucursal, s.nombre AS sucursal,
                   COALESCE(i.existencia, 0) AS existencia
            FROM productos p
            CROSS JOIN sucursales s
            LEFT JOIN inventario i ON i.id_producto = p.id_producto AND i.id_sucursal = s.id_sucursal
            WHERE ${condiciones.join(' AND ')}
            ORDER BY p.nombre ASC, s.id_sucursal ASC
        `, params);

        const filas = rows.map(r => ({
            ...r,
            valor_inventario: redondear(r.existencia * aNumero(r.precio_inventario))
        }));
        const totales = filas.reduce((acc, f) => ({
            existencia: acc.existencia + f.existencia,
            valor_inventario: redondear(acc.valor_inventario + f.valor_inventario)
        }), { existencia: 0, valor_inventario: 0 });

        res.json({ total_filas: filas.length, filas, totales });
    } catch (error) {
        console.error('Error en reporte de inventario:', error);
        res.status(500).json({ error: 'Error al generar el reporte de inventario.' });
    }
};

module.exports = { reporteCompras, reporteInventario };
