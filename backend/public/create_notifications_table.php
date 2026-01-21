<?php
require_once __DIR__ . '/../src/db.php';

try {
    $sql = "CREATE TABLE IF NOT EXISTS notifications (
        notification_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        type ENUM(
            'ticket_purchase', 
            'ticket_sale', 
            'event_reminder', 
            'event_status', 
            'new_poll', 
            'new_message', 
            'admin_alert', 
            'sold_out', 
            'low_stock', 
            'new_registration', 
            'content_reported', 
            'new_event_approval'
        ) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        link VARCHAR(255) NULL,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    )";

    $db->exec($sql);
    echo "Notifications table created successfully.\n";

    // Adding indexes for performance
    $db->exec("CREATE INDEX idx_notifications_user ON notifications(user_id)");
    $db->exec("CREATE INDEX idx_notifications_read ON notifications(user_id, is_read)");
    echo "Indexes created successfully.\n";

} catch (PDOException $e) {
    die("Error creating table: " . $e->getMessage());
}
?>
