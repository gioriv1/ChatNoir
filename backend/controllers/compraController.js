const { ESTATUS_COMPRA, IVA, redondear } = require('../config/constantes');

const SQL_BASE = `
    SELECT c.id_compra, c.fecha, c.estatus, c.subtotal, c.iva, c.total, c.observaciones,
           c.fecha_atencion, c.id_sucursal, s.nombre AS sucursal, u.nombre_usuario,
           CASE WHEN e.id_empleado IS NULL THEN 'Administrador'
                ELSE CONCAT_WS(' ', e.nombre, e.apellido_paterno, e.apellido_materno) END AS solicitante,
           ua.nombre_usuario AS atendida_por,
           (SELECT COALESCE(SUM(d.cantidad), 0) FROM detalle_compra d WHERE d.id_compra = c.id_compra) AS articulos,
           (SELECT GROUP_CONCAT(p.nombre ORDER BY p.nombre SEPARATOR ', ')
              FROM detalle_compra d JOIN productos p ON p.id_producto = d.id_producto
             WHERE d.id_compra = c.id_compra) AS productos
    FROM compras c
    JOIN sucursales s ON s.id_sucursal = c.id_sucursal
    JOIN usuarios u ON u.id_usuario = c.id_usuario
    LEFT JOIN empleados e ON e.id_empleado = c.id_empleado
    LEFT JOIN usuarios ua ON ua.id_usuario = c.id_usuario_atencion
`;

const getCompras = async (req, res) => {
    const db = req.app.locals.db;
    const { estatus = 'PENDIENTE', q, fecha_inicio, fecha_fin } = req.query;

    try {
        const condiciones = [];
        const params = [];

        if (estatus !== 'TODOS') {
            if (!ESTATUS_COMPRA.includes(estatus)) return res.status(400).json({ error: 'Estatus no válido.' });
            condiciones.push('t.estatus = ?');
            params.push(estatus);
        }
        if (fecha_inicio) {
            condiciones.push('t.fecha >= ?');
            params.push(`${fecha_inicio} 00:00:00`);
        }
        if (fecha_fin) {
            condiciones.push('t.fecha <= ?');
            params.push(`${fecha_fin} 23:59:59`);
        }
        if (q && q.trim() !== '') {
            const like = `%${q.trim()}%`;
            const columnas = ['CAST(t.id_compra AS CHAR)', 't.fecha', 't.estatus', 't.sucursal', 't.solicitante',
                't.nombre_usuario', 't.productos', 't.observaciones', 'CAST(t.total AS CHAR)',
                'CAST(t.subtotal AS CHAR)', 'CAST(t.articulos AS CHAR)'];
            condiciones.push(`(${columnas.map(c => `${c} LIKE ?`).join(' OR ')})`);
            params.push(...columnas.map(() => like));
        }

        let sql = `SELECT * FROM (${SQL_BASE}) t`;
        if (condiciones.length) sql += ' WHERE ' + condiciones.join(' AND ');
        sql += ' ORDER BY t.fecha DESC, t.id_compra DESC';

        const [compras] = await db.query(sql, params);
        res.json({ total: compras.length, compras });
    } catch (error) {
        console.error('Error al obtener compras:', error);
        res.status(500).json({ error: 'Error al consultar los pedidos de compra.' });
    }
};

