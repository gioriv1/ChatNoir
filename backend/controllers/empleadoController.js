const bcrypt = require('bcrypt');
const { ROLES_EMPLEADO } = require('../config/constantes');

const CAMPOS = [
    'nombre', 'apellido_paterno', 'apellido_materno', 'genero', 'fecha_nacimiento', 'rfc', 'curp',
    'foto', 'domicilio', 'codigo_postal', 'ciudad', 'estado', 'telefono',
    'fecha_ingreso', 'puesto', 'salario_bruto', 'email', 'id_sucursal'
];
const MAYUSCULAS = ['rfc', 'curp'];
const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const limpiarDatos = (body = {}) => {
    const datos = {};
    for (const campo of CAMPOS) {
        if (body[campo] === undefined) continue;
        let valor = body[campo];
        if (campo === 'salario_bruto') { datos[campo] = Number(valor); continue; }
        if (campo === 'id_sucursal') { datos[campo] = Number(valor); continue; }
        if (valor === null) { datos[campo] = null; continue; }
        valor = String(valor).trim();
        if (MAYUSCULAS.includes(campo)) valor = valor.toUpperCase();
        datos[campo] = valor === '' ? null : valor;
    }
    return datos;
};

const validar = (datos, esNuevo) => {
    const requeridos = { nombre: 'nombre', apellido_paterno: 'apellido paterno', fecha_ingreso: 'fecha de ingreso', id_sucursal: 'sucursal' };
    for (const [campo, etiqueta] of Object.entries(requeridos)) {
        if ((esNuevo || datos[campo] !== undefined) && !datos[campo]) {
            return `El campo ${etiqueta} es obligatorio.`;
        }
    }
    if (datos.fecha_ingreso && !FECHA_REGEX.test(datos.fecha_ingreso)) return 'La fecha de ingreso no es válida.';
    if (datos.fecha_nacimiento && !FECHA_REGEX.test(datos.fecha_nacimiento)) return 'La fecha de nacimiento no es válida.';
    if (datos.salario_bruto !== undefined && (isNaN(datos.salario_bruto) || datos.salario_bruto < 0)) {
        return 'El salario bruto mensual debe ser un número mayor o igual a 0.';
    }
    return null;
};

const generarCodigo = (fechaIngreso, id) =>
    `${fechaIngreso.slice(2, 4)}${fechaIngreso.slice(5, 7)}${String(id).padStart(4, '0')}`;

const SQL_BASE = `
    SELECT e.*, s.nombre AS sucursal,
           u.id_usuario, u.nombre_usuario, u.rol, u.estatus AS usuario_estatus, u.ultimo_acceso
    FROM empleados e
    JOIN sucursales s ON s.id_sucursal = e.id_sucursal
    LEFT JOIN usuarios u ON u.id_empleado = e.id_empleado
`;

const getEmpleados = async (req, res) => {
    const db = req.app.locals.db;
    const { q, todos } = req.query;

    try {
        const condiciones = [];
        const params = [];

        if (todos !== 'true') condiciones.push('e.estatus = 1');

        if (q && q.trim() !== '') {
            const like = `%${q.trim()}%`;
            const columnas = [
                'e.codigo_empleado', 'e.nombre', 'e.apellido_paterno', 'e.apellido_materno',
                "CONCAT_WS(' ', e.nombre, e.apellido_paterno, e.apellido_materno)",
                'e.genero', 'e.fecha_nacimiento',
                "DATE_FORMAT(STR_TO_DATE(e.fecha_nacimiento, '%Y-%m-%d'), '%d/%m/%Y')",
                'e.rfc', 'e.curp', 'e.domicilio', 'e.codigo_postal', 'e.ciudad', 'e.estado', 'e.telefono',
                'CAST(e.fecha_ingreso AS CHAR)', "DATE_FORMAT(e.fecha_ingreso, '%d/%m/%Y')",
                'e.puesto', 'CAST(e.salario_bruto AS CHAR)', 'e.email', 's.nombre', 'u.nombre_usuario', 'u.rol'
            ];
            condiciones.push(`(${columnas.map(c => `${c} LIKE ?`).join(' OR ')})`);
            params.push(...columnas.map(() => like));
        }

        let sql = SQL_BASE;
        if (condiciones.length) sql += ' WHERE ' + condiciones.join(' AND ');
        sql += ' ORDER BY e.id_empleado DESC';

        const [empleados] = await db.query(sql, params);
        res.json({ total: empleados.length, empleados });
    } catch (error) {
        console.error('Error al obtener empleados:', error);
        res.status(500).json({ error: 'Error al consultar los empleados.' });
    }
};

