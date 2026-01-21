<?php
/**
 * Simple front controller to route API requests.
 * Place this folder under XAMPP htdocs (e.g. /final/backend/public)
 * and point the frontend API base to this folder.
 */

// Allow CORS for local dev (adjust in production)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

include __DIR__ . '/response.php';

// Get request path after this script's directory
$scriptName = dirname($_SERVER['SCRIPT_NAME']);
$requestUri = $_SERVER['REQUEST_URI'];
$basePath = rtrim($scriptName, '/');
$path = substr($requestUri, strlen($basePath));
$path = strtok($path, '?'); // remove query string
$path = trim($path, '/');
$segments = explode('/', $path);
// Expecting path like: api/auth/register or api/events or api/events/1/approve
if (empty($path) || count($segments) < 2 || $segments[0] !== 'api') {
    respond(['error' => 'Not found'], 404);
    exit;
}

// Remove 'api'
array_shift($segments);
$resource = array_shift($segments); // e.g. 'auth' or 'events'

// Dispatch
if ($resource === 'auth') {
    // expect /auth/register or /auth/login
    $action = $segments[0] ?? null;
    if ($action === 'register' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        include __DIR__ . '/../src/handlers/auth/register.php';
    } else if ($action === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        include __DIR__ . '/../src/handlers/auth/login.php';
    } else {
        respond(['error' => 'Auth endpoint not found'], 404);
    }
    exit;
}

if ($resource === 'user') {
    // delegate to user handler
    $routeParts = array_merge([$resource], $segments);
    include __DIR__ . '/../src/handlers/user.php';
    exit;
}

if ($resource === 'organizer') {
    // delegate to organizer handler
    $routeParts = array_merge([$resource], $segments);
    include __DIR__ . '/../src/handlers/organizer.php';
    exit;
}

if ($resource === 'admin') {
    // delegate to admin handler
    $routeParts = array_merge([$resource], $segments);
    include __DIR__ . '/../src/handlers/admin.php';
    exit;
}

if ($resource === 'events') {
    // delegate to events handler
    // The events handler will use the $segments array
    $routeParts = array_merge([$resource], $segments); // Pass the full path parts
    include __DIR__ . '/../src/handlers/events.php';
    exit;
}

if ($resource === 'reviews') {
    // delegate to reviews handler
    $routeParts = array_merge([$resource], $segments);
    include __DIR__ . '/../src/handlers/reviews.php';
    exit;
}

if ($resource === 'notifications') {
    // delegate to notifications handler
    include __DIR__ . '/../src/handlers/notification_api.php';
    exit;
}

if ($resource === 'upload') {
    // delegate to upload handler
    include __DIR__ . '/../src/handlers/upload.php';
    exit;
}

// No other endpoints yet
respond(['error' => 'Endpoint not implemented'], 404);
exit;
