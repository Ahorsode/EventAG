<?php
/**
 * POST /api/auth/login
 * Expects JSON: { email, password }
 */

require_once __DIR__ . '/../../../public/response.php';

// Load auth helpers first to ensure functions are available
require_once __DIR__ . '/../../auth.php'; // This path is correct, but let's make it more robust

try {
    $db = require __DIR__ . '/../../db.php';

    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) respond(['error' => 'Invalid JSON payload'], 400);

    $email = trim($input['email'] ?? '');
    $password = $input['password'] ?? '';

    if (!$email || !$password) respond(['error' => 'email and password are required'], 400);

    $stmt = $db->prepare('SELECT user_id, email, password_hash, role FROM users WHERE email = :e');
    $stmt->execute([':e' => $email]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) {
        respond(['error' => 'Invalid credentials'], 401);
    }

    $config = require __DIR__ . '/../../config.php';
    $now = time();
    $payload = [
        'sub' => (int)$user['user_id'],
        'email' => $user['email'],
        'role' => $user['role'],
        'iat' => $now,
        'exp' => $now + $config['token_exp']
    ];
    $token = create_jwt($payload);
    
    // Log successful login
    $logStmt = $db->prepare('
        INSERT INTO login_logs (user_id, email, login_type, status, ip_address, user_agent) 
        VALUES (:uid, :email, :type, "success", :ip, :ua)
    ');
    $logStmt->execute([
        ':uid' => $user['user_id'],
        ':email' => $user['email'],
        ':type' => $user['role'],
        ':ip' => $_SERVER['REMOTE_ADDR'] ?? 'unknown',
        ':ua' => $_SERVER['HTTP_USER_AGENT'] ?? 'unknown'
    ]);

    respond(['access_token' => $token]);

} catch (PDOException $e) {
    respond(['error' => 'Database error: ' . $e->getMessage()], 500);
} catch (Exception $e) {
    respond(['error' => 'An unexpected error occurred: ' . $e->getMessage()], 500);
}
