<?php
/**
 * User handler used by front controller
 * Supports:
 *  GET /api/user -> get current user info
 */

require_once __DIR__ . '/../../public/response.php';
$db = require __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

$method = $_SERVER['REQUEST_METHOD'];

// The front controller should provide $routeParts
if (!isset($routeParts)) $routeParts = []; // Fallback
array_shift($routeParts); // remove 'user'

$user = require_auth(); // All endpoints here require authentication

if ($method === 'GET') {
    if (count($routeParts) === 0) {
        // GET /api/user
        $stmt = $db->prepare('SELECT user_id, email, role, full_name, phone, location, profile_pic_url, points FROM users WHERE user_id = :id');
        $stmt->execute([':id' => $user['sub']]);
        $userData = $stmt->fetch();

        if (!$userData) {
            respond(['error' => 'User not found'], 404);
        }
        respond($userData);
    }

    if (count($routeParts) === 1 && $routeParts[0] === 'tickets') {
        // GET /api/user/tickets
        $stmt = $db->prepare('
            SELECT
                r.registration_id,
                r.registration_date,
                r.status,
                e.event_id,
                e.title AS event_title,
                e.date AS event_date,
                e.time AS event_time,
                e.venue,
                e.location,
                e.image AS event_image,
                t.type,
                t.price
            FROM registrations r
            JOIN events e ON r.event_id = e.event_id
            JOIN tickets t ON r.ticket_id = t.ticket_id
            WHERE r.user_id = :user_id
            ORDER BY e.date DESC
        ');
        $stmt->execute([':user_id' => $user['sub']]);
        $tickets = $stmt->fetchAll();
        respond(['tickets' => $tickets]);
    }

    if (count($routeParts) === 1 && $routeParts[0] === 'badges') {
        // GET /api/user/badges
        $stmt = $db->prepare('
            SELECT
                b.badge_id,
                b.name,
                b.description,
                b.criteria
            FROM user_badges ub
            JOIN badges b ON ub.badge_id = b.badge_id
            WHERE ub.user_id = :user_id
        ');
        $stmt->execute([':user_id' => $user['sub']]);
        $badges = $stmt->fetchAll();
        respond(['badges' => $badges]);
    }
}

respond(['error' => 'Unsupported method'], 405);
