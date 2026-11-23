const express = require('express');
const router = express.Router();
const {
    getProductos,
    getProductoById,
    crearProducto,
    actualizarProducto,
    eliminarProducto,
    reactivarProducto
} = require('../controllers/productoController');
const { verifyToken, soloAdmin } = require('../middlewares/authMiddleware');

router.use(verifyToken);

router.get('/', getProductos);
router.get('/:id', getProductoById);

router.post('/', soloAdmin, crearProducto);
router.put('/:id', soloAdmin, actualizarProducto);
router.delete('/:id', soloAdmin, eliminarProducto);
router.patch('/:id/reactivar', soloAdmin, reactivarProducto);

module.exports = router;
