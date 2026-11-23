const express = require('express');
const router = express.Router();
const { reporteCompras, reporteInventario } = require('../controllers/reporteController');
const { verifyToken, soloAdmin } = require('../middlewares/authMiddleware');

router.use(verifyToken);

router.get('/compras', soloAdmin, reporteCompras);
router.get('/inventario', reporteInventario);

module.exports = router;
