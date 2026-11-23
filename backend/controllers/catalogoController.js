const getSucursales = async (req, res) => {
    const db = req.app.locals.db;
    try {
        const [sucursales] = await db.query('SELECT * FROM sucursales WHERE estatus = 1 ORDER BY id_sucursal');
        res.json({ total: sucursales.length, sucursales });
    } catch (error) {
        console.error('Error al obtener sucursales:', error);
        res.status(500).json({ error: 'Error al consultar las sucursales.' });
    }
};

const getClientes = async (req, res) => {
    const db = req.app.locals.db;
    const { q } = req.query;
    try {
        let sql = 'SELECT * FROM clientes WHERE estatus = 1';
        const params = [];
        if (q && q.trim() !== '') {
            const like = `%${q.trim()}%`;
            sql += ' AND (nombre LIKE ? OR rfc LIKE ? OR telefono LIKE ? OR email LIKE ?)';
            params.push(like, like, like, like);
        }
        sql += ' ORDER BY id_cliente';
        const [clientes] = await db.query(sql, params);
        res.json({ total: clientes.length, clientes });
    } catch (error) {
        console.error('Error al obtener clientes:', error);
        res.status(500).json({ error: 'Error al consultar los clientes.' });
    }
};

const crearCliente = async (req, res) => {
    const db = req.app.locals.db;
    const { nombre, rfc, telefono, email } = req.body || {};
    if (!nombre || !String(nombre).trim()) {
        return res.status(400).json({ error: 'El nombre del cliente es obligatorio.' });
    }
    const limpio = (v) => (v && String(v).trim()) || null;
    try {
        const [result] = await db.query(
            'INSERT INTO clientes (nombre, rfc, telefono, email) VALUES (?, ?, ?, ?)',
            [String(nombre).trim(), limpio(rfc) && limpio(rfc).toUpperCase(), limpio(telefono), limpio(email)]
        );
        res.status(201).json({
            mensaje: 'Cliente registrado correctamente.',
            cliente: { id_cliente: result.insertId, nombre: String(nombre).trim() }
        });
    } catch (error) {
        console.error('Error al crear cliente:', error);
        res.status(500).json({ error: 'Error al registrar el cliente.' });
    }
};

module.exports = { getSucursales, getClientes, crearCliente };
