<?php
/**
 * Utility script to create an admin user.
 * Usage: Open in browser or run via CLI.
 * GET /create_admin.php?username=admin&email=admin@example.com&password=admin123
 */

require_once __DIR__ . '/response.php';
$db = require __DIR__ . '/../src/db.php';

$username = $_GET['username'] ?? 'admin';
$email = $_GET['email'] ?? 'admin@example.com';
$password = $_GET['password'] ?? 'admin123';
$role = 'admin';

try {
    // Check if user exists
    $stmt = $db->prepare('SELECT user_id FROM users WHERE username = :u OR email = :e');
    $stmt->execute([':u' => $username, ':e' => $email]);
    $existingUser = $stmt->fetch();

    $password_hash = password_hash($password, PASSWORD_DEFAULT);

    if ($existingUser) {
        // Update existing user
        $update = $db->prepare('UPDATE users SET password_hash = :p, role = :role, email = :e, username = :u WHERE user_id = :id');
        $update->execute([
            ':p' => $password_hash,
            ':role' => $role,
            ':e' => $email,
            ':u' => $username,
            ':id' => $existingUser['user_id']
        ]);
        echo "Admin user updated successfully!<br>";
    } else {
        // Insert new user
        $insert = $db->prepare('INSERT INTO users (username, email, password_hash, role, full_name, phone, location) VALUES (:u, :e, :p, :role, :f, :ph, :loc)');
        $insert->execute([
            ':u' => $username,
            ':e' => $email,
            ':p' => $password_hash,
            ':role' => $role,
            ':f' => 'System Admin',
            ':ph' => '000-000-0000',
            ':loc' => 'System'
        ]);
        echo "Admin user created successfully!<br>";
    }
    
    echo "Username: $username<br>";
    echo "Email: $email<br>";
    echo "Password: $password<br>";

} catch (PDOException $e) {
    die("Database error: " . $e->getMessage());
}
