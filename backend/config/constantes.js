const ROLES = {
    ADMC: 'Administrador general',
    ADMS: 'Administrador de sucursal',
    EMPS: 'Empleado de sucursal'
};

const ADMIN_ROLES = ['ADMC', 'ADMS'];
const ROLES_EMPLEADO = ['EMPS', 'ADMS'];

const ESTATUS_COMPRA = ['PENDIENTE', 'ATENDIDA', 'CANCELADA', 'ELIMINADA'];

const IVA = 0.16;

const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;

module.exports = { ROLES, ADMIN_ROLES, ROLES_EMPLEADO, ESTATUS_COMPRA, IVA, redondear };
