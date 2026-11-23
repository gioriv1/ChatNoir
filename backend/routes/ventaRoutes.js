const express = require('express');
const router = express.Router();
const { getVentas, getVentaById, crearVenta, cancelarVenta } = require('../controllers/ventaController');
const { verifyToken, soloAdmin } = require('../middlewares/authMiddleware');

router.use(verifyToken);

router.get('/', getVentas);
router.get('/:id', getVentaById);
router.post('/', crearVenta);

router.patch('/:id/cancelar', soloAdmin, cancelarVenta);

module.exports = router;
