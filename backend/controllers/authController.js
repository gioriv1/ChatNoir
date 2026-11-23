const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { ROLES } = require('../config/constantes');

const getJwtSecret = () => process.env.JWT_SECRET || 'secret_key_default';

const SQL_USUARIO = `
    SELECT u.id_usuario, u.nombre_usuario, u.contrasena, u.rol, u.estatus, u.id_empleado,
           e.codigo_empleado, e.nombre, e.apellido_paterno, e.apellido_materno, e.puesto,
           e.estatus AS empleado_estatus,
           s.id_sucursal, s.nombre AS sucursal
    FROM usuarios u
    LEFT JOIN empleados e ON e.id_empleado = u.id_empleado
    LEFT JOIN sucursales s ON s.id_sucursal = COALESCE(e.id_sucursal, (SELECT MIN(id_sucursal) FROM sucursales))
`;

const construirUsuario = (row) => ({
    id_usuario: row.id_usuario,
    nombre_usuario: row.nombre_usuario,
    rol: row.rol,
    rol_nombre: ROLES[row.rol],
    id_empleado: row.id_empleado,
    codigo_empleado: row.codigo_empleado || null,
    nombre: row.id_empleado
        ? [row.nombre, row.apellido_paterno, row.apellido_materno].filter(Boolean).join(' ')
        : 'Administrador',
    puesto: row.puesto || ROLES[row.rol],
    id_sucursal: row.id_sucursal,
    sucursal: row.sucursal
});

const usuarioActivo = (row) => Boolean(row.estatus) && (!row.id_empleado || Boolean(row.empleado_estatus));

const login = async (req, res) => {
    const db = req.app.locals.db;
    const { nombre_usuario, contrasena } = req.body || {};

    if (!nombre_usuario || !contrasena) {
        return res.status(400).json({ error: 'Escribe tu nombre de usuario y tu contraseña.' });
    }

    try {
        const [rows] = await db.query(`${SQL_USUARIO} WHERE u.nombre_usuario = ?`, [String(nombre_usuario).trim()]);
        if (rows.length === 0) {
            return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
        }

        const row = rows[0];
        const valida = await bcrypt.compare(String(contrasena), row.contrasena);
        if (!valida) {
            return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
        }

        if (!usuarioActivo(row)) {
            return res.status(403).json({ error: 'Tu usuario está dado de baja. Contacta al administrador.' });
        }

        await db.query('UPDATE usuarios SET ultimo_acceso = NOW() WHERE id_usuario = ?', [row.id_usuario]);

        const usuario = construirUsuario(row);
        const token = jwt.sign(
            {
                id_usuario: usuario.id_usuario,
                nombre_usuario: usuario.nombre_usuario,
                rol: usuario.rol,
                id_empleado: usuario.id_empleado,
                id_sucursal: usuario.id_sucursal
            },
            getJwtSecret(),
            { expiresIn: '8h' }
        );

        res.json({ mensaje: 'Inicio de sesión exitoso.', token, usuario });
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error interno en el servidor al iniciar sesión.' });
    }
};

const logout = async (req, res) => {
    res.json({ mensaje: 'Sesión cerrada exitosamente.' });
};

const getPerfil = async (req, res) => {
    const db = req.app.locals.db;
    try {
        const [rows] = await db.query(`${SQL_USUARIO} WHERE u.id_usuario = ?`, [req.user.id_usuario]);
        if (rows.length === 0 || !usuarioActivo(rows[0])) {
            return res.status(401).json({ error: 'Tu usuario ya no está activo.' });
        }

        let empleado = null;
        if (rows[0].id_empleado) {
            const [emp] = await db.query(
                `SELECT e.*, s.nombre AS sucursal FROM empleados e
                 JOIN sucursales s ON s.id_sucursal = e.id_sucursal WHERE e.id_empleado = ?`,
                [rows[0].id_empleado]
            );
            empleado = emp[0] || null;
        }

        res.json({ usuario: construirUsuario(rows[0]), empleado });
    } catch (error) {
        console.error('Error al obtener perfil:', error);
        res.status(500).json({ error: 'Error al obtener los datos del usuario.' });
    }
};

const cambiarContrasena = async (req, res) => {
    const db = req.app.locals.db;
    const { contrasena_actual, contrasena_nueva } = req.body || {};

    if (!contrasena_actual || !contrasena_nueva) {
        return res.status(400).json({ error: 'Escribe tu contraseña actual y la nueva contraseña.' });
    }
    if (String(contrasena_nueva).length < 6) {
        return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
    }

    try {
        const [rows] = await db.query('SELECT contrasena FROM usuarios WHERE id_usuario = ?', [req.user.id_usuario]);
        if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado.' });

        const valida = await bcrypt.compare(String(contrasena_actual), rows[0].contrasena);
        if (!valida) {
            return res.status(400).json({ error: 'La contraseña actual no es correcta.' });
        }

        const hash = await bcrypt.hash(String(contrasena_nueva), 10);
        await db.query('UPDATE usuarios SET contrasena = ? WHERE id_usuario = ?', [hash, req.user.id_usuario]);
        res.json({ mensaje: 'Tu contraseña se cambió correctamente.' });
    } catch (error) {
        console.error('Error al cambiar contraseña:', error);
        res.status(500).json({ error: 'Error al cambiar la contraseña.' });
    }
};

const CAMPOS_PERFIL = ['telefono', 'domicilio', 'codigo_postal', 'ciudad', 'estado', 'email', 'foto'];

const actualizarPerfil = async (req, res) => {
    const db = req.app.locals.db;
    if (!req.user.id_empleado) {
        return res.status(400).json({ error: 'Este usuario no tiene datos de empleado para modificar.' });
    }

    const body = req.body || {};
    const datos = {};
    for (const campo of CAMPOS_PERFIL) {
        if (body[campo] !== undefined) {
            const valor = typeof body[campo] === 'string' ? body[campo].trim() : body[campo];
            datos[campo] = valor === '' ? null : valor;
        }
    }

    if (Object.keys(datos).length === 0) {
        return res.status(400).json({ error: 'No se enviaron datos para actualizar.' });
    }

    try {
        await db.query('UPDATE empleados SET ? WHERE id_empleado = ?', [datos, req.user.id_empleado]);
        res.json({ mensaje: 'Tus datos se actualizaron correctamente.' });
    } catch (error) {
        console.error('Error al actualizar perfil:', error);
        res.status(500).json({ error: 'Error al actualizar tus datos.' });
    }
};

module.exports = { login, logout, getPerfil, cambiarContrasena, actualizarPerfil };
