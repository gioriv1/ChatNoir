const express = require('express');
const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/productos', require('./productoRoutes'));
router.use('/empleados', require('./empleadoRoutes'));
router.use('/compras', require('./compraRoutes'));
router.use('/ventas', require('./ventaRoutes'));
router.use('/reportes', require('./reporteRoutes'));
router.use('/', require('./catalogoRoutes'));

module.exports = router;
