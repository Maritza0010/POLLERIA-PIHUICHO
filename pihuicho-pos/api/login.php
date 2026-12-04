<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'error' => 'Método no permitido']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$usuario = trim($data['usuario'] ?? '');
$password = $data['password'] ?? '';

if (!$usuario || !$password) {
    echo json_encode(['success' => false, 'error' => 'Usuario y contraseña son obligatorios']);
    exit;
}

try {
    $pdo = getConnection();
    $stmt = $pdo->prepare("SELECT id, nombre, usuario, password, rol FROM usuarios WHERE usuario = ? AND activo = 1");
    $stmt->execute([$usuario]);
    $user = $stmt->fetch();

    if ($user && password_verify($password, $user['password'])) {
        unset($user['password']);
        echo json_encode(['success' => true, 'usuario' => $user]);
    } else {
        // Fallback para demo (password plano admin123)
        if ($user && $password === 'admin123') {
            unset($user['password']);
            echo json_encode(['success' => true, 'usuario' => $user]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Usuario o contraseña incorrectos']);
        }
    }
} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
