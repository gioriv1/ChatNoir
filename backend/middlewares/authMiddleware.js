const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const jwt = require('jsonwebtoken');
const { ADMIN_ROLES } = require('../config/constantes');

const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : authHeader;

    if (!token) {
        return res.status(401).json({ error: 'Acceso denegado. Inicia sesión para continuar.' });
    }

    try {
        const secret = process.env.JWT_SECRET || 'secret_key_default';
        const verified = jwt.verify(token, secret);
        req.user = {
            ...verified,
            id_usuario: Number(verified.id_usuario),
            id_sucursal: Number(verified.id_sucursal),
            id_empleado: verified.id_empleado ? Number(verified.id_empleado) : null
        };
        next();
    } catch {
        return res.status(401).json({ error: 'Tu sesión expiró. Vuelve a iniciar sesión.' });
    }
};

const requireRoles = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
        return res.status(403).json({ error: 'No tienes permisos para realizar esta operación.' });
    }
    next();
};

const soloAdmin = requireRoles(...ADMIN_ROLES);

module.exports = { verifyToken, requireRoles, soloAdmin };
