<?php
require_once __DIR__ . '/../src/db.php';

echo "<h1>Updating Event Dates</h1>";

try {
    // 1. Get all events that are in the past or just all events to be safe/consistent?
    // The prompt implied checking "all the event in the database date and update them to future date only"
    // So we'll update ALL events to be safe, or maybe just past ones.
    // Let's update ALL events to ensure the demo looks fresh.
    
    $stmt = $db->query("SELECT event_id, title, date FROM events");
    $events = $stmt->fetchAll();

    if (!$events) {
        echo "<p>No events found.</p>";
        exit;
    }

    echo "<ul>";
    
    $updatedCount = 0;
    
    foreach ($events as $event) {
        // Calculate random future date: 2 weeks (14 days) to 2 months (60 days)
        $daysToAdd = rand(14, 60);
        $futureDate = date('Y-m-d', strtotime("+$daysToAdd days"));
        
        // Update the event
        $updateStmt = $db->prepare("UPDATE events SET date = :new_date WHERE event_id = :id");
        $updateStmt->execute([
            ':new_date' => $futureDate,
            ':id' => $event['event_id']
        ]);
        
        echo "<li>Updated '<strong>" . htmlspecialchars($event['title']) . "</strong>' (ID: " . $event['event_id'] . ") from " . $event['date'] . " to <span style='color:green'>" . $futureDate . "</span></li>";
        $updatedCount++;
    }
    
    echo "</ul>";
    echo "<p><strong>Done! Updated $updatedCount events.</strong></p>";

} catch (Exception $e) {
    echo "<p style='color:red'>Error: " . $e->getMessage() . "</p>";
}
