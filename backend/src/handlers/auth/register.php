<?php
/**
 * POST /api/auth/register
 * Expects JSON: { username, email, password, full_name (opt), phone (opt) }
 */

require_once __DIR__ . '/../../../public/response.php';

// Load auth helpers first to ensure functions are available
require_once __DIR__ . '/../../auth.php'; // This path is correct

try {
    $db = require __DIR__ . '/../../db.php';
    require_once __DIR__ . '/../notifications.php';

    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) respond(['error' => 'Invalid JSON payload'], 400);

    $username = trim($input['username'] ?? '');
    $email = trim($input['email'] ?? '');
    $password = $input['password'] ?? '';
    $full_name = $input['full_name'] ?? null;
    $phone = $input['phone'] ?? null;
    $location = $input['location'] ?? null;
    $role = $input['role'] ?? 'attendee'; // Default to attendee

    if (!$username || !$email || !$password) {
        respond(['error' => 'username, email and password are required'], 400);
    }

    if (!in_array($role, ['attendee', 'organizer'])) respond(['error' => 'Invalid role specified'], 400);

    // Check uniqueness
    $stmt = $db->prepare('SELECT user_id FROM users WHERE username = :u OR email = :e');
    $stmt->execute([':u' => $username, ':e' => $email]);
    if ($stmt->fetch()) {
        respond(['error' => 'Username or email already taken'], 409);
    }

    $password_hash = password_hash($password, PASSWORD_DEFAULT);

    $insert = $db->prepare('INSERT INTO users (username, email, password_hash, role, full_name, phone, location) VALUES (:u, :e, :p, :role, :f, :ph, :loc)');
    $insert->execute([
        ':u' => $username,
        ':e' => $email,
        ':p' => $password_hash,
        ':role' => $role,
        ':f' => $full_name,
        ':ph' => $phone,
        ':loc' => $location
    ]);

    $user_id = $db->lastInsertId();

    // Create token
    $config = require __DIR__ . '/../../config.php';
    $now = time();
    $payload = [
        'sub' => (int)$user_id,
        'email' => $email,
        'role' => $role,
        'iat' => $now,
        'exp' => $now + $config['token_exp']
    ];
    $token = create_jwt($payload);

    // Trigger notification for Admin
    $nModel = new NotificationModel($db);
    $admin_stmt = $db->prepare('SELECT user_id FROM users WHERE role = "admin"');
    $admin_stmt->execute();
    $admins = $admin_stmt->fetchAll(PDO::FETCH_COLUMN);

    foreach ($admins as $admin_id) {
        $nModel->create(
            $admin_id, 
            'new_registration', 
            "New User Registered", 
            "A new user ($username, $role) has just joined the platform.", 
            "/frontend/organizer/admin.html"
        );
    }

    respond(['message' => 'User registered', 'access_token' => $token]);

} catch (PDOException $e) {
    respond(['error' => 'Database error: ' . $e->getMessage()], 500);
} catch (Exception $e) {
    respond(['error' => 'An unexpected error occurred: ' . $e->getMessage()], 500);
}
