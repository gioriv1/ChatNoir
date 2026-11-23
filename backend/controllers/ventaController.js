const { redondear } = require('../config/constantes');

const SQL_BASE = `
    SELECT v.id_venta, v.fecha, v.total, v.estatus, v.fecha_cancelacion, v.motivo_cancelacion,
           v.id_cliente, c.nombre AS cliente, v.id_sucursal, s.nombre AS sucursal, u.nombre_usuario,
           CASE WHEN e.id_empleado IS NULL THEN 'Administrador'
                ELSE CONCAT_WS(' ', e.nombre, e.apellido_paterno, e.apellido_materno) END AS vendedor,
           (SELECT COALESCE(SUM(d.cantidad), 0) FROM detalle_venta d WHERE d.id_venta = v.id_venta) AS articulos,
           (SELECT GROUP_CONCAT(p.nombre ORDER BY p.nombre SEPARATOR ', ')
              FROM detalle_venta d JOIN productos p ON p.id_producto = d.id_producto
             WHERE d.id_venta = v.id_venta) AS productos
    FROM ventas v
    JOIN clientes c ON c.id_cliente = v.id_cliente
    JOIN sucursales s ON s.id_sucursal = v.id_sucursal
    JOIN usuarios u ON u.id_usuario = v.id_usuario
    LEFT JOIN empleados e ON e.id_empleado = v.id_empleado
`;

const getVentas = async (req, res) => {
    const db = req.app.locals.db;
    const { todos, q, fecha_inicio, fecha_fin } = req.query;

    try {
        const condiciones = [];
        const params = [];

        if (todos !== 'true') condiciones.push('t.estatus = 1');
        if (fecha_inicio) { condiciones.push('t.fecha >= ?'); params.push(`${fecha_inicio} 00:00:00`); }
        if (fecha_fin) { condiciones.push('t.fecha <= ?'); params.push(`${fecha_fin} 23:59:59`); }
        if (q && q.trim() !== '') {
            const like = `%${q.trim()}%`;
            const columnas = ['CAST(t.id_venta AS CHAR)', 't.fecha', 't.cliente', 't.sucursal', 't.vendedor',
                't.nombre_usuario', 't.productos', 'CAST(t.total AS CHAR)'];
            condiciones.push(`(${columnas.map(c => `${c} LIKE ?`).join(' OR ')})`);
            params.push(...columnas.map(() => like));
        }

        let sql = `SELECT * FROM (${SQL_BASE}) t`;
        if (condiciones.length) sql += ' WHERE ' + condiciones.join(' AND ');
        sql += ' ORDER BY t.fecha DESC, t.id_venta DESC';

        const [ventas] = await db.query(sql, params);
        res.json({ total: ventas.length, ventas });
    } catch (error) {
        console.error('Error al obtener ventas:', error);
        res.status(500).json({ error: 'Error al consultar las ventas.' });
    }
};

