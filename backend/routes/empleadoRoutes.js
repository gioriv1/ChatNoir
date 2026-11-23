const express = require('express');
const router = express.Router();
const {
    getEmpleados,
    getEmpleadoById,
    crearEmpleado,
    actualizarEmpleado,
    eliminarEmpleado,
    reactivarEmpleado
} = require('../controllers/empleadoController');
const { verifyToken, soloAdmin } = require('../middlewares/authMiddleware');

router.use(verifyToken, soloAdmin);

router.get('/', getEmpleados);
router.get('/:id', getEmpleadoById);
router.post('/', crearEmpleado);
router.put('/:id', actualizarEmpleado);
router.delete('/:id', eliminarEmpleado);
router.patch('/:id/reactivar', reactivarEmpleado);

module.exports = router;
