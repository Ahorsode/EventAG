<?php
require_once __DIR__ . '/backend/src/config.php';
require_once __DIR__ . '/backend/src/db.php';

try {
    $db = get_db_connection();
    
    // Check if index exists first to avoid error? Or just try drop.
    // In MySQL, unique constraint is an index.
    
    // Attempt to drop the index 'transaction_id'
    // Note: The key name typically matches the column name if defined inline as UNIQUE, 
    // or it might be 'transaction_id_unique'. 
    // The error message said: for key 'transaction_id' so that is likely the index name.
    
    $sql = "ALTER TABLE payments DROP INDEX transaction_id";
    $db->exec($sql);
    
    echo "Successfully dropped UNIQUE constraint on payments.transaction_id\n";
    
} catch (PDOException $e) {
    if (strpos($e->getMessage(), "check that column/key exists") !== false) {
        echo "Index might not exist or already dropped.\n";
    }
    echo "Error: " . $e->getMessage() . "\n";
}