const getCompraById = async (req, res) => {
    const db = req.app.locals.db;
    try {
        const [rows] = await db.query(`${SQL_BASE} WHERE c.id_compra = ?`, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Pedido de compra no encontrado.' });

        const [detalles] = await db.query(`
            SELECT d.id_detalle_compra, d.id_producto, d.cantidad, d.precio_compra, d.subtotal,
                   p.nombre, p.marca, p.presentacion, p.codigo_barras
            FROM detalle_compra d
            JOIN productos p ON p.id_producto = d.id_producto
            WHERE d.id_compra = ?
            ORDER BY d.id_detalle_compra
        `, [req.params.id]);

        res.json({ compra: rows[0], detalles });
    } catch (error) {
        console.error('Error al obtener compra:', error);
        res.status(500).json({ error: 'Error al obtener el pedido de compra.' });
    }
};

const crearCompra = async (req, res) => {
    const db = req.app.locals.db;
    const { productos, observaciones } = req.body || {};

    if (!Array.isArray(productos) || productos.length === 0) {
        return res.status(400).json({ error: 'Agrega al menos un producto al pedido.' });
    }

    const lineas = [];
    for (const item of productos) {
        const id_producto = Number(item.id_producto);
        const cantidad = Number(item.cantidad);
        const precio = Number(item.precio_compra);
        if (!id_producto || !Number.isInteger(cantidad) || cantidad <= 0) {
            return res.status(400).json({ error: 'Cada producto debe tener una cantidad entera mayor a 0.' });
        }
        if (isNaN(precio) || precio < 0) {
            return res.status(400).json({ error: 'El precio de compra debe ser un número mayor o igual a 0.' });
        }
        lineas.push({ id_producto, cantidad, precio_compra: redondear(precio), subtotal: redondear(cantidad * precio) });
    }

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const ids = [...new Set(lineas.map(l => l.id_producto))];
        const [prods] = await connection.query('SELECT id_producto, nombre, estatus FROM productos WHERE id_producto IN (?)', [ids]);
        if (prods.length !== ids.length) {
            await connection.rollback();
            return res.status(400).json({ error: 'Uno de los productos seleccionados no existe.' });
        }
        const inactivo = prods.find(p => !p.estatus);
        if (inactivo) {
            await connection.rollback();
            return res.status(400).json({ error: `El producto "${inactivo.nombre}" está inactivo.` });
        }

        const subtotal = redondear(lineas.reduce((acc, l) => acc + l.subtotal, 0));
        const iva = redondear(subtotal * IVA);
        const total = redondear(subtotal + iva);

        const [result] = await connection.query(
            `INSERT INTO compras (fecha, id_sucursal, id_usuario, id_empleado, estatus, subtotal, iva, total, observaciones)
             VALUES (NOW(), ?, ?, ?, 'PENDIENTE', ?, ?, ?, ?)`,
            [req.user.id_sucursal, req.user.id_usuario, req.user.id_empleado || null, subtotal, iva, total,
                observaciones ? String(observaciones).trim().slice(0, 255) : null]
        );
        const id_compra = result.insertId;

        await connection.query(
            'INSERT INTO detalle_compra (id_compra, id_producto, cantidad, precio_compra, subtotal) VALUES ?',
            [lineas.map(l => [id_compra, l.id_producto, l.cantidad, l.precio_compra, l.subtotal])]
        );

        await connection.commit();
        res.status(201).json({ mensaje: `Pedido de compra #${id_compra} registrado como PENDIENTE.`, id_compra });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error al crear compra:', error);
        res.status(500).json({ error: 'Error al registrar el pedido de compra.' });
    } finally {
        if (connection) connection.release();
    }
};

const atenderCompra = async (req, res) => {
    const db = req.app.locals.db;
    const { id } = req.params;

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [[compra]] = await connection.query('SELECT * FROM compras WHERE id_compra = ? FOR UPDATE', [id]);
        if (!compra) {
            await connection.rollback();
            return res.status(404).json({ error: 'Pedido de compra no encontrado.' });
        }
        if (compra.estatus !== 'PENDIENTE') {
            await connection.rollback();
            return res.status(400).json({ error: `Solo se pueden atender pedidos PENDIENTES (este está ${compra.estatus}).` });
        }

        const [detalles] = await connection.query('SELECT id_producto, cantidad FROM detalle_compra WHERE id_compra = ?', [id]);
        for (const d of detalles) {
            await connection.query(
                `INSERT INTO inventario (id_producto, id_sucursal, existencia) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE existencia = existencia + ?`,
                [d.id_producto, compra.id_sucursal, d.cantidad, d.cantidad]
            );
        }

        await connection.query(
            `UPDATE compras SET estatus = 'ATENDIDA', fecha_atencion = NOW(), id_usuario_atencion = ? WHERE id_compra = ?`,
            [req.user.id_usuario, id]
        );

        await connection.commit();
        res.json({ mensaje: `Pedido #${id} ATENDIDO. El stock de los productos se incrementó.` });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error al atender compra:', error);
        res.status(500).json({ error: 'Error al atender el pedido de compra.' });
    } finally {
        if (connection) connection.release();
    }
};

const cambiarEstatus = (nuevoEstatus, permitidos) => async (req, res) => {
    const db = req.app.locals.db;
    const { id } = req.params;
    try {
        const [[compra]] = await db.query('SELECT estatus FROM compras WHERE id_compra = ?', [id]);
        if (!compra) return res.status(404).json({ error: 'Pedido de compra no encontrado.' });
        if (!permitidos.includes(compra.estatus)) {
            return res.status(400).json({
                error: `No se puede marcar como ${nuevoEstatus} un pedido ${compra.estatus}.`
            });
        }
        await db.query('UPDATE compras SET estatus = ? WHERE id_compra = ?', [nuevoEstatus, id]);
        res.json({ mensaje: `Pedido #${id} marcado como ${nuevoEstatus}.` });
    } catch (error) {
        console.error('Error al cambiar estatus de compra:', error);
        res.status(500).json({ error: 'Error al actualizar el pedido de compra.' });
    }
};

module.exports = {
    getCompras,
    getCompraById,
    crearCompra,
    atenderCompra,
    cancelarCompra: cambiarEstatus('CANCELADA', ['PENDIENTE']),
    eliminarCompra: cambiarEstatus('ELIMINADA', ['PENDIENTE', 'CANCELADA'])
};
