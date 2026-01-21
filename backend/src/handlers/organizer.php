<?php
/**
 * Organizer handler
 * Supports:
 *  GET /api/organizer/stats -> get dashboard stats
 */

require_once __DIR__ . '/../../public/response.php';
$db = require __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

// Ensure user is authenticated
$user = require_auth();

// Ensure user is an organizer or admin
if ($user['role'] !== 'organizer' && $user['role'] !== 'admin') {
    respond(['error' => 'Forbidden: Access restricted to organizers'], 403);
}

// $routeParts comes from index.php: ['organizer', 'stats']
$resource = $routeParts[0] ?? null; // 'organizer'
$sub = $routeParts[1] ?? null;      // 'stats'

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if ($sub === 'stats') {
        $organizerId = $user['sub'];

        // 1. Active Events (upcoming events)
        $stmt = $db->prepare("
            SELECT COUNT(*) 
            FROM events 
            WHERE organizer_id = :oid 
            AND date >= CURDATE()
        ");
        $stmt->execute([':oid' => $organizerId]);
        $activeEvents = $stmt->fetchColumn();

        // 2. Total Guests (all registrations across all events)
        $stmt = $db->prepare("
            SELECT COUNT(*) 
            FROM registrations r
            JOIN events e ON r.event_id = e.event_id
            WHERE e.organizer_id = :oid 
            AND r.status IN ('registered', 'checked_in', 'pending_confirmation')
        ");
        $stmt->execute([':oid' => $organizerId]);
        $totalGuests = $stmt->fetchColumn();

        // 3. Total Revenue (sum of completed payments)
        $stmt = $db->prepare("
            SELECT SUM(p.amount) 
            FROM payments p
            JOIN registrations r ON p.registration_id = r.registration_id
            JOIN events e ON r.event_id = e.event_id
            WHERE e.organizer_id = :oid 
            AND p.status = 'completed'
        ");
        $stmt->execute([':oid' => $organizerId]);
        $totalRevenue = $stmt->fetchColumn() ?: 0;

        // 4. Monthly Revenue (last 6 months)
        $monthlyData = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = date('Y-m', strtotime("-$i months"));
            $stmt = $db->prepare("
                SELECT SUM(p.amount) as amount
                FROM payments p
                JOIN registrations r ON p.registration_id = r.registration_id
                JOIN events e ON r.event_id = e.event_id
                WHERE e.organizer_id = :oid 
                AND p.status = 'completed'
                AND DATE_FORMAT(p.payment_date, '%Y-%m') = :month
            ");
            $stmt->execute([':oid' => $organizerId, ':month' => $month]);
            $amt = $stmt->fetchColumn() ?: 0;
            $monthlyData[] = [
                'month' => date('M', strtotime("$month-01")),
                'amount' => (float)$amt
            ];
        }

        // 5. Ticket Type Distribution
        $stmt = $db->prepare("
            SELECT t.type, SUM(t.quantity_sold) as sold
            FROM tickets t
            JOIN events e ON t.event_id = e.event_id
            WHERE e.organizer_id = :oid
            GROUP BY t.type
        ");
        $stmt->execute([':oid' => $organizerId]);
        $ticketTypes = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // 6. Total Tickets Sold
        $stmt = $db->prepare("
            SELECT SUM(t.quantity_sold) as total_sold
            FROM tickets t
            JOIN events e ON t.event_id = e.event_id
            WHERE e.organizer_id = :oid
        ");
        $stmt->execute([':oid' => $organizerId]);
        $ticketsSold = $stmt->fetchColumn() ?: 0;

        // 7. Registration Status Breakdown
        $stmt = $db->prepare("
            SELECT r.status, COUNT(*) as count
            FROM registrations r
            JOIN events e ON r.event_id = e.event_id
            WHERE e.organizer_id = :oid
            GROUP BY r.status
        ");
        $stmt->execute([':oid' => $organizerId]);
        $registrationBreakdown = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // 8. Total Bookings (all registrations)
        $stmt = $db->prepare("
            SELECT COUNT(*) 
            FROM registrations r
            JOIN events e ON r.event_id = e.event_id
            WHERE e.organizer_id = :oid
        ");
        $stmt->execute([':oid' => $organizerId]);
        $totalBookings = $stmt->fetchColumn() ?: 0;

        respond([
            'active_events' => (int)$activeEvents,
            'total_guests' => (int)$totalGuests,
            'total_revenue' => (float)$totalRevenue,
            'monthly_revenue' => $monthlyData,
            'ticket_types' => $ticketTypes,
            'tickets_sold' => (int)$ticketsSold,
            'total_bookings' => (int)$totalBookings,
            'registration_breakdown' => $registrationBreakdown
        ]);
    }
}

respond(['error' => 'Endpoint not found'], 404);