const getVentaById = async (req, res) => {
    const db = req.app.locals.db;
    try {
        const [rows] = await db.query(`${SQL_BASE} WHERE v.id_venta = ?`, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Venta no encontrada.' });

        const [detalles] = await db.query(`
            SELECT d.id_detalle_venta, d.id_producto, d.cantidad, d.precio_unitario, d.subtotal,
                   p.nombre, p.marca, p.presentacion, p.codigo_barras
            FROM detalle_venta d
            JOIN productos p ON p.id_producto = d.id_producto
            WHERE d.id_venta = ?
            ORDER BY d.id_detalle_venta
        `, [req.params.id]);

        res.json({ venta: rows[0], detalles });
    } catch (error) {
        console.error('Error al obtener venta:', error);
        res.status(500).json({ error: 'Error al obtener la venta.' });
    }
};

const crearVenta = async (req, res) => {
    const db = req.app.locals.db;
    const { id_cliente, productos } = req.body || {};

    if (!Number(id_cliente)) return res.status(400).json({ error: 'Selecciona el cliente al que se le vende.' });
    if (!Array.isArray(productos) || productos.length === 0) {
        return res.status(400).json({ error: 'Agrega al menos un producto a la venta.' });
    }

    const cantidades = new Map();
    for (const item of productos) {
        const id_producto = Number(item.id_producto);
        const cantidad = Number(item.cantidad);
        if (!id_producto || !Number.isInteger(cantidad) || cantidad <= 0) {
            return res.status(400).json({ error: 'Cada producto debe tener una cantidad entera mayor a 0.' });
        }
        cantidades.set(id_producto, (cantidades.get(id_producto) || 0) + cantidad);
    }

    const id_sucursal = req.user.id_sucursal;
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [clientes] = await connection.query('SELECT id_cliente FROM clientes WHERE id_cliente = ? AND estatus = 1', [id_cliente]);
        if (clientes.length === 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'El cliente seleccionado no existe.' });
        }

        const ids = [...cantidades.keys()];
        const [prods] = await connection.query(`
            SELECT p.id_producto, p.nombre, p.precio_sugerido, p.estatus, COALESCE(i.existencia, 0) AS existencia
            FROM productos p
            LEFT JOIN inventario i ON i.id_producto = p.id_producto AND i.id_sucursal = ?
            WHERE p.id_producto IN (?)
            FOR UPDATE
        `, [id_sucursal, ids]);

        if (prods.length !== ids.length) {
            await connection.rollback();
            return res.status(400).json({ error: 'Uno de los productos seleccionados no existe.' });
        }

        const lineas = [];
        for (const p of prods) {
            const cantidad = cantidades.get(p.id_producto);
            if (!p.estatus) {
                await connection.rollback();
                return res.status(400).json({ error: `El producto "${p.nombre}" está inactivo.` });
            }
            if (cantidad > p.existencia) {
                await connection.rollback();
                return res.status(400).json({
                    error: `No hay suficiente stock de "${p.nombre}". Solicitado: ${cantidad}, disponible: ${p.existencia}.`
                });
            }
            lineas.push({
                id_producto: p.id_producto,
                cantidad,
                precio_unitario: redondear(p.precio_sugerido),
                subtotal: redondear(cantidad * p.precio_sugerido)
            });
        }

        const total = redondear(lineas.reduce((acc, l) => acc + l.subtotal, 0));

        const [result] = await connection.query(
            'INSERT INTO ventas (fecha, id_cliente, id_sucursal, id_usuario, id_empleado, total, estatus) VALUES (NOW(), ?, ?, ?, ?, ?, 1)',
            [id_cliente, id_sucursal, req.user.id_usuario, req.user.id_empleado || null, total]
        );
        const id_venta = result.insertId;

        await connection.query(
            'INSERT INTO detalle_venta (id_venta, id_producto, cantidad, precio_unitario, subtotal) VALUES ?',
            [lineas.map(l => [id_venta, l.id_producto, l.cantidad, l.precio_unitario, l.subtotal])]
        );

        for (const l of lineas) {
            await connection.query(
                'UPDATE inventario SET existencia = existencia - ? WHERE id_producto = ? AND id_sucursal = ?',
                [l.cantidad, l.id_producto, id_sucursal]
            );
        }

        await connection.commit();
        res.status(201).json({ mensaje: `Venta #${id_venta} registrada correctamente.`, id_venta, total });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error al crear venta:', error);
        res.status(500).json({ error: 'Error al registrar la venta.' });
    } finally {
        if (connection) connection.release();
    }
};

const cancelarVenta = async (req, res) => {
    const db = req.app.locals.db;
    const { id } = req.params;
    const motivo = req.body && req.body.motivo ? String(req.body.motivo).trim().slice(0, 255) : null;

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [[venta]] = await connection.query('SELECT * FROM ventas WHERE id_venta = ? FOR UPDATE', [id]);
        if (!venta) {
            await connection.rollback();
            return res.status(404).json({ error: 'Venta no encontrada.' });
        }
        if (!venta.estatus) {
            await connection.rollback();
            return res.status(400).json({ error: 'La venta ya estaba cancelada.' });
        }

        const [detalles] = await connection.query('SELECT id_producto, cantidad FROM detalle_venta WHERE id_venta = ?', [id]);
        for (const d of detalles) {
            await connection.query(
                `INSERT INTO inventario (id_producto, id_sucursal, existencia) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE existencia = existencia + ?`,
                [d.id_producto, venta.id_sucursal, d.cantidad, d.cantidad]
            );
        }

        await connection.query(
            'UPDATE ventas SET estatus = 0, fecha_cancelacion = NOW(), motivo_cancelacion = ? WHERE id_venta = ?',
            [motivo, id]
        );

        await connection.commit();
        res.json({ mensaje: `Venta #${id} cancelada. Los productos regresaron al inventario.` });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error al cancelar venta:', error);
        res.status(500).json({ error: 'Error al cancelar la venta.' });
    } finally {
        if (connection) connection.release();
    }
};

module.exports = { getVentas, getVentaById, crearVenta, cancelarVenta };
