const express = require('express');
const router = express.Router();
const { login, logout, getPerfil, cambiarContrasena, actualizarPerfil } = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.post('/login', login);
router.post('/logout', logout);

router.get('/me', verifyToken, getPerfil);
router.put('/password', verifyToken, cambiarContrasena);
router.put('/perfil', verifyToken, actualizarPerfil);

module.exports = router;
