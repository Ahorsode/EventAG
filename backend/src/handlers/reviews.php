<?php
/**
 * Reviews handler
 * Supports:
 *  POST /api/reviews -> submit a review
 *  GET /api/reviews -> get reviews
 */

require_once __DIR__ . '/../../public/response.php';
$db = require __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);

if ($method === 'POST') {
    $user = require_auth();
    
    $event_id = $input['event_id'] ?? null;
    $target_id = $input['target_id'] ?? null;
    $type = $input['type'] ?? null;
    $rating = $input['rating'] ?? null;
    $comment = trim($input['comment'] ?? '');

    if (!$event_id || !$target_id || !$type || !$rating) {
        respond(['error' => 'Missing required fields.'], 400);
    }

    if (!in_array($type, ['venue', 'organizer'])) {
        respond(['error' => 'Invalid review type.'], 400);
    }

    if ($rating < 1 || $rating > 5) {
        respond(['error' => 'Rating must be between 1 and 5.'], 400);
    }

    // Verify user attended the event (optional but good practice, skipping for now to simplify testing)
    // In a real app, check 'registrations' table for 'checked_in' status.

    // Check if review already exists
    $stmt = $db->prepare('SELECT review_id FROM reviews WHERE user_id = :uid AND event_id = :eid AND type = :type');
    $stmt->execute([':uid' => $user['sub'], ':eid' => $event_id, ':type' => $type]);
    if ($stmt->fetch()) {
        respond(['error' => 'You have already reviewed this ' . $type . ' for this event.'], 409);
    }

    $stmt = $db->prepare('INSERT INTO reviews (user_id, event_id, target_id, type, rating, comment) VALUES (:uid, :eid, :tid, :type, :rating, :comment)');
    $stmt->execute([
        ':uid' => $user['sub'],
        ':eid' => $event_id,
        ':tid' => $target_id,
        ':type' => $type,
        ':rating' => $rating,
        ':comment' => $comment
    ]);

    respond(['message' => 'Review submitted successfully.', 'review_id' => $db->lastInsertId()], 201);
}

if ($method === 'GET') {
    $event_id = $_GET['event_id'] ?? null;
    $target_id = $_GET['target_id'] ?? null;
    $type = $_GET['type'] ?? null;

    $where = [];
    $params = [];

    if ($event_id) {
        $where[] = 'r.event_id = :eid';
        $params[':eid'] = $event_id;
    }
    if ($target_id) {
        $where[] = 'r.target_id = :tid';
        $params[':tid'] = $target_id;
    }
    if ($type) {
        $where[] = 'r.type = :type';
        $params[':type'] = $type;
    }

    if (empty($where)) {
        // Don't allow dumping all reviews without filters
        respond(['error' => 'At least one filter (event_id, target_id, type) is required.'], 400);
    }

    $sql = '
        SELECT 
            r.*, 
            u.full_name, 
            u.profile_pic_url 
        FROM reviews r
        JOIN users u ON r.user_id = u.user_id
        WHERE ' . implode(' AND ', $where) . '
        ORDER BY r.created_at DESC
    ';

    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $reviews = $stmt->fetchAll();

    respond(['reviews' => $reviews]);
}

respond(['error' => 'Unsupported method'], 405);
