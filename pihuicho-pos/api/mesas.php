<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database.php';

$pdo = getConnection();
$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT id, codigo, piso, capacidad, estado FROM mesas WHERE activo = 1 ORDER BY piso, codigo");
        $mesas = $stmt->fetchAll();
        echo json_encode(['success' => true, 'mesas' => $mesas]);
    }
    elseif ($method === 'POST' || $method === 'PUT') {
        $data = json_decode(file_get_contents('php://input'), true);

        if (!empty($data['reiniciar'])) {
            $pdo->exec("UPDATE mesas SET estado = 'libre' WHERE activo = 1");
            echo json_encode(['success' => true]);
            exit;
        }

        if (!empty($data['cambiar'])) {
            $mesaAnteriorId = !empty($data['mesa_anterior_id']) ? intval($data['mesa_anterior_id']) : null;
            $mesaNuevaId = intval($data['mesa_nueva_id'] ?? 0);
            if ($mesaNuevaId <= 0) {
                echo json_encode(['success' => false, 'error' => 'Mesa inválida']);
                exit;
            }

            $pdo->beginTransaction();
            if ($mesaAnteriorId && $mesaAnteriorId !== $mesaNuevaId) {
                $stmt = $pdo->prepare("UPDATE mesas SET estado = 'libre' WHERE id = ? AND activo = 1");
                $stmt->execute([$mesaAnteriorId]);
            }
            $stmt = $pdo->prepare("UPDATE mesas SET estado = 'ocupada' WHERE id = ? AND activo = 1");
            $stmt->execute([$mesaNuevaId]);
            if ($stmt->rowCount() === 0) {
                $check = $pdo->prepare("SELECT id FROM mesas WHERE id = ? AND activo = 1");
                $check->execute([$mesaNuevaId]);
                if (!$check->fetch()) {
                    throw new Exception('La mesa seleccionada no existe o está inactiva');
                }
            }
            $pdo->commit();
            echo json_encode(['success' => true]);
            exit;
        }

        $id = intval($data['id'] ?? 0);
        $estado = $data['estado'] ?? 'libre';

        if (!in_array($estado, ['libre', 'ocupada', 'reservada'])) {
            echo json_encode(['success' => false, 'error' => 'Estado inválido']);
            exit;
        }

        $stmt = $pdo->prepare("UPDATE mesas SET estado = ? WHERE id = ?");
        $stmt->execute([$estado, $id]);

        echo json_encode(['success' => true]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