const getEmpleadoById = async (req, res) => {
    const db = req.app.locals.db;
    try {
        const [rows] = await db.query(`${SQL_BASE} WHERE e.id_empleado = ?`, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Empleado no encontrado.' });
        res.json({ empleado: rows[0] });
    } catch (error) {
        console.error('Error al obtener empleado:', error);
        res.status(500).json({ error: 'Error al obtener el empleado.' });
    }
};

const crearEmpleado = async (req, res) => {
    const db = req.app.locals.db;
    const datos = limpiarDatos(req.body);
    const rol = (req.body && req.body.rol) || 'EMPS';

    const errorValidacion = validar(datos, true);
    if (errorValidacion) return res.status(400).json({ error: errorValidacion });
    if (!ROLES_EMPLEADO.includes(rol)) return res.status(400).json({ error: 'El rol debe ser EMPS o ADMS.' });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [result] = await connection.query('INSERT INTO empleados SET ?', [{ ...datos, estatus: 1 }]);
        const id_empleado = result.insertId;
        const codigo = generarCodigo(datos.fecha_ingreso, id_empleado);

        await connection.query('UPDATE empleados SET codigo_empleado = ? WHERE id_empleado = ?', [codigo, id_empleado]);

        const hash = await bcrypt.hash(codigo, 10);
        await connection.query(
            'INSERT INTO usuarios (nombre_usuario, contrasena, rol, id_empleado) VALUES (?, ?, ?, ?)',
            [codigo, hash, rol, id_empleado]
        );

        await connection.commit();
        res.status(201).json({
            mensaje: 'Empleado registrado correctamente.',
            id_empleado,
            codigo_empleado: codigo,
            credenciales: { nombre_usuario: codigo, contrasena: codigo, rol }
        });
    } catch (error) {
        if (connection) await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Ya existe un usuario con ese código. Intenta de nuevo.' });
        }
        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ error: 'La sucursal seleccionada no existe.' });
        }
        console.error('Error al crear empleado:', error);
        res.status(500).json({ error: 'Error al registrar el empleado.' });
    } finally {
        if (connection) connection.release();
    }
};

const actualizarEmpleado = async (req, res) => {
    const db = req.app.locals.db;
    const { id } = req.params;
    const body = req.body || {};
    const datos = limpiarDatos(body);

    const errorValidacion = validar(datos, false);
    if (errorValidacion) return res.status(400).json({ error: errorValidacion });

    const cambiosUsuario = {};
    if (body.nombre_usuario !== undefined) {
        const nombreUsuario = String(body.nombre_usuario).trim();
        if (!nombreUsuario) return res.status(400).json({ error: 'El nombre de usuario no puede quedar vacío.' });
        cambiosUsuario.nombre_usuario = nombreUsuario;
    }
    if (body.contrasena) {
        if (String(body.contrasena).length < 6) {
            return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
        }
        cambiosUsuario.contrasena = await bcrypt.hash(String(body.contrasena), 10);
    }
    if (body.rol !== undefined) {
        if (!ROLES_EMPLEADO.includes(body.rol)) return res.status(400).json({ error: 'El rol debe ser EMPS o ADMS.' });
        cambiosUsuario.rol = body.rol;
    }

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [existe] = await connection.query('SELECT id_empleado FROM empleados WHERE id_empleado = ?', [id]);
        if (existe.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Empleado no encontrado.' });
        }

        if (Object.keys(datos).length) {
            await connection.query('UPDATE empleados SET ? WHERE id_empleado = ?', [datos, id]);
        }
        if (Object.keys(cambiosUsuario).length) {
            await connection.query('UPDATE usuarios SET ? WHERE id_empleado = ?', [cambiosUsuario, id]);
        }

        await connection.commit();
        res.json({ mensaje: 'Empleado actualizado correctamente.' });
    } catch (error) {
        if (connection) await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Ese nombre de usuario ya está en uso.' });
        }
        console.error('Error al actualizar empleado:', error);
        res.status(500).json({ error: 'Error al actualizar el empleado.' });
    } finally {
        if (connection) connection.release();
    }
};

const cambiarEstatus = (estatus) => async (req, res) => {
    const db = req.app.locals.db;
    const { id } = req.params;
    try {
        const [result] = await db.query('UPDATE empleados SET estatus = ? WHERE id_empleado = ?', [estatus, id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Empleado no encontrado.' });
        await db.query('UPDATE usuarios SET estatus = ? WHERE id_empleado = ?', [estatus, id]);
        res.json({ mensaje: estatus ? 'Empleado reactivado.' : 'Empleado dado de baja.' });
    } catch (error) {
        console.error('Error al cambiar estatus del empleado:', error);
        res.status(500).json({ error: 'Error al cambiar el estatus del empleado.' });
    }
};

module.exports = {
    getEmpleados,
    getEmpleadoById,
    crearEmpleado,
    actualizarEmpleado,
    eliminarEmpleado: cambiarEstatus(0),
    reactivarEmpleado: cambiarEstatus(1)
};
