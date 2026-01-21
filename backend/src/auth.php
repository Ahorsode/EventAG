<?php
/**
 * Helper functions for authentication: JWT creation/validation and JSON responses
 */

$config = require __DIR__ . '/config.php';

function base64url_encode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode($data) {
    $remainder = strlen($data) % 4;
    if ($remainder) {
        $padlen = 4 - $remainder;
        $data .= str_repeat('=', $padlen);
    }
    return base64_decode(strtr($data, '-_', '+/'));
}

function create_jwt($payload) {
    global $config;
    $header = ['alg' => 'HS256', 'typ' => 'JWT'];
    $header_b64 = base64url_encode(json_encode($header));
    $payload_b64 = base64url_encode(json_encode($payload));
    $sig = hash_hmac('sha256', "$header_b64.$payload_b64", $config['jwt_secret'], true);
    $sig_b64 = base64url_encode($sig);
    return "$header_b64.$payload_b64.$sig_b64";
}

function verify_jwt($token) {
    global $config;
    $parts = explode('.', $token);
    if (count($parts) !== 3) return false;
    list($header_b64, $payload_b64, $sig_b64) = $parts;
    $sig = base64url_decode($sig_b64);
    $expected = hash_hmac('sha256', "$header_b64.$payload_b64", $config['jwt_secret'], true);
    if (!hash_equals($expected, $sig)) return false;
    $payload = json_decode(base64url_decode($payload_b64), true);
    if (!$payload) return false;
    // expiry check
    if (isset($payload['exp']) && time() > $payload['exp']) return false;
    return $payload;
}

function get_bearer_token() {
    $headers = null;
    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $headers = trim($_SERVER['HTTP_AUTHORIZATION']);
    } else if (function_exists('apache_request_headers')) {
        $requestHeaders = apache_request_headers();
        if (isset($requestHeaders['Authorization'])) {
            $headers = trim($requestHeaders['Authorization']);
        }
    }
    if (!$headers) return null;
    if (preg_match('/Bearer\s+(.*)$/i', $headers, $matches)) {
        return $matches[1];
    }
    return null;
}

function require_auth() {
    $token = get_bearer_token();
    if (!$token) respond(['error' => 'Authentication required'], 401);
    $payload = verify_jwt($token);
    if (!$payload) respond(['error' => 'Invalid or expired token'], 401);
    return $payload;
}
