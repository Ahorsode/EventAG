<?php
/**
 * Centralized JSON response helper.
 * This should be included at the top of all API entry points.
 */
function respond($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}