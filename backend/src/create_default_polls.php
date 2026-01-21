<?php
/**
 * Script to ensure every event has at least one default poll.
 */

$db = require __DIR__ . '/handlers/../db.php';

try {
    // 0. Wipe existing data for fresh start (CLEANUP)
    $db->exec("DELETE FROM poll_responses");
    $db->exec("DELETE FROM polls");
    echo "Wiped existing polls and responses.\n";

    // 1. Get all events
    $stmt = $db->query("SELECT event_id, title, organizer_id FROM events");
    $events = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo "Found " . count($events) . " events.\n";

    $diversePolls = [
        [
            "question" => "Which artist are you most excited to see tonight?",
            "options" => ["Sarkodie", "Stonebwoy", "King Promise", "Black Sherif", "Kuami Eugene"]
        ],
        [
            "question" => "What's the best part of the event so far?",
            "options" => ["The Music", "The Food", "The People", "The Venue Decor", "The Lighting"]
        ],
        [
            "question" => "Which genre should the DJ play more of?",
            "options" => ["Afrobeats", "Amapiano", "Highlife", "Hip-Hop", "Dancehall"]
        ],
        [
            "question" => "Are you planning to attend the VIP After-party?",
            "options" => ["Definitely!", "If I have energy", "Probably not", "No, going home"]
        ],
        [
            "question" => "How did you hear about this event?",
            "options" => ["Social Media", "Friend/Word of Mouth", "Radio/TV", "Billboard/Poster"]
        ],
        [
            "question" => "What should we improve for the next edition?",
            "options" => ["Sound Quality", "Security", "Entrance Speed", "Drink Prices", "Wait Times"]
        ]
    ];

    foreach ($events as $index => $event) {
        $eventId = $event['event_id'];
        $organizerId = $event['organizer_id'];

        echo "Creating polls for: " . $event['title'] . " (ID: $eventId)\n";

        // Create 1-2 polls per event
        $numPolls = 2;
        for ($i = 0; $i < $numPolls; $i++) {
            $pollData = $diversePolls[($index + $i) % count($diversePolls)];
            $question = $pollData['question'];
            $options = json_encode($pollData['options']);

            $insStmt = $db->prepare("INSERT INTO polls (event_id, question, options, created_by, is_active) VALUES (:eid, :q, :opts, :uid, 1)");
            $insStmt->execute([
                ':eid' => $eventId,
                ':q' => $question,
                ':opts' => $options,
                ':uid' => $organizerId
            ]);
            echo " - Created poll: $question\n";
        }
    }

    echo "\nFinished processing all events.\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
