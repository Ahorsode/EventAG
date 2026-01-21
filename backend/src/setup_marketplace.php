<?php
// require_once __DIR__ . '/db.php';

$host = '127.0.0.1';
$db   = 'prestige_events';
$user = 'root';
$pass = '';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
     $pdo = new PDO($dsn, $user, $pass, $options);
} catch (\PDOException $e) {
     throw new \PDOException($e->getMessage(), (int)$e->getCode());
}

try {
    $sql = "
    CREATE TABLE IF NOT EXISTS ticket_listings (
        listing_id INT AUTO_INCREMENT PRIMARY KEY,
        event_id INT NOT NULL,
        registration_id INT NOT NULL,
        seller_user_id INT NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        momo_number VARCHAR(20) NOT NULL,
        status ENUM('active', 'sold', 'cancelled') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
        FOREIGN KEY (registration_id) REFERENCES registrations(registration_id) ON DELETE CASCADE,
        FOREIGN KEY (seller_user_id) REFERENCES users(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    ";

    $pdo->exec($sql);
    echo "Marketplace table created successfully.\n";

} catch (PDOException $e) {
    echo "Error creating table: " . $e->getMessage() . "\n";
    exit(1);
}
