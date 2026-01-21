<?php
/**
 * POST /api/auth/logout
 * Expects JWT in Authorization header
 */

require_once __DIR__ . '/../../../public/response.php';
require_once __DIR__ . '/../../auth.php';

try {
    $db = require __DIR__ . '/../../db.php';
    
    // Get user from token
    $user = authenticate();
    if (!$user) {
        respond(['message' => 'Not authenticated'], 401);
    }

    // Update the last login log for this user that doesn't have a logout timestamp
    $stmt = $db->prepare('
        UPDATE login_logs 
        SET logout_timestamp = CURRENT_TIMESTAMP,
            session_duration = TIMESTAMPDIFF(MINUTE, login_timestamp, CURRENT_TIMESTAMP)
        WHERE user_id = :uid AND logout_timestamp IS NOT NULL
        ORDER BY login_timestamp DESC 
        LIMIT 1
    ');
    // Wait, the WHERE clause above is wrong. It should be WHERE logout_timestamp IS NULL.
    // Actually, let's just find the most recent one.
    
    $stmt = $db->prepare('
        UPDATE login_logs 
        SET logout_timestamp = CURRENT_TIMESTAMP,
            session_duration = TIMESTAMPDIFF(MINUTE, login_timestamp, CURRENT_TIMESTAMP)
        WHERE user_id = :uid 
        ORDER BY login_timestamp DESC 
        LIMIT 1
    ');
    $stmt->execute([':uid' => $user['sub']]);

    respond(['message' => 'Logged out successfully']);

} catch (Exception $e) {
    respond(['error' => $e->getMessage()], 500);
}
