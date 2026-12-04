# Pihuicho - Sistema de Caja (POS)

Sistema de punto de venta enfocado en el **módulo de Caja** para la pollería **Pihuicho - Pollo Peruano** (Carapongo).

## Características

- Interfaz moderna, colorida e intuitiva (colores del logo)
- Tipos de venta: **Mesa**, **Para Llevar**, **Delivery**
- Selección de mesas por pisos
- Catálogo de productos por categorías (Pollos, Bebidas, Extras, Combos)
- Cobro con múltiples métodos de pago (Efectivo, Yape, Plin, Tarjeta)
- Emisión de **Nota de Venta / Boleta** lista para imprimir
- Módulo de **Reportes** (por período, tipo de venta y método de pago)
- Diseño responsive y atajos de teclado (F3 = Cobrar)
- Al iniciar Caja, todas las mesas activas se reinician como disponibles

> El reinicio de mesas se aplica cada vez que se inicia sesión en Caja. Si hay más de una caja usando el sistema al mismo tiempo, iniciar sesión puede liberar mesas que otro cajero tenga ocupadas.

## Estructura del proyecto

```
pihuicho-pos/
├── database/
│   └── schema.sql         
├── config/
│   └── database.php        # Configuración de conexión PDO
├── public/
│   ├── index.html          # Interfaz principal
│   ├── css/
│   │   └── style.css       # Estilos modernos
│   ├── js/
│   │   └── app.js          # Lógica del frontend
│   └── img/
│       └── logo.png        
├── api/                    
├── includes/               
└── README.md
```

## Requisitos

- PHP 8.0+ (con extensión PDO MySQL)
- MySQL 5.7+ o MariaDB
- Servidor web (XAMPP, Laragon, WAMP, o PHP built-in server)

## Instalación rápida

### 1. Base de datos

```bash
# Entrar a MySQL
mysql -u root -p

# Ejecutar el script
source database/schema.sql
```

O desde phpMyAdmin: importar el archivo `database/schema.sql`.

### 2. Configurar conexión

Edita `config/database.php` y coloca tus credenciales:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'pihuicho_pos');
define('DB_USER', 'root');
define('DB_PASS', 'tu_password');
```

### 3. Ejecutar el sistema

**Opción A - Con XAMPP / Laragon:**
- Copia la carpeta `pihuicho-pos` dentro de `htdocs` (o `www`)
- Abre en el navegador: `http://localhost/pihuicho-pos/public/`

**Opción B - Servidor PHP integrado:**
```bash
cd pihuicho-pos/public
php -S localhost:8000
```
Luego abre: `http://localhost:8000`

### 4. Credenciales de prueba

| Usuario  | Contraseña | Rol     |
|----------|------------|---------|
| admin    | admin123   | Admin   |
| cajero   | admin123   | Cajero  |

## Logo

Coloca el logo oficial de Pihuicho en:
```
public/img/logo.png
```

## Próximos pasos (backend real)

Actualmente el sistema funciona en **modo demo** (datos en memoria).  
Para conectarlo a MySQL se deben crear los endpoints en la carpeta `api/`:

- `api/login.php`
- `api/productos.php`
- `api/mesas.php`
- `api/pedidos.php`
- `api/reportes.php`

## Tecnologías utilizadas

- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **Backend (preparado):** PHP + PDO
- **Base de datos:** MySQL
- **Iconos:** Font Awesome 6

## Datos del negocio

- **Nombre:** Pihuicho - Pollo Peruano
- **Dirección:** Av. Carapongo Mz D1 Lt 25 - San Antonio de Carapongo
- **Teléfonos:** 921 619 502 / 978 507 198
- **Email:** pihuicho.carapongo@hotmail.com
- **RUC:** (pendiente de actualizar)

---

Desarrollado para Pihuicho · Carapongo
