const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { initDatabase } = require('./config/db.js');
const routes = require('./routes/router.js');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: "API L'élégant chat noir", timestamp: new Date() });
});

async function startServer() {
    try {
        const dbPool = await initDatabase();
        app.locals.db = dbPool;

        app.use('/api', routes);

        app.use('/api', (req, res) => {
            res.status(404).json({ error: `Ruta ${req.method} ${req.originalUrl} no encontrada.` });
        });

        const distPath = path.resolve(__dirname, '../frontend/dist');
        if (fs.existsSync(distPath)) {
            app.use(express.static(distPath));
            app.use((req, res, next) => {
                if (req.method !== 'GET') return next();
                res.sendFile(path.join(distPath, 'index.html'));
            });
        }

        app.use((err, req, res, next) => {
            console.error('Error no controlado:', err);
            res.status(err.status || 500).json({
                error: err.message || 'Error interno del servidor.'
            });
        });

        return app.listen(PORT, () => {
            console.log(`🐈‍⬛ Servidor de L'élégant chat noir corriendo en http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Error fatal al iniciar el servidor:', error);
        process.exit(1);
    }
}

if (require.main === module) {
    startServer();
}

module.exports = { app, startServer };
