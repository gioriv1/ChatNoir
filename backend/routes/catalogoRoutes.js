const express = require('express');
const router = express.Router();
const { getSucursales, getClientes, crearCliente } = require('../controllers/catalogoController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.get('/sucursales', verifyToken, getSucursales);
router.get('/clientes', verifyToken, getClientes);
router.post('/clientes', verifyToken, crearCliente);

module.exports = router;
