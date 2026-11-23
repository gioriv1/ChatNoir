# Base de datos chat_noir

El servidor crea la base de datos, las tablas y los datos iniciales automáticamente al arrancar (`backend/config/db.js`).

```sql
CREATE DATABASE chat_noir CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE chat_noir;

CREATE TABLE sucursales (
    id_sucursal INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    domicilio VARCHAR(200),
    ciudad VARCHAR(80),
    estado VARCHAR(80),
    telefono VARCHAR(20),
    estatus TINYINT NOT NULL DEFAULT 1
);

CREATE TABLE empleados (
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
);

CREATE TABLE usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre_usuario VARCHAR(50) NOT NULL UNIQUE,
    contrasena VARCHAR(255) NOT NULL,
    rol ENUM('ADMC','ADMS','EMPS') NOT NULL,
    id_empleado INT NULL UNIQUE,
    estatus TINYINT NOT NULL DEFAULT 1,
    ultimo_acceso DATETIME NULL,
    FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
);

CREATE TABLE productos (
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
);

CREATE TABLE inventario (
    id_inventario INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    id_sucursal INT NOT NULL,
    existencia INT NOT NULL DEFAULT 0,
    UNIQUE (id_producto, id_sucursal),
    FOREIGN KEY (id_producto) REFERENCES productos(id_producto),
    FOREIGN KEY (id_sucursal) REFERENCES sucursales(id_sucursal),
    CHECK (existencia >= 0)
);

CREATE TABLE clientes (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    rfc VARCHAR(13),
    telefono VARCHAR(20),
    email VARCHAR(150),
    estatus TINYINT NOT NULL DEFAULT 1
);

CREATE TABLE compras (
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
);

CREATE TABLE detalle_compra (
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
);

CREATE TABLE ventas (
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
);

CREATE TABLE detalle_venta (
    id_detalle_venta INT AUTO_INCREMENT PRIMARY KEY,
    id_venta INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (id_venta) REFERENCES ventas(id_venta) ON DELETE CASCADE,
    FOREIGN KEY (id_producto) REFERENCES productos(id_producto),
    CHECK (cantidad > 0)
);
```
