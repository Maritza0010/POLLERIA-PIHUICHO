<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database.php';

$pdo = getConnection();
$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        // Listar movimientos del día
        $stmt = $pdo->query("SELECT m.*, u.nombre as usuario_nombre 
                             FROM movimientos_caja m 
                             LEFT JOIN usuarios u ON u.id = m.usuario_id
                             WHERE DATE(m.creado_en) = CURDATE()
                             ORDER BY m.creado_en DESC");
        $movimientos = $stmt->fetchAll();

        // Totales
        $stmt = $pdo->query("SELECT 
            COALESCE(SUM(CASE WHEN tipo = 'entrada' THEN monto ELSE 0 END), 0) as total_entradas,
            COALESCE(SUM(CASE WHEN tipo = 'salida' THEN monto ELSE 0 END), 0) as total_salidas
            FROM movimientos_caja WHERE DATE(creado_en) = CURDATE()");
        $totales = $stmt->fetch();

        echo json_encode([
            'success' => true,
            'movimientos' => $movimientos,
            'totales' => $totales
        ]);
    }
    elseif ($method === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);

        $tipo = $data['tipo'] ?? '';
        $concepto = trim($data['concepto'] ?? '');
        $monto = floatval($data['monto'] ?? 0);
        $usuario_id = intval($data['usuario_id'] ?? 1);

        if (!in_array($tipo, ['entrada', 'salida'])) {
            echo json_encode(['success' => false, 'error' => 'Tipo inválido']);
            exit;
        }
        if (!$concepto || $monto <= 0) {
            echo json_encode(['success' => false, 'error' => 'Concepto y monto son obligatorios']);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO movimientos_caja (tipo, concepto, monto, usuario_id) VALUES (?, ?, ?, ?)");
        $stmt->execute([$tipo, $concepto, $monto, $usuario_id]);

        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
