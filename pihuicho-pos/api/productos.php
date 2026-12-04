<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getConnection();

    $stmt = $pdo->query("SELECT id, nombre FROM categorias WHERE activo = 1 ORDER BY orden");
    $categorias = $stmt->fetchAll();

    $stmt = $pdo->query("SELECT id, categoria_id, nombre, precio, stock, controla_stock FROM productos WHERE activo = 1 ORDER BY orden");
    $productos = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'categorias' => $categorias,
        'productos' => $productos
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
