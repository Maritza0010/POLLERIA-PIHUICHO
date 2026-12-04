<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/../config/database.php';

$pdo = getConnection();

$periodo = $_GET['periodo'] ?? 'hoy';
$tipo    = $_GET['tipo'] ?? 'todos';
$pago    = $_GET['pago'] ?? 'todos';

try {
    $where = ["p.estado = 'cobrado'"];
    $params = [];

    // Período
    if ($periodo === 'hoy') {
        $where[] = "DATE(p.creado_en) = CURDATE()";
    } elseif ($periodo === 'semana') {
        $where[] = "YEARWEEK(p.creado_en, 1) = YEARWEEK(CURDATE(), 1)";
    } elseif ($periodo === 'mes') {
        $where[] = "YEAR(p.creado_en) = YEAR(CURDATE()) AND MONTH(p.creado_en) = MONTH(CURDATE())";
    }

    if ($tipo !== 'todos') {
        $where[] = "p.tipo_venta = ?";
        $params[] = $tipo;
    }
    if ($pago !== 'todos') {
        $where[] = "p.metodo_pago = ?";
        $params[] = $pago;
    }

    $whereSQL = implode(' AND ', $where);

    // Resumen
    $sqlResumen = "SELECT 
        COUNT(*) as cantidad,
        COALESCE(SUM(total), 0) as total_ventas,
        COALESCE(AVG(total), 0) as ticket_promedio
        FROM pedidos p WHERE $whereSQL";
    $stmt = $pdo->prepare($sqlResumen);
    $stmt->execute($params);
    $resumen = $stmt->fetch();

    // Lista de pedidos
    $sqlLista = "SELECT p.numero_comprobante, p.creado_en, p.tipo_venta, p.metodo_pago, p.total, p.cliente_nombre
                 FROM pedidos p WHERE $whereSQL ORDER BY p.creado_en DESC LIMIT 100";
    $stmt = $pdo->prepare($sqlLista);
    $stmt->execute($params);
    $pedidos = $stmt->fetchAll();

    // Ventas por método de pago
    $sqlPago = "SELECT metodo_pago, COUNT(*) as cantidad, SUM(total) as total 
                FROM pedidos p WHERE $whereSQL GROUP BY metodo_pago";
    $stmt = $pdo->prepare($sqlPago);
    $stmt->execute($params);
    $por_pago = $stmt->fetchAll();

    // Ventas por tipo
    $sqlTipo = "SELECT tipo_venta, COUNT(*) as cantidad, SUM(total) as total 
                FROM pedidos p WHERE $whereSQL GROUP BY tipo_venta";
    $stmt = $pdo->prepare($sqlTipo);
    $stmt->execute($params);
    $por_tipo = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'resumen' => $resumen,
        'pedidos' => $pedidos,
        'por_pago' => $por_pago,
        'por_tipo' => $por_tipo
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
