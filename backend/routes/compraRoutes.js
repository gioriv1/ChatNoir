const express = require('express');
const router = express.Router();
const {
    getCompras,
    getCompraById,
    crearCompra,
    atenderCompra,
    cancelarCompra,
    eliminarCompra
} = require('../controllers/compraController');
const { verifyToken, soloAdmin } = require('../middlewares/authMiddleware');

router.use(verifyToken, soloAdmin);

router.get('/', getCompras);
router.get('/:id', getCompraById);
router.post('/', crearCompra);
router.patch('/:id/atender', atenderCompra);
router.patch('/:id/cancelar', cancelarCompra);
router.delete('/:id', eliminarCompra);

module.exports = router;
