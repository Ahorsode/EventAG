<?php
/**
 * Scheduled Notification Service
 * This script should be run periodically (via cron job or periodic JS call).
 */

require_once __DIR__ . '/../src/db.php';
require_once __DIR__ . '/../src/handlers/notifications.php';

$nModel = new NotificationModel($db);

// 1. One Day Before Reminders
$oneDayStmt = $db->prepare("
    SELECT r.user_id, e.event_id, e.title, e.date, e.time
    FROM registrations r
    JOIN events e ON r.event_id = e.event_id
    WHERE r.status = 'registered'
    AND e.date = DATE_ADD(CURDATE(), INTERVAL 1 DAY)
    AND NOT EXISTS (
        SELECT 1 FROM notifications n 
        WHERE n.user_id = r.user_id 
        AND n.type = 'event_reminder' 
        AND n.title LIKE CONCAT('%1 Day%', e.title, '%')
    )
");
$oneDayStmt->execute();
$reminders = $oneDayStmt->fetchAll();

foreach ($reminders as $rem) {
    $nModel->create(
        $rem['user_id'],
        'event_reminder',
        "Reminder: 1 Day to {$rem['title']}",
        "Get ready! {$rem['title']} is happening tomorrow at {$rem['time']}.",
        "/frontend/public/event-community.html?id={$rem['event_id']}"
    );
}

// 2. One Hour Before Reminders
$oneHourStmt = $db->prepare("
    SELECT r.user_id, e.event_id, e.title, e.date, e.time
    FROM registrations r
    JOIN events e ON r.event_id = e.event_id
    WHERE r.status = 'registered'
    AND e.date = CURDATE()
    AND e.time BETWEEN CURTIME() AND DATE_ADD(CURTIME(), INTERVAL 1 HOUR)
    AND NOT EXISTS (
        SELECT 1 FROM notifications n 
        WHERE n.user_id = r.user_id 
        AND n.type = 'event_reminder' 
        AND n.title LIKE CONCAT('%1 Hour%', e.title, '%')
    )
");
$oneHourStmt->execute();
$reminders = $oneHourStmt->fetchAll();

foreach ($reminders as $rem) {
    $nModel->create(
        $rem['user_id'],
        'event_reminder',
        "Reminder: 1 Hour to {$rem['title']}",
        "Hurry up! {$rem['title']} starts in about an hour at {$rem['time']}.",
        "/frontend/public/event-community.html?id={$rem['event_id']}"
    );
}

// 3. Event Started
$startedStmt = $db->prepare("
    SELECT r.user_id, e.event_id, e.title, e.date, e.time
    FROM registrations r
    JOIN events e ON r.event_id = e.event_id
    WHERE r.status = 'registered'
    AND e.date = CURDATE()
    AND e.time <= CURTIME()
    AND NOT EXISTS (
        SELECT 1 FROM notifications n 
        WHERE n.user_id = r.user_id 
        AND n.type = 'event_status' 
        AND n.title LIKE CONCAT('%Started%', e.title, '%')
    )
");
$startedStmt->execute();
$started = $startedStmt->fetchAll();

foreach ($started as $rem) {
    $nModel->create(
        $rem['user_id'],
        'event_status',
        "Event Started: {$rem['title']}",
        "{$rem['title']} has officially started! Join the community chat now.",
        "/frontend/public/event-community.html?id={$rem['event_id']}"
    );
}

echo "Scheduled notifications processed.\n";
