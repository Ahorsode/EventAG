<?php
// Basic configuration for backend
return [
    // Database settings (XAMPP default: root / no password)
    'db' => [
        'host' => 'localhost',
        'dbname' => 'prestige_events',
        'user' => 'root',
        'pass' => ''
    ],
    // JWT secret (change this in production)
    'jwt_secret' => 'change_this_to_a_long_random_secret',
    // Token expiry seconds (e.g. 7 days)
    'token_exp' => 60 * 60 * 24 * 7
];
