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
        // Buscar pedidos
        $q = $_GET['q'] ?? '';
        $fecha = $_GET['fecha'] ?? '';
        $limit = intval($_GET['limit'] ?? 50);

        $sql = "SELECT p.*, u.nombre as cajero_nombre 
                FROM pedidos p 
                LEFT JOIN usuarios u ON u.id = p.usuario_id 
                WHERE p.estado = 'cobrado'";
        $params = [];

        if ($q) {
            $sql .= " AND (p.numero_comprobante LIKE ? OR p.cliente_nombre LIKE ?)";
            $params[] = "%$q%";
            $params[] = "%$q%";
        }
        if ($fecha) {
            $sql .= " AND DATE(p.creado_en) = ?";
            $params[] = $fecha;
        }

        $sql .= " ORDER BY p.creado_en DESC LIMIT $limit";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $pedidos = $stmt->fetchAll();

        // Traer detalles de cada pedido
        foreach ($pedidos as &$ped) {
            $stmtDet = $pdo->prepare("SELECT * FROM detalle_pedidos WHERE pedido_id = ?");
            $stmtDet->execute([$ped['id']]);
            $ped['items'] = $stmtDet->fetchAll();
        }

        echo json_encode(['success' => true, 'pedidos' => $pedidos]);
    }
    elseif ($method === 'POST') {
        // Crear / cobrar pedido
        $data = json_decode(file_get_contents('php://input'), true);

        if (empty($data['items'])) {
            echo json_encode(['success' => false, 'error' => 'El pedido no tiene productos']);
            exit;
        }

        $pdo->beginTransaction();

        // Generar número de comprobante
        $stmt = $pdo->query("SELECT COUNT(*) as total FROM pedidos");
        $count = $stmt->fetch()['total'] + 1;
        $numero = str_pad($count, 8, '0', STR_PAD_LEFT);

        $tipo = $data['tipo_venta'] ?? 'llevar';
        $mesa_id = !empty($data['mesa_id']) ? intval($data['mesa_id']) : null;
        $cliente = $data['cliente_nombre'] ?? 'Cliente General';
        $telefono = $data['cliente_telefono'] ?? null;
        $direccion = $data['cliente_direccion'] ?? null;
        $subtotal = floatval($data['subtotal'] ?? 0);
        $descuento = floatval($data['descuento'] ?? 0);
        $delivery = floatval($data['costo_delivery'] ?? 0);
        $total = floatval($data['total'] ?? 0);
        $metodo = $data['metodo_pago'] ?? 'efectivo';
        $usuario_id = intval($data['usuario_id'] ?? 1);
        $turno = $data['turno'] ?? 'Mañana';
        $notas = $data['notas'] ?? null;

        $stmt = $pdo->prepare("INSERT INTO pedidos 
            (numero_comprobante, tipo_venta, mesa_id, cliente_nombre, cliente_telefono, cliente_direccion,
             subtotal, descuento, costo_delivery, total, metodo_pago, estado, usuario_id, turno, notas, cobrado_en)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cobrado', ?, ?, ?, NOW())");

        $stmt->execute([
            $numero, $tipo, $mesa_id, $cliente, $telefono, $direccion,
            $subtotal, $descuento, $delivery, $total, $metodo,
            $usuario_id, $turno, $notas
        ]);

        $pedido_id = $pdo->lastInsertId();

        // Detalle
        $stmtDet = $pdo->prepare("INSERT INTO detalle_pedidos 
            (pedido_id, producto_id, producto_nombre, cantidad, precio_unitario, subtotal)
            VALUES (?, ?, ?, ?, ?, ?)");

        foreach ($data['items'] as $item) {
            $stmtDet->execute([
                $pedido_id,
                intval($item['producto_id']),
                $item['nombre'],
                floatval($item['cantidad']),
                floatval($item['precio_unitario']),
                floatval($item['subtotal'])
            ]);
        }

        // Liberar mesa si era mesa
        if ($mesa_id) {
            $pdo->prepare("UPDATE mesas SET estado = 'libre' WHERE id = ?")->execute([$mesa_id]);
        }

        $pdo->commit();

        echo json_encode([
            'success' => true,
            'pedido_id' => $pedido_id,
            'numero_comprobante' => $numero
        ]);
    }
} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
