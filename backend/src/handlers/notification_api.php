<?php
/**
 * Handler for notification-related API requests.
 * /api/notifications
 * /api/notifications/:id/read
 * /api/notifications/read-all
 * /api/notifications/unread-count
 */

require_once __DIR__ . '/../auth.php';
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/notifications.php';

$user = require_auth();
$model = new NotificationModel($db);

$method = $_SERVER['REQUEST_METHOD'];
$action = $segments[0] ?? null;

if ($method === 'GET' && !$action) {
    // List notifications
    $limit = $_GET['limit'] ?? 20;
    $offset = $_GET['offset'] ?? 0;
    $notifications = $model->getForUser($user['sub'], $limit, $offset);
    respond(['notifications' => $notifications]);
} else if ($method === 'GET' && $action === 'unread-count') {
    $count = $model->getUnreadCount($user['sub']);
    respond(['unread_count' => $count]);
} else if ($method === 'POST' && $action === 'read-all') {
    $model->markAllAsRead($user['sub']);
    respond(['message' => 'All notifications marked as read']);
} else if ($method === 'POST' && is_numeric($action) && ($segments[1] ?? '') === 'read') {
    $notificationId = (int)$action;
    $model->markAsRead($notificationId, $user['sub']);
    respond(['message' => 'Notification marked as read']);
} else {
    respond(['error' => 'Not found'], 404);
}
