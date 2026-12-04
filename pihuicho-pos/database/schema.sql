-- =============================================
-- PIHUICHO - POLLO PERUANO
-- Sistema de Caja (POS)
-- Base de Datos MySQL
-- =============================================

CREATE DATABASE IF NOT EXISTS pihuicho_pos
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE pihuicho_pos;

-- ---------------------------------------------
-- TABLA: usuarios (cajeros / administradores)
-- ---------------------------------------------
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    usuario VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    rol ENUM('admin', 'cajero') DEFAULT 'cajero',
    activo TINYINT DEFAULT 1,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------
-- TABLA: categorias de productos
-- ---------------------------------------------
CREATE TABLE categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    orden INT DEFAULT 0,
    activo TINYINT DEFAULT 1
) ENGINE=InnoDB;

-- ---------------------------------------------
-- TABLA: productos
-- ---------------------------------------------
CREATE TABLE productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    categoria_id INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    precio DECIMAL(10,2) NOT NULL,
    stock INT DEFAULT 0,
    controla_stock TINYINT(1) DEFAULT 0,
    activo TINYINT DEFAULT 1,
    orden INT DEFAULT 0,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
) ENGINE=InnoDB;

-- ---------------------------------------------
-- TABLA: mesas
-- ---------------------------------------------
CREATE TABLE mesas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(10) NOT NULL,                 -- Ej: A1, B2, etc.
    piso TINYINT NOT NULL DEFAULT 1,             -- 1, 2, 3
    capacidad TINYINT DEFAULT 4,
    estado ENUM('libre', 'ocupada', 'reservada') DEFAULT 'libre',
    activo TINYINT DEFAULT 1,
    UNIQUE KEY uq_mesas_codigo_piso (codigo, piso)
) ENGINE=InnoDB;

-- ---------------------------------------------
-- TABLA: pedidos (cabecera)
-- ---------------------------------------------
CREATE TABLE pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero_comprobante VARCHAR(20) NOT NULL UNIQUE,
    tipo_venta ENUM('mesa', 'llevar', 'delivery') NOT NULL,
    mesa_id INT NULL,
    cliente_nombre VARCHAR(100) DEFAULT 'Cliente General',
    cliente_telefono VARCHAR(20) NULL,
    cliente_direccion VARCHAR(255) NULL,
    mozo_nombre VARCHAR(100) NULL,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
    descuento DECIMAL(10,2) NOT NULL DEFAULT 0,
    costo_delivery DECIMAL(10,2) NOT NULL DEFAULT 0,
    total DECIMAL(10,2) NOT NULL DEFAULT 0,
    metodo_pago ENUM('efectivo', 'yape', 'plin', 'tarjeta', 'mixto') NOT NULL,
    monto_efectivo DECIMAL(10,2) DEFAULT 0,
    monto_digital DECIMAL(10,2) DEFAULT 0,
    monto_tarjeta DECIMAL(10,2) DEFAULT 0,
    estado ENUM('abierto', 'cobrado', 'anulado') DEFAULT 'abierto',
    usuario_id INT NOT NULL,
    turno VARCHAR(20) DEFAULT 'Mañana',
    notas TEXT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    cobrado_en TIMESTAMP NULL,
    FOREIGN KEY (mesa_id) REFERENCES mesas(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

-- ---------------------------------------------
-- TABLA: detalle_pedidos
-- ---------------------------------------------
CREATE TABLE detalle_pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    producto_id INT NOT NULL,
    producto_nombre VARCHAR(100) NOT NULL,       -- Guardamos el nombre por si cambia después
    cantidad DECIMAL(10,2) NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL,
    descuento DECIMAL(10,2) DEFAULT 0,
    subtotal DECIMAL(10,2) NOT NULL,
    notas VARCHAR(255) NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id)
) ENGINE=InnoDB;

-- ---------------------------------------------
-- TABLA: movimientos_caja (entradas/salidas)
-- ---------------------------------------------
CREATE TABLE movimientos_caja (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo ENUM('entrada', 'salida') NOT NULL,
    concepto VARCHAR(150) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    usuario_id INT NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

-- ---------------------------------------------
-- DATOS INICIALES
-- ---------------------------------------------

-- Usuario administrador (password: admin123)
INSERT INTO usuarios (nombre, usuario, password, rol) VALUES
('Administrador', 'admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin'),
('Cajero Principal', 'cajero', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cajero');

-- Categorías
INSERT INTO categorias (nombre, orden) VALUES
('Pollos', 1),
('Bebidas', 2),
('Extras', 3),
('Combos', 4);

-- Productos (ejemplos reales de pollería)
INSERT INTO productos (categoria_id, nombre, precio, controla_stock, orden) VALUES
-- Pollos
(1, 'Pollo Entero', 55.00, 1, 1),
(1, '1/2 Pollo', 30.00, 1, 2),
(1, '1/4 Pollo', 18.00, 1, 3),
(1, 'Pechuga a la Parrilla', 22.00, 1, 4),
(1, 'Pierna / Muslo', 15.00, 1, 5),
-- Bebidas
(2, 'Inca Kola 1.5L', 8.00, 0, 1),
(2, 'Coca Cola 1.5L', 8.00, 0, 2),
(2, 'Jarra Chicha Morada', 12.00, 0, 3),
(2, 'Jarra Maracuyá', 12.00, 0, 4),
(2, 'Agua Personal', 2.50, 0, 5),
(2, 'Cerveza Pilsen', 8.00, 0, 6),
-- Extras
(3, 'Porción Papas Fritas', 8.00, 0, 1),
(3, 'Ensalada', 6.00, 0, 2),
(3, 'Arroz', 4.00, 0, 3),
(3, 'Extra Ají', 1.00, 0, 4),
(3, 'Extra Mayonesa', 1.00, 0, 5),
-- Combos
(4, 'Combo 1/4 Pollo + Papas + Bebida', 28.00, 0, 1),
(4, 'Combo 1/2 Pollo + Papas + Bebida', 42.00, 0, 2),
(4, 'Combo Pollo Entero + Papas + Jarra', 75.00, 0, 3);

-- Mesas (ejemplo 3 pisos)
INSERT INTO mesas (codigo, piso, capacidad) VALUES
-- Primer Piso
('A1', 1, 4), ('A2', 1, 4), ('A3', 1, 4),
('B1', 1, 4), ('B2', 1, 4), ('B3', 1, 4),
('C1', 1, 6), ('C2', 1, 6),
-- Segundo Piso
('A1', 2, 4), ('A2', 2, 4), ('A3', 2, 4),
('B1', 2, 4), ('B2', 2, 4), ('B3', 2, 4),
('C1', 2, 6), ('C2', 2, 6),
-- Tercer Piso
('A1', 3, 4), ('A2', 3, 4),
('B1', 3, 4), ('B2', 3, 4),
('C1', 3, 6);

-- Nota: Los códigos de mesa se repiten por piso, 
-- en la aplicación se mostrarán como "P1-A1", "P2-A1", etc.
