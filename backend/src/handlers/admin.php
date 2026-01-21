<?php
/**
 * Admin handler
 * Supports:
 *  GET /api/admin/stats
 *  GET /api/admin/users
 *  GET /api/admin/events
 *  GET /api/admin/bookings
 *  GET /api/admin/payments
 *  DELETE /api/admin/users/:id
 *  DELETE /api/admin/events/:id
 */

require_once __DIR__ . '/../../public/response.php';
$db = require __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

$method = $_SERVER['REQUEST_METHOD'];

// The front controller should provide $routeParts
if (!isset($routeParts)) $routeParts = []; 
array_shift($routeParts); // remove 'admin'

$user = require_auth();

// Verify Admin Role
$stmt = $db->prepare('SELECT role FROM users WHERE user_id = :id');
$stmt->execute([':id' => $user['sub']]);
$currentUser = $stmt->fetch();

if (!$currentUser || $currentUser['role'] !== 'admin') {
    respond(['error' => 'Access Denied: Admin privileges required'], 403);
}

if ($method === 'GET') {
    $resource = $routeParts[0] ?? null;

    if ($resource === 'stats') {
        // GET /api/admin/stats
        
        // Total Revenue (sum of all payments)
        $stmt = $db->query('SELECT SUM(amount) as total_revenue FROM payments WHERE status = "completed"');
        $revenue = $stmt->fetch()['total_revenue'] ?? 0;

        // Total Users
        $stmt = $db->query('SELECT COUNT(*) as total_users FROM users');
        $users = $stmt->fetch()['total_users'];

        // Total Events
        $stmt = $db->query('SELECT COUNT(*) as total_events FROM events');
        $events = $stmt->fetch()['total_events'];

        // Total Bookings
        $stmt = $db->query('SELECT COUNT(*) as total_bookings FROM registrations');
        $bookings = $stmt->fetch()['total_bookings'];

        // Monthly Revenue (last 12 months) - Simplified for now
        // In a real app, you'd do a GROUP BY MONTH query
        $monthlyRevenue = array_fill(0, 12, 0); // Placeholder

        respond([
            'revenue' => [
                'total' => $revenue,
                'monthly' => $monthlyRevenue,
                'growth' => 0 // Placeholder
            ],
            'users' => [
                'total' => $users,
                'monthly' => [], // Placeholder
                'growth' => 0
            ],
            'events' => [
                'total' => $events,
                'monthly' => [], // Placeholder
                'growth' => 0
            ],
            'bookings' => [
                'total' => $bookings,
                'monthly' => [], // Placeholder
                'growth' => 0
            ]
        ]);
    }

    if ($resource === 'users') {
        // GET /api/admin/users
        $stmt = $db->query('
            SELECT 
                user_id as id, 
                full_name as name, 
                email, 
                role, 
                created_at as joined, 
                phone,
                (SELECT COUNT(*) FROM events WHERE organizer_id = users.user_id) as events,
                "active" as status,
                0 as totalSpent
            FROM users
            ORDER BY created_at DESC
        ');
        $users = $stmt->fetchAll();
        respond($users);
    }

    if ($resource === 'events') {
        // GET /api/admin/events
        $stmt = $db->query('
            SELECT e.*, 
                   COALESCE(MIN(t.price), 0) as price,
                   (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.event_id) as sold
            FROM events e 
            LEFT JOIN tickets t ON e.event_id = t.event_id 
            GROUP BY e.event_id
            ORDER BY e.created_at DESC
        ');
        $events = $stmt->fetchAll();
        
        // Format for frontend
        $formattedEvents = array_map(function($event) {
            return [
                'id' => $event['event_id'],
                'name' => $event['title'],
                'category_id' => $event['category_id'],
                'date' => $event['date'],
                'time' => $event['time'],
                'location' => $event['location'],
                'price' => $event['price'],
                'capacity' => $event['capacity'],
                'available' => $event['capacity'] - $event['sold'],
                'status' => $event['approval_status'] ?? 'pending',
                'image' => $event['image'],
                'description' => $event['description']
            ];
        }, $events);
        
        respond($formattedEvents);
    }

    if ($resource === 'bookings') {
        // GET /api/admin/bookings
        $stmt = $db->query('
            SELECT r.registration_id as id, 
                   e.title as event, 
                   u.full_name as customer, 
                   1 as tickets, 
                   COALESCE(p.amount, t.price) as amount, 
                   r.registration_date as date, 
                   r.status 
            FROM registrations r
            JOIN events e ON r.event_id = e.event_id
            JOIN users u ON r.user_id = u.user_id
            LEFT JOIN tickets t ON r.ticket_id = t.ticket_id
            LEFT JOIN payments p ON r.registration_id = p.registration_id
            ORDER BY r.registration_date DESC
        ');
        respond($stmt->fetchAll());
    }

    if ($resource === 'payments') {
        // GET /api/admin/payments
        $stmt = $db->query('
            SELECT p.payment_id as id, 
                   u.full_name as customer, 
                   e.title as event, 
                   p.amount, 
                   p.method, 
                   p.payment_date as date, 
                   p.status 
            FROM payments p
            JOIN registrations r ON p.registration_id = r.registration_id
            JOIN users u ON r.user_id = u.user_id
            JOIN events e ON r.event_id = e.event_id
            ORDER BY p.payment_date DESC
        ');
        respond($stmt->fetchAll());
    }

    if ($resource === 'activity') {
        // GET /api/admin/activity
        $stmt = $db->query('
            SELECT "registration" as type, 
                   CONCAT("New booking for \"", e.title, "\"") as activity,
                   u.full_name as user,
                   r.registration_date as time,
                   r.status,
                   "" as details
            FROM registrations r
            JOIN users u ON r.user_id = u.user_id
            JOIN events e ON r.event_id = e.event_id
            
            UNION ALL
            
            SELECT "payment" as type,
                   CONCAT("Payment received $", p.amount) as activity,
                   u.full_name as user,
                   p.payment_date as time,
                   p.status,
                   p.method as details
            FROM payments p
            JOIN registrations r ON p.registration_id = r.registration_id
            JOIN users u ON r.user_id = u.user_id
            
            UNION ALL
            
            SELECT "login" as type,
                   CONCAT("Login (", login_type, ")") as activity,
                   COALESCE(u.full_name, l.email) as user,
                   login_timestamp as time,
                   status,
                   CONCAT(ip_address, " - ", user_agent) as details
            FROM login_logs l
            LEFT JOIN users u ON l.user_id = u.user_id
            
            UNION ALL
            
            SELECT "logout" as type,
                   "User Logout" as activity,
                   COALESCE(u.full_name, l.email) as user,
                   logout_timestamp as time,
                   "success" as status,
                   "" as details
            FROM login_logs l
            LEFT JOIN users u ON l.user_id = u.user_id
            WHERE logout_timestamp IS NOT NULL
            
            ORDER BY time DESC
            LIMIT 50
        ');
        respond($stmt->fetchAll());
    }
}

if ($method === 'POST') {
    $resource = $routeParts[0] ?? null;
    
    if ($resource === 'users') {
        // POST /api/admin/users
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Basic validation
        if (empty($input['username']) || empty($input['email']) || empty($input['password'])) {
            respond(['error' => 'Username, email and password are required'], 400);
        }
        
        // Check uniqueness
        $stmt = $db->prepare('SELECT user_id FROM users WHERE username = :u OR email = :e');
        $stmt->execute([':u' => $input['username'], ':e' => $input['email']]);
        if ($stmt->fetch()) {
            respond(['error' => 'Username or email already taken'], 409);
        }
        
        $password_hash = password_hash($input['password'], PASSWORD_DEFAULT);
        
        $stmt = $db->prepare('INSERT INTO users (username, email, password_hash, role, full_name, phone) VALUES (:u, :e, :p, :r, :f, :ph)');
        $stmt->execute([
            ':u' => $input['username'],
            ':e' => $input['email'],
            ':p' => $password_hash,
            ':r' => $input['role'] ?? 'attendee',
            ':f' => $input['full_name'] ?? '',
            ':ph' => $input['phone'] ?? ''
        ]);
        
        respond(['message' => 'User created successfully', 'id' => $db->lastInsertId()]);
    }
}

if ($method === 'PATCH') {
    $resource = $routeParts[0] ?? null;
    $id = $routeParts[1] ?? null;
    $action = $routeParts[2] ?? null;

    if ($resource === 'events' && $id && $action === 'approve') {
        // PATCH /api/admin/events/:id/approve
        $stmt = $db->prepare('UPDATE events SET approval_status = "active" WHERE event_id = :id');
        $stmt->execute([':id' => $id]);

        if ($stmt->rowCount() > 0) {
            respond(['message' => 'Event approved successfully']);
        } else {
            respond(['error' => 'Event not found or already active'], 404);
        }
    }
}

if ($method === 'DELETE') {
    $resource = $routeParts[0] ?? null;
    $id = $routeParts[1] ?? null;

    if (!$id) {
        respond(['error' => 'ID required'], 400);
    }

    if ($resource === 'users') {
        // DELETE /api/admin/users/:id
        // Prevent deleting self
        if ($id == $user['sub']) {
            respond(['error' => 'Cannot delete your own account'], 400);
        }

        try {
            $db->beginTransaction();
            // Delete related registrations (and their payments) first
            $stmt = $db->prepare('DELETE p FROM payments p JOIN registrations r ON p.registration_id = r.registration_id WHERE r.user_id = :id');
            $stmt->execute([':id' => $id]);
            
            $stmt = $db->prepare('DELETE FROM registrations WHERE user_id = :id');
            $stmt->execute([':id' => $id]);
            
            // Delete events organized by this user
            // We might want to reassign them, but here we delete
            $stmt = $db->prepare('DELETE FROM events WHERE organizer_id = :id');
            $stmt->execute([':id' => $id]);

            $stmt = $db->prepare('DELETE FROM users WHERE user_id = :id');
            $stmt->execute([':id' => $id]);
            
            $db->commit();
            respond(['message' => 'User and all related data deleted successfully']);
        } catch (Exception $e) {
            $db->rollBack();
            respond(['error' => 'Failed to delete user: ' . $e->getMessage()], 500);
        }
    }

    if ($resource === 'events') {
        // DELETE /api/admin/events/:id
        try {
            $db->beginTransaction();
            
            // Delete payments related to this event
            $stmt = $db->prepare('DELETE p FROM payments p JOIN registrations r ON p.registration_id = r.registration_id WHERE r.event_id = :id');
            $stmt->execute([':id' => $id]);
            
            // Delete registrations
            $stmt = $db->prepare('DELETE FROM registrations WHERE event_id = :id');
            $stmt->execute([':id' => $id]);
            
            // Delete tickets
            $stmt = $db->prepare('DELETE FROM tickets WHERE event_id = :id');
            $stmt->execute([':id' => $id]);

            // Finally delete event
            $stmt = $db->prepare('DELETE FROM events WHERE event_id = :id');
            $stmt->execute([':id' => $id]);
            
            $db->commit();
            respond(['message' => 'Event and related data deleted successfully']);
        } catch (Exception $e) {
            $db->rollBack();
            respond(['error' => 'Failed to delete event: ' . $e->getMessage()], 500);
        }
    }
    
    if ($resource === 'bookings') {
        // DELETE /api/admin/bookings/:id (Cancel Booking)
        try {
            $db->beginTransaction();
            
            // Delete payment first
            $stmt = $db->prepare('DELETE FROM payments WHERE registration_id = :id');
            $stmt->execute([':id' => $id]);
            
            // Delete registration
            $stmt = $db->prepare('DELETE FROM registrations WHERE registration_id = :id');
            $stmt->execute([':id' => $id]);
            
            $db->commit();
            respond(['message' => 'Booking and related payment cancelled successfully']);
        } catch (Exception $e) {
            $db->rollBack();
            respond(['error' => 'Failed to cancel booking: ' . $e->getMessage()], 500);
        }
    }
}

// PATCH requests - Approve/Reject Event
if ($method === 'PATCH') {
    $resource = $routeParts[0] ?? null;
    $id = $routeParts[1] ?? null;
    $action = $routeParts[2] ?? null;

    if ($resource === 'events' && $id) {
        // Handle /api/admin/events/:id/approve
        if ($action === 'approve') {
            $stmt = $db->prepare('UPDATE events SET approval_status = :status WHERE event_id = :id');
            $stmt->execute([':status' => 'approved', ':id' => $id]);
            
            if ($stmt->rowCount() > 0) {
                respond(['message' => 'Event approved successfully', 'status' => 'approved']);
            } else {
                respond(['error' => 'Event not found'], 404);
            }
        }
        
        // Handle /api/admin/events/:id/status (for approve/reject)
        if ($action === 'status') {
            $input = json_decode(file_get_contents('php://input'), true);
            $newStatus = $input['status'] ?? null;
            
            if (!$newStatus || !in_array($newStatus, ['pending', 'approved', 'rejected'])) {
                respond(['error' => 'Invalid status. Must be pending, approved, or rejected'], 400);
            }
            
            $stmt = $db->prepare('UPDATE events SET approval_status = :status WHERE event_id = :id');
            $stmt->execute([':status' => $newStatus, ':id' => $id]);
            
            if ($stmt->rowCount() > 0) {
                respond(['message' => "Event status updated to $newStatus", 'status' => $newStatus]);
            } else {
                respond(['error' => 'Event not found'], 404);
            }
        }
    }
}

respond(['error' => 'Endpoint not found'], 404);
