const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

let dbPoolInstance = null;

const host = process.env.DB_HOST || process.env.DB_URL || 'localhost';
const user = process.env.DB_USER || 'root';
const pass = process.env.DB_PASSWORD ? process.env.DB_PASSWORD.replace(/^['"]|['"]$/g, '') : '';
const port = Number(process.env.DB_PORT) || 3306;
const name = process.env.DB_NAME || 'chat_noir';

const TABLAS = [
    `CREATE TABLE IF NOT EXISTS sucursales (
        id_sucursal INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        domicilio VARCHAR(200),
        ciudad VARCHAR(80),
        estado VARCHAR(80),
        telefono VARCHAR(20),
        estatus TINYINT NOT NULL DEFAULT 1
    )`,
    `CREATE TABLE IF NOT EXISTS empleados (
        id_empleado INT AUTO_INCREMENT PRIMARY KEY,
        codigo_empleado VARCHAR(8) NULL UNIQUE,
        nombre VARCHAR(80) NOT NULL,
        apellido_paterno VARCHAR(80) NOT NULL,
        apellido_materno VARCHAR(80),
        genero VARCHAR(20),
        fecha_nacimiento VARCHAR(10),
        rfc VARCHAR(13),
        curp VARCHAR(18),
        foto LONGTEXT,
        domicilio VARCHAR(200),
        codigo_postal VARCHAR(10),
        ciudad VARCHAR(80),
        estado VARCHAR(80),
        telefono VARCHAR(20),
        fecha_ingreso DATE NOT NULL,
        puesto VARCHAR(80),
        salario_bruto DECIMAL(12,2) NOT NULL DEFAULT 0,
        email VARCHAR(150),
        id_sucursal INT NOT NULL,
        estatus TINYINT NOT NULL DEFAULT 1,
        fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (id_sucursal) REFERENCES sucursales(id_sucursal),
        CHECK (salario_bruto >= 0)
    )`,
    `CREATE TABLE IF NOT EXISTS usuarios (
        id_usuario INT AUTO_INCREMENT PRIMARY KEY,
        nombre_usuario VARCHAR(50) NOT NULL UNIQUE,
        contrasena VARCHAR(255) NOT NULL,
        rol ENUM('ADMC','ADMS','EMPS') NOT NULL,
        id_empleado INT NULL UNIQUE,
        estatus TINYINT NOT NULL DEFAULT 1,
        ultimo_acceso DATETIME NULL,
        FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
    )`,
    `CREATE TABLE IF NOT EXISTS productos (
        id_producto INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(150) NOT NULL,
        descripcion TEXT,
        anio_lanzamiento VARCHAR(10),
        marca VARCHAR(100),
        presentacion VARCHAR(100),
        genero VARCHAR(30),
        departamento VARCHAR(100),
        precio_inventario VARCHAR(20),
        cantidad VARCHAR(50),
        precio_sugerido DECIMAL(10,2) NOT NULL DEFAULT 0,
        foto LONGTEXT,
        ruta_foto VARCHAR(255),
        codigo_barras VARCHAR(50) NULL UNIQUE,
        estatus TINYINT NOT NULL DEFAULT 1,
        CHECK (precio_sugerido >= 0)
    )`,
    `CREATE TABLE IF NOT EXISTS inventario (
        id_inventario INT AUTO_INCREMENT PRIMARY KEY,
        id_producto INT NOT NULL,
        id_sucursal INT NOT NULL,
        existencia INT NOT NULL DEFAULT 0,
        UNIQUE (id_producto, id_sucursal),
        FOREIGN KEY (id_producto) REFERENCES productos(id_producto),
        FOREIGN KEY (id_sucursal) REFERENCES sucursales(id_sucursal),
        CHECK (existencia >= 0)
    )`,
    `CREATE TABLE IF NOT EXISTS clientes (
        id_cliente INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(150) NOT NULL,
        rfc VARCHAR(13),
        telefono VARCHAR(20),
        email VARCHAR(150),
        estatus TINYINT NOT NULL DEFAULT 1
    )`,
    `CREATE TABLE IF NOT EXISTS compras (
        id_compra INT AUTO_INCREMENT PRIMARY KEY,
        fecha DATETIME NOT NULL,
        id_sucursal INT NOT NULL,
        id_usuario INT NOT NULL,
        id_empleado INT NULL,
        estatus ENUM('PENDIENTE','ATENDIDA','CANCELADA','ELIMINADA') NOT NULL DEFAULT 'PENDIENTE',
        subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
        iva DECIMAL(12,2) NOT NULL DEFAULT 0,
        total DECIMAL(12,2) NOT NULL DEFAULT 0,
        observaciones VARCHAR(255),
        fecha_atencion DATETIME NULL,
        id_usuario_atencion INT NULL,
        FOREIGN KEY (id_sucursal) REFERENCES sucursales(id_sucursal),
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
        FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado),
        FOREIGN KEY (id_usuario_atencion) REFERENCES usuarios(id_usuario)
    )`,
    `CREATE TABLE IF NOT EXISTS detalle_compra (
        id_detalle_compra INT AUTO_INCREMENT PRIMARY KEY,
        id_compra INT NOT NULL,
        id_producto INT NOT NULL,
        cantidad INT NOT NULL,
        precio_compra DECIMAL(10,2) NOT NULL,
        subtotal DECIMAL(12,2) NOT NULL,
        FOREIGN KEY (id_compra) REFERENCES compras(id_compra) ON DELETE CASCADE,
        FOREIGN KEY (id_producto) REFERENCES productos(id_producto),
        CHECK (cantidad > 0),
        CHECK (precio_compra >= 0)
    )`,
    `CREATE TABLE IF NOT EXISTS ventas (
        id_venta INT AUTO_INCREMENT PRIMARY KEY,
        fecha DATETIME NOT NULL,
        id_cliente INT NOT NULL,
        id_sucursal INT NOT NULL,
        id_usuario INT NOT NULL,
        id_empleado INT NULL,
        total DECIMAL(12,2) NOT NULL DEFAULT 0,
        estatus TINYINT NOT NULL DEFAULT 1,
        fecha_cancelacion DATETIME NULL,
        motivo_cancelacion VARCHAR(255),
        FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente),
        FOREIGN KEY (id_sucursal) REFERENCES sucursales(id_sucursal),
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
        FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
    )`,
    `CREATE TABLE IF NOT EXISTS detalle_venta (
        id_detalle_venta INT AUTO_INCREMENT PRIMARY KEY,
        id_venta INT NOT NULL,
        id_producto INT NOT NULL,
        cantidad INT NOT NULL,
        precio_unitario DECIMAL(10,2) NOT NULL,
        subtotal DECIMAL(12,2) NOT NULL,
        FOREIGN KEY (id_venta) REFERENCES ventas(id_venta) ON DELETE CASCADE,
        FOREIGN KEY (id_producto) REFERENCES productos(id_producto),
        CHECK (cantidad > 0)
    )`
];

const PRODUCTOS_SEMILLA = [
    ['Perfume Noir Élégance 100 ml', 'Eau de parfum con notas de vainilla, ámbar y bergamota.', '2023', 'Maison Noire', 'Frasco de vidrio', 'Mujer', 'Perfumería', '850.00', '100 ml', 1450.00, '7501000000011'],
    ['Loción Homme Classique', 'Eau de toilette fresca con notas amaderadas y cítricas.', '2022', 'Le Gentleman', 'Frasco con atomizador', 'Hombre', 'Perfumería', '620.00', '90 ml', 1090.00, '7501000000028'],
    ['Bolso de piel Chat Noir', 'Bolso de mano de piel genuina color negro con herrajes dorados.', '2024', 'Chat Noir', 'Pieza', 'Mujer', 'Accesorios', '1200.00', '1 pieza', 2290.00, '7501000000035'],
    ['Reloj Analógico Minuit', 'Reloj de acero inoxidable con carátula negra, resistente al agua.', '2023', 'Horlogerie Paris', 'Caja de regalo', 'Unisex', 'Relojería', '1800.00', '1 pieza', 3200.00, '7501000000042'],
    ['Camisa de vestir slim fit', 'Camisa de algodón egipcio manga larga, color blanco.', '2024', 'Atelier 21', 'Pieza en bolsa', 'Hombre', 'Ropa caballero', '350.00', 'Talla M', 699.00, '7501000000059'],
    ['Vestido de noche satinado', 'Vestido largo de satín con corte en A, color negro.', '2024', 'Belle Nuit', 'Pieza en gancho', 'Mujer', 'Ropa dama', '980.00', 'Talla CH', 1890.00, '7501000000066'],
    ['Tenis urbanos Lumière', 'Tenis de piel sintética blanca con suela de goma.', '2023', 'Pas de Chat', 'Caja', 'Unisex', 'Calzado', '540.00', 'Número 26', 1049.00, '7501000000073'],
    ['Juego de sábanas Matelassé', 'Juego de sábanas de 300 hilos para cama matrimonial.', '2022', 'Maison Douce', 'Empaque de tela', 'Unisex', 'Blancos', '450.00', '4 piezas', 899.00, '7501000000080']
];

async function initDatabase() {
    try {
        const tempConnection = await mysql.createConnection({ host, port, user, password: pass });
        await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
        await tempConnection.end();
        console.log(`Base de datos '${name}' verificada o creada exitosamente.`);

        const pool = mysql.createPool({
            host,
            port,
            user,
            password: pass,
            database: name,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            decimalNumbers: true,
            dateStrings: true
        });

        const connection = await pool.getConnection();
        try {
            for (const sql of TABLAS) {
                await connection.query(sql);
            }

            const [[{ totalSucursales }]] = await connection.query('SELECT COUNT(*) AS totalSucursales FROM sucursales');
            if (totalSucursales === 0) {
                await connection.query(
                    'INSERT INTO sucursales (nombre, domicilio, ciudad, estado, telefono) VALUES ?',
                    [[
                        ['Matriz León', 'Blvd. Adolfo López Mateos 1500', 'León', 'Guanajuato', '4771234567'],
                        ['Sucursal Plaza Mayor', 'Blvd. Juan Alonso de Torres 2002', 'León', 'Guanajuato', '4777654321']
                    ]]
                );
                console.log('Sucursales semilla creadas.');
            }

            const [adminRows] = await connection.query('SELECT id_usuario FROM usuarios WHERE nombre_usuario = ?', ['Administrador']);
            if (adminRows.length === 0) {
                const hash = await bcrypt.hash('Administrador', 10);
                await connection.query(
                    'INSERT INTO usuarios (nombre_usuario, contrasena, rol) VALUES (?, ?, ?)',
                    ['Administrador', hash, 'ADMC']
                );
                console.log('Usuario semilla creado: Administrador / Administrador (ADMC)');
            }

            const [[{ totalClientes }]] = await connection.query('SELECT COUNT(*) AS totalClientes FROM clientes');
            if (totalClientes === 0) {
                await connection.query('INSERT INTO clientes (nombre, rfc) VALUES (?, ?)', ['Público en general', 'XAXX010101000']);
            }

            const [[{ totalProductos }]] = await connection.query('SELECT COUNT(*) AS totalProductos FROM productos');
            if (totalProductos === 0) {
                await connection.query(
                    `INSERT INTO productos (nombre, descripcion, anio_lanzamiento, marca, presentacion, genero, departamento,
                        precio_inventario, cantidad, precio_sugerido, codigo_barras) VALUES ?`,
                    [PRODUCTOS_SEMILLA]
                );
                await connection.query(`
                    INSERT INTO inventario (id_producto, id_sucursal, existencia)
                    SELECT p.id_producto, s.id_sucursal, 10 FROM productos p CROSS JOIN sucursales s
                `);
                console.log(`Se sembraron ${PRODUCTOS_SEMILLA.length} productos de ejemplo.`);
            }

            console.log('Tablas verificadas o creadas correctamente.');
        } finally {
            connection.release();
        }

        dbPoolInstance = pool;
        return pool;
    } catch (error) {
        console.error('Error al inicializar la base de datos:', error);
        process.exit(1);
    }
}

function getPool() {
    return dbPoolInstance;
}

module.exports = { initDatabase, getPool };
