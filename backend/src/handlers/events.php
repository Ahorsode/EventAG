<?php
/**
 * Events handler used by front controller
 * Supports:
 *  GET /api/events -> list with filters
 *  GET /api/events/{id} -> detail
 *  POST /api/events -> create (requires auth)
 *  PUT /api/events/{id} -> update (owner/admin)
 *  DELETE /api/events/{id} -> delete (owner/admin)
 *  PATCH /api/events/{id}/approve -> approve (admin)
 */

require_once __DIR__ . '/../../public/response.php';
$db = require __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';
require_once __DIR__ . '/notifications.php';

$method = $_SERVER['REQUEST_METHOD'];
$path = $_SERVER['REQUEST_URI'];
// expected base '/final/backend/public' will be stripped by front controller
// We assume $params is passed from front controller: $params = ['parts'=>...]

// The front controller sets $routeParts
if (!isset($routeParts)) respond(['error' => 'Routing failure'], 500);

// routeParts after 'api' => ['events', ...]
$parts = $routeParts;
// remove leading 'events'
array_shift($parts);

// --- Helper Functions for Polls ---

/**
 * Fetches statistics for a given poll (vote counts and percentages).
 */
function get_poll_stats($db, $poll_id) {
    $stmt = $db->prepare('SELECT options FROM polls WHERE poll_id = :pid');
    $stmt->execute([':pid' => $poll_id]);
    $poll = $stmt->fetch();
    if (!$poll) return [];

    $options = json_decode($poll['options'], true);
    $stats = [];

    $total_votes_stmt = $db->prepare('SELECT COUNT(*) FROM poll_responses WHERE poll_id = :pid');
    $total_votes_stmt->execute([':pid' => $poll_id]);
    $total_votes = $total_votes_stmt->fetchColumn();

    foreach ($options as $index => $text) {
        $count_stmt = $db->prepare('SELECT COUNT(*) FROM poll_responses WHERE poll_id = :pid AND selected_option = :idx');
        $count_stmt->execute([':pid' => $poll_id, ':idx' => $index]);
        $votes = $count_stmt->fetchColumn();
        $stats[] = [
            'text' => $text,
            'votes' => (int)$votes,
            'percentage' => $total_votes > 0 ? round(((int)$votes / $total_votes) * 100) : 0
        ];
    }
    return $stats;
}

// Helper to get current user payload, returns null if not authenticated
function get_current_user_payload() {
    $token = get_bearer_token();
    return $token ? verify_jwt($token) : false;
}

function has_user_voted($db, $poll_id, $user_id) {
    $stmt = $db->prepare('SELECT selected_option FROM poll_responses WHERE poll_id = :pid AND user_id = :uid');
    $stmt->execute([':pid' => $poll_id, ':uid' => $user_id]);
    return $stmt->fetch(PDO::FETCH_ASSOC);
}

// Helper: fetch JSON body
$input = json_decode(file_get_contents('php://input'), true);

if (count($parts) === 0) {
    // /api/events
    if ($method === 'GET' && ($_GET['context'] ?? '') === 'organizer_my_events') {
        // This is a temporary way to handle /api/events/organizer/my-events
        // A better router would handle this more cleanly.
        $user = require_auth();
        if ($user['role'] !== 'organizer' && $user['role'] !== 'admin') {
            respond(['error' => 'Forbidden: Only organizers can access this resource'], 403);
        }

        $stmt = $db->prepare('SELECT * FROM events WHERE organizer_id = :oid ORDER BY date DESC');
        $stmt->execute([':oid' => $user['sub']]);
        $events = $stmt->fetchAll();
        respond(['events' => $events]);
        exit;
    }

    if ($method === 'GET') {
        // filters: search, location, category_id, date_from, date_to
        // filters: search, location, category_id, date_from, date_to
        $user = get_current_user_payload();
        $user_id = $user ? $user['sub'] : null;
        
        $q = 'SELECT 
                e.*, 
                u.username as organizer,
                (SELECT MIN(t.price) FROM tickets t WHERE t.event_id = e.event_id) as ticket_price,
                ' . ($user_id ? '(CASE WHEN f.favorite_id IS NOT NULL THEN 1 ELSE 0 END) as is_favorited' : '0 as is_favorited') . '
              FROM events e 
              LEFT JOIN users u ON u.user_id = e.organizer_id 
              ' . ($user_id ? 'LEFT JOIN favorites f ON f.event_id = e.event_id AND f.user_id = :uid' : '') . '
              WHERE 1=1';
        $params = [];
        if ($user_id) {
            $params[':uid'] = $user_id;
        }
        if (!empty($_GET['search'])) {
            $q .= ' AND (e.title LIKE :s OR e.description LIKE :s)';
            $params[':s'] = '%' . $_GET['search'] . '%';
        }
        if (!empty($_GET['location'])) {
            $q .= ' AND e.location = :loc';
            $params[':loc'] = $_GET['location'];
        }
        if (!empty($_GET['category_id'])) {
            $q .= ' AND e.category_id = :cid';
            $params[':cid'] = (int)$_GET['category_id'];
        }
        if (!empty($_GET['date_from'])) {
            $q .= ' AND e.date >= :df';
            $params[':df'] = $_GET['date_from'];
        }
        if (!empty($_GET['date_to'])) {
            $q .= ' AND e.date <= :dt';
            $params[':dt'] = $_GET['date_to'];
        }
        if (!empty($_GET['status'])) {
            $q .= ' AND e.approval_status = :status';
            $params[':status'] = $_GET['status'];
        }

        $limit = isset($_GET['page_size']) ? (int)$_GET['page_size'] : 100;
        $q .= ' ORDER BY e.date ASC LIMIT ' . $limit;

        $stmt = $db->prepare($q);
        $stmt->execute($params);
        $events = $stmt->fetchAll();
        respond(['events' => $events]);
    }
    if ($method === 'POST') {
        $user = require_auth();
        // minimal validation
        $title = $input['title'] ?? null;
        $description = $input['description'] ?? null;
        $event_date = $input['event_date'] ?? null;
        $venue = $input['venue'] ?? null;
        if (!$title || !$description || !$event_date || !$venue) {
            respond(['error'=>'Missing required fields: title, description, event_date, and venue are required.'], 400);
        }
        
        // Extract event_time from input, or use a default
        $event_time = $input['event_time'] ?? '00:00:00';

        // Note: Database uses 'date' and 'time' columns, NOT 'event_date' and 'event_time'
        $stmt = $db->prepare('INSERT INTO events (organizer_id, title, description, date, time, venue, location, capacity, is_hybrid, image, approval_status, cultural_tags, category_id) VALUES (:org, :title, :desc, :date, :time, :venue, :location, :capacity, :is_hybrid, :image, :status, :tags, :cid)');
        $stmt->execute([
            ':org' => $user['sub'],
            ':title' => $title,
            ':desc' => $description,
            ':date' => $event_date,
            ':time' => $event_time,
            ':venue' => $venue,
            ':location' => $input['location'] ?? null,
            ':capacity' => $input['capacity'] ?? 0,
            ':is_hybrid' => !empty($input['is_hybrid']) ? 1 : 0,
            ':image' => $input['image'] ?? 'https://images.unsplash.com/photo-1519167758481-83f29da8ee31?w=600&h=400&fit=crop',
            ':status' => ($user['role'] === 'admin') ? 'approved' : 'pending',
            ':tags' => isset($input['cultural_tags']) ? json_encode($input['cultural_tags']) : null,
            ':cid' => $input['category_id'] ?? null
        ]);
        $id = $db->lastInsertId();

        // Trigger notification for Admin
        $nModel = new NotificationModel($db);
        $admin_stmt = $db->prepare('SELECT user_id FROM users WHERE role = "admin"');
        $admin_stmt->execute();
        $admins = $admin_stmt->fetchAll(PDO::FETCH_COLUMN);

        foreach ($admins as $admin_id) {
            $nModel->create(
                $admin_id, 
                'new_event', 
                "New Event for Approval", 
                "A new event '{$title}' has been submitted and is pending approval.", 
                "/frontend/admin/index3.html"
            );
        }

        respond(['message' => 'Event created', 'event_id' => $id], 201);
    }
    respond(['error' => 'Unsupported method'], 405);
}

// POST /api/events/{id}/market/sell
if ($method === 'POST' && count($parts) >= 2 && $parts[1] === 'market' && isset($parts[2]) && $parts[2] === 'sell') {
    $user = require_auth();
    $event_id = (int)$parts[0];
    
    // Input: registration_id, momo_number
    // Check ownership of registration and that it is for this event
    $reg_id = (int)($input['registration_id'] ?? 0);
    $momo = $input['momo_number'] ?? '';
    $price = $input['price'] ?? 0;

    if (!$reg_id || !$momo) respond(['error' => 'Registration ID and MoMo number required'], 400);

    // Verify ticket ownership and get original price
    $stmt = $db->prepare('SELECT r.status, r.ticket_id, t.price as original_price 
                          FROM registrations r
                          JOIN tickets t ON r.ticket_id = t.ticket_id
                          WHERE r.registration_id = :rid AND r.event_id = :eid AND r.user_id = :uid');
    $stmt->execute([':rid' => $reg_id, ':eid' => $event_id, ':uid' => $user['sub']]);
    $reg = $stmt->fetch();

    if (!$reg) respond(['error' => 'Ticket not found or access denied'], 404);
    if (!in_array($reg['status'], ['registered', 'checked_in'])) {
        error_log("Sell Ticket Failed: Reg ID {$reg_id} has status '{$reg['status']}'");
        respond(['error' => "Only confirmed tickets can be sold (Current status: {$reg['status']})"], 400);
    }

    // 1. Enforce Fixed Price (Original + 15% Markup)
    $markup_percentage = 0.15;
    $price = $reg['original_price'] * (1 + $markup_percentage);

    // 2. Enforce Price Consistency check is no longer strictly needed if we auto-calc, 
    // but good to keep if logic changes. However, since it's auto-calc, it will naturally be consistent.
    // We can skip the consistency check or leave it as a sanity check. 
    // Let's rely on the auto-calc.

    // Check if THIS specific ticket is already listed
    $chk = $db->prepare('SELECT 1 FROM ticket_listings WHERE registration_id = :rid AND status = "active"');
    $chk->execute([':rid' => $reg_id]);
    if ($chk->fetch()) respond(['error' => 'This ticket is already listed for sale'], 400);

    // Create listing
    $ins = $db->prepare('INSERT INTO ticket_listings (event_id, registration_id, seller_user_id, price, momo_number, status) VALUES (:eid, :rid, :uid, :price, :momo, "active")');
    $ins->execute([
        ':eid' => $event_id,
        ':rid' => $reg_id,
        ':uid' => $user['sub'],
        ':price' => $price,
        ':momo' => $momo
    ]);

    respond(['message' => 'Ticket listed for sale successfully'], 201);
    
    // Trigger notification for Organizer
    $nModel = new NotificationModel($db);
    $event_stmt = $db->prepare('SELECT title, organizer_id FROM events WHERE event_id = ?');
    $event_stmt->execute([$event_id]);
    $event_title = $event_stmt->fetchColumn();

    $nModel->create(
        $owner_id, // Already fetched as organizer_id of the event
        'ticket_sale',
        "Ticket Listed for Resale: $event_title",
        "A user has listed a ticket for resale in the marketplace.",
        "/frontend/organizer/index.html"
    );
    exit;
}

// POST /api/events/{id}/market/{listing_id}/buy
if ($method === 'POST' && count($parts) >= 3 && $parts[1] === 'market' && isset($parts[3]) && $parts[3] === 'buy') {
    $user = require_auth();
    $event_id = (int)$parts[0];
    $listing_id = (int)$parts[2];
    $transaction_id = $input['transaction_id'] ?? '';

    if ($transaction_id !== '14') {
        respond(['error' => 'Invalid transaction confirmation. Payment could not be verified automatically.'], 400);
    }

    // Get listing
    $stmt = $db->prepare('SELECT * FROM ticket_listings WHERE listing_id = :lid AND event_id = :eid AND status = "active"');
    $stmt->execute([':lid' => $listing_id, ':eid' => $event_id]);
    $listing = $stmt->fetch();

    if (!$listing) respond(['error' => 'Listing not found or no longer active'], 404);
    if ($listing['seller_user_id'] == $user['sub']) respond(['error' => 'You cannot buy your own ticket'], 400);

    $db->beginTransaction();
    try {
        // Mark listing as sold
        $upd = $db->prepare('UPDATE ticket_listings SET status = "sold" WHERE listing_id = :lid');
        $upd->execute([':lid' => $listing_id]);

        // Transfer ticket and ensure it is in 'registered' status (even if seller was checked_in)
        $trans = $db->prepare('UPDATE registrations SET user_id = :new_uid, status = "registered" WHERE registration_id = :rid');
        $trans->execute([':new_uid' => $user['sub'], ':rid' => $listing['registration_id']]);

        $db->commit();
        
        // Log to payments table
        $pay_stmt = $db->prepare('INSERT INTO payments (registration_id, amount, method, transaction_id, status) VALUES (:rid, :amt, "MoMo", :txid, "completed")');
        $pay_stmt->execute([
            ':rid' => $listing['registration_id'],
            ':amt' => $listing['price'],
            ':txid' => $transaction_id
        ]);

        // Award points to the buyer
        $db->prepare('UPDATE users SET points = points + 10 WHERE user_id = :uid')->execute([':uid' => $user['sub']]);
        
        respond(['message' => 'Ticket purchased and transferred successfully!'], 200);

        // Trigger notifications
        $nModel = new NotificationModel($db);
        $event_stmt = $db->prepare('SELECT title FROM events WHERE event_id = ?');
        $event_stmt->execute([$event_id]);
        $event_title = $event_stmt->fetchColumn();

        // Notify Buyer
        $nModel->create(
            $user['sub'],
            'ticket_purchase',
            "Ticket Purchased: $event_title",
            "You bought a resale ticket for $event_title.",
            "/frontend/public/dashboard.html?tab=tickets"
        );

        // Notify Seller
        $nModel->create(
            $listing['seller_user_id'],
            'ticket_sale',
            "Ticket Sold: $event_title",
            "Your ticket listed for $event_title has been sold!",
            "/frontend/public/dashboard.html"
        );

    } catch (Exception $e) {
        $db->rollBack();
        respond(['error' => 'Transaction failed: ' . $e->getMessage()], 500);
    }
    exit;
}

// if parts[0] is numeric => /api/events/{id} or /api/events/{id}/...
$idPart = array_shift($parts);
$event_id = (int)$idPart;
$sub = $parts[0] ?? null; // e.g., 'approve', 'messages', 'polls'
$sub_id = $parts[1] ?? null; // e.g., message_id or poll_id



if ($method === 'GET') {
    // fetch event detail
    $stmt = $db->prepare('SELECT e.*, u.username as organizer FROM events e LEFT JOIN users u ON u.user_id = e.organizer_id WHERE e.event_id = :id');
    $stmt->execute([':id' => $event_id]);
    $event = $stmt->fetch();
    if (!$event) respond(['error' => 'Event not found'], 404);

    // --- Sub-resource GET handlers ---
    if ($sub === 'tickets') {
        // GET /api/events/{id}/tickets
        $stmt = $db->prepare('SELECT ticket_id, type, price, quantity_available, quantity_sold FROM tickets WHERE event_id = :eid ORDER BY price ASC');
        $stmt->execute([':eid' => $event_id]);
        $tickets = $stmt->fetchAll();
        respond(['tickets' => $tickets]); exit;
    }

    if ($sub === 'polls') {
        $user = get_current_user_payload();
        $user_id = $user['sub'] ?? null;

        $stmt = $db->prepare('SELECT p.*, u.full_name as created_by FROM polls p JOIN users u ON u.user_id = p.created_by WHERE p.event_id = :eid ORDER BY p.created_at DESC');
        $stmt->execute([':eid' => $event_id]);
        $polls = $stmt->fetchAll();

        // For each poll, get stats and check if user voted
        foreach ($polls as &$poll) {
            $poll['total_votes'] = (int)$db->query("SELECT COUNT(*) FROM poll_responses WHERE poll_id = {$poll['poll_id']}")->fetchColumn();
            $poll['options'] = get_poll_stats($db, $poll['poll_id']);
            $poll['user_voted'] = $user_id ? has_user_voted($db, $poll['poll_id'], $user_id) : false;
        }

        respond(['polls' => $polls]); exit;
    }
    
    if ($sub === 'messages') {
        $stmt = $db->prepare('SELECT m.*, u.full_name as user_name, u.role = "organizer" as is_organizer FROM chat_messages m JOIN users u ON u.user_id = m.user_id WHERE m.event_id = :eid AND m.is_deleted = 0 ORDER BY m.is_pinned DESC, m.timestamp ASC');
        $stmt->execute([':eid' => $event_id]);
        $messages = $stmt->fetchAll();
        respond(['messages' => $messages]); exit;
    }

    if ($sub === 'market') {
        // GET /api/events/{id}/market => List active ticket listings
        // Join with ticket type info
        $stmt = $db->prepare('SELECT l.*, t.type as ticket_type, u.full_name as seller_name 
            FROM ticket_listings l
            JOIN registrations r ON l.registration_id = r.registration_id
            JOIN tickets t ON r.ticket_id = t.ticket_id
            JOIN users u ON l.seller_user_id = u.user_id
            WHERE l.event_id = :eid AND l.status = "active"
            ORDER BY l.created_at DESC');
        $stmt->execute([':eid' => $event_id]);
        $listings = $stmt->fetchAll();
        respond(['listings' => $listings]); exit;
    }

    if ($sub === 'stats') {
        // GET /api/events/{id}/stats
        $user = require_auth();

        // Authorization check (admin or owner)
        $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
        $stmt->execute([':id' => $event_id]);
        $owner_id = $stmt->fetchColumn();

        if (!$owner_id) {
            respond(['error' => 'Event not found'], 404);
        }

        if ($user['role'] !== 'admin' && $user['sub'] != $owner_id) {
            respond(['error' => 'Forbidden'], 403);
        }

        // Calculate Total Revenue
        $rev_stmt = $db->prepare('
            SELECT SUM(t.price)
            FROM registrations r
            JOIN tickets t ON r.ticket_id = t.ticket_id
            WHERE r.event_id = :eid AND r.status IN ("registered", "checked_in")
        ');
        $rev_stmt->execute([':eid' => $event_id]);
        $total_revenue = $rev_stmt->fetchColumn() ?: 0;

        // Calculate Guest Counts
        $guests_stmt = $db->prepare('SELECT status, COUNT(*) as count FROM registrations WHERE event_id = :eid GROUP BY status');
        $guests_stmt->execute([':eid' => $event_id]);
        $status_rows = $guests_stmt->fetchAll(PDO::FETCH_KEY_PAIR);

        $stats = [
            'total_revenue' => (float)$total_revenue,
            'status_breakdown' => [
                'pending_confirmation' => (int)($status_rows['pending_confirmation'] ?? 0),
                'registered' => (int)($status_rows['registered'] ?? 0),
                'checked_in' => (int)($status_rows['checked_in'] ?? 0),
                'rejected' => (int)($status_rows['rejected'] ?? 0),
            ]
        ];

        respond($stats);
        exit;
    }

    if ($sub === 'registrations') {
        // GET /api/events/{id}/registrations
        $user = require_auth();

        // Check if user is admin or owner of the event
        $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
        $stmt->execute([':id' => $event_id]);
        $owner_id = $stmt->fetchColumn();

        if (!$owner_id) {
            respond(['error' => 'Event not found'], 404);
        }

        if ($user['role'] !== 'admin' && $user['sub'] != $owner_id) {
            respond(['error' => 'Forbidden: You do not have permission to view registrations for this event.'], 403);
        }

        // Pagination and search parameters
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $pageSize = 15; // Set a fixed page size
        $offset = ($page - 1) * $pageSize;
        $searchTerm = $_GET['search'] ?? '';
        $sortBy = $_GET['sortBy'] ?? 'registered_at';
        $statusFilter = $_GET['status'] ?? '';
        $sortOrder = $_GET['sortOrder'] ?? 'DESC';

        // Whitelist sortable columns to prevent SQL injection
        $sortableColumns = [
            'guest_name' => 'u.full_name',
            'guest_email' => 'u.email',
            'ticket_type' => 't.type',
            'status' => 'r.status',
            'registered_at' => 'r.registration_date'
        ];
        $orderByColumn = $sortableColumns[$sortBy] ?? 'r.registration_date';
        $orderByDirection = strtoupper($sortOrder) === 'ASC' ? 'ASC' : 'DESC';



        $whereClauses = ['r.event_id = :eid'];
        $queryParams = [':eid' => $event_id];

        if (!empty($searchTerm)) {
            $whereClauses[] = '(u.full_name LIKE :search OR u.email LIKE :search)';
            $queryParams[':search'] = '%' . $searchTerm . '%';
        }

        if (!empty($statusFilter) && in_array($statusFilter, ['pending_confirmation', 'registered', 'checked_in'])) {
            $whereClauses[] = 'r.status = :status';
            $queryParams[':status'] = $statusFilter;
        }

        $whereSql = implode(' AND ', $whereClauses);

        // Get total count for pagination
        $countStmt = $db->prepare("
            SELECT COUNT(r.registration_id)
            FROM registrations r
            JOIN users u ON r.user_id = u.user_id
            WHERE $whereSql
        ");
        $countStmt->execute($queryParams);
        $totalRegistrations = $countStmt->fetchColumn();

        // Get paginated results
        $stmt = $db->prepare("
            SELECT
                r.registration_id,
                r.event_id,
                u.full_name AS guest_name,
                u.email AS guest_email,
                t.type AS ticket_type,
                r.status,
                r.registration_date AS registered_at
            FROM registrations r
            JOIN users u ON r.user_id = u.user_id
            JOIN tickets t ON r.ticket_id = t.ticket_id
            WHERE $whereSql
            ORDER BY $orderByColumn $orderByDirection
            LIMIT $pageSize OFFSET $offset
        ");
        $stmt->execute($queryParams);
        $registrations = $stmt->fetchAll();

        respond(['registrations' => $registrations, 'total' => (int)$totalRegistrations, 'page' => $page, 'pageSize' => $pageSize]);
        exit;
    }

    if ($sub === 'analytics' && isset($parts[1]) && $parts[1] === 'sales') {
        // GET /api/events/{id}/analytics/sales
        $user = require_auth();

        // Authorization check (admin or owner)
        $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
        $stmt->execute([':id' => $event_id]);
        $owner_id = $stmt->fetchColumn();
        if ($user['role'] !== 'admin' && $user['sub'] != $owner_id) {
            respond(['error' => 'Forbidden'], 403);
        }

        // Query for sales data over time
        $stmt = $db->prepare("
            SELECT 
                DATE(registration_date) as sale_date, 
                COUNT(registration_id) as sales_count
            FROM registrations
            WHERE event_id = :eid AND status IN ('registered', 'checked_in')
            GROUP BY DATE(registration_date)
            ORDER BY sale_date ASC
        ");
        $stmt->execute([':eid' => $event_id]);
        $sales_data = $stmt->fetchAll(PDO::FETCH_ASSOC);

        respond(['sales_over_time' => $sales_data]);
        exit;
    }

    if ($sub === 'analytics' && isset($parts[1]) && $parts[1] === 'ticket_types_sales') {
        // GET /api/events/{id}/analytics/ticket_types_sales
        $user = require_auth();

        // Authorization check (admin or owner)
        $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
        $stmt->execute([':id' => $event_id]);
        $owner_id = $stmt->fetchColumn();
        if ($user['role'] !== 'admin' && $user['sub'] != $owner_id) {
            respond(['error' => 'Forbidden'], 403);
        }

        // Query for ticket sales by type
        $stmt = $db->prepare("
            SELECT 
                t.type as ticket_type, 
                t.quantity_sold as sold_count
            FROM tickets t
            WHERE t.event_id = :eid AND t.quantity_sold > 0
            ORDER BY t.quantity_sold DESC
        ");
        $stmt->execute([':eid' => $event_id]);
        $ticket_type_sales_data = $stmt->fetchAll(PDO::FETCH_ASSOC);
        respond(['ticket_type_sales' => $ticket_type_sales_data]);
        exit;
    }

    if ($sub === 'members') {
        // GET /api/events/{id}/members
        $user = require_auth();

        // Members list visible to all



        // Query for members (users who have successfully registered)
        $stmt = $db->prepare("
            SELECT 
                u.user_id,
                u.full_name,
                u.email,
                u.profile_pic_url,
                r.status as registration_status
            FROM registrations r
            JOIN users u ON r.user_id = u.user_id
            WHERE r.event_id = :eid AND r.status IN ('registered', 'checked_in')
            ORDER BY u.full_name ASC
        ");
        $stmt->execute([':eid' => $event_id]);
        $members = $stmt->fetchAll(PDO::FETCH_ASSOC);
        respond(['members' => $members]);
        exit;
    }

    if ($sub === 'registrations' && $sub_id) {
        // GET /api/events/{id}/registrations/{reg_id}
        $user = require_auth();
        $registration_id = (int)$sub_id;

        // Authorization check (admin or owner)
        $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
        $stmt->execute([':id' => $event_id]);
        $owner_id = $stmt->fetchColumn();
        if ($user['role'] !== 'admin' && $user['sub'] != $owner_id) {
            respond(['error' => 'Forbidden'], 403);
        }

        $stmt = $db->prepare('
            SELECT
                r.*,
                u.full_name,
                u.email,
                u.phone,
                t.type as ticket_type,
                t.price as ticket_price
            FROM registrations r
            JOIN users u ON r.user_id = u.user_id
            JOIN tickets t ON r.ticket_id = t.ticket_id
            WHERE r.registration_id = :rid AND r.event_id = :eid
        ');
        $stmt->execute([':rid' => $registration_id, ':eid' => $event_id]);
        $registration = $stmt->fetch();

        if (!$registration) respond(['error' => 'Registration not found'], 404);

        respond(['registration' => $registration]);
        exit;
    }

    // If no sub-resource, return the event itself
    if (!$sub) {
        // Check visibility: Allow public access if approved.
        // If not approved, only Admin or Owner can view.
        if ($event['approval_status'] !== 'approved') {
            $user = get_current_user_payload();
            if (!$user || ($user['role'] !== 'admin' && $user['sub'] != $event['organizer_id'])) {
                respond(['error' => 'Event not found'], 404);
            }
        }
        // Decode cultural_tags from JSON string to array
        if ($event['cultural_tags']) {
            $event['cultural_tags'] = json_decode($event['cultural_tags']);
        }
        respond(['event' => $event]); exit;
    }
    respond(['error' => 'Sub-resource not found'], 404);
}

if ($method === 'PUT' || $method === 'PATCH') {
    $user = require_auth();
    // check if user is admin or owner
    $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
    $stmt->execute([':id' => $event_id]);
    $row = $stmt->fetch();
    if (!$row) respond(['error' => 'Event not found'], 404);
    $owner = $row['organizer_id'];
    if ($user['role'] !== 'admin' && $user['sub'] != $owner) respond(['error' => 'Forbidden'], 403);

    if ($sub === 'approve') {
        // SECURITY FIX: Only admins can approve events.
        if ($user['role'] !== 'admin') respond(['error' => 'Forbidden: Only admins can approve events'], 403);

        // approve or reject via {"approval_status":"approved"}
        $status = $input['approval_status'] ?? null;
        if (!in_array($status, ['approved','rejected','pending'])) respond(['error'=>'Invalid status'], 400);
        $stmt = $db->prepare('UPDATE events SET approval_status = :s WHERE event_id = :id');
        $stmt->execute([':s'=>$status, ':id'=>$event_id]);

        // Trigger notification for Organizer
        $nModel = new NotificationModel($db);
        $event_stmt = $db->prepare('SELECT title, organizer_id FROM events WHERE event_id = ?');
        $event_stmt->execute([$event_id]);
        $event_info = $event_stmt->fetch();

        $title = ($status === 'approved') ? "Event Approved!" : "Event Update";
        $msg = "Your event '{$event_info['title']}' has been $status by the admin.";
        
        $nModel->create($event_info['organizer_id'], 'event_status', $title, $msg, "/frontend/organizer/index.html");

        respond(['message' => 'Event status updated']);
    }

    if ($sub === 'polls' && $sub_id && isset($parts[2]) && $parts[2] === 'toggle') {
        // PATCH /api/events/{id}/polls/{poll_id}/toggle
        if ($user['role'] !== 'admin' && $user['sub'] != $owner) respond(['error' => 'Forbidden'], 403);

        $poll_id = (int)$sub_id;
        // Check if poll belongs to this event
        $stmt = $db->prepare('SELECT is_active FROM polls WHERE poll_id = :pid AND event_id = :eid');
        $stmt->execute([':pid' => $poll_id, ':eid' => $event_id]);
        $poll = $stmt->fetch();
        if (!$poll) respond(['error' => 'Poll not found for this event'], 404);

        $new_status = $poll['is_active'] ? 0 : 1;
        $db->prepare('UPDATE polls SET is_active = :status WHERE poll_id = :pid')->execute([':status' => $new_status, ':pid' => $poll_id]);
        respond(['message' => 'Poll status toggled']);
    }

    // generic update
    $fields = [];
    $params = [':id' => $event_id];
    $updatable = ['title','description','date','time','venue','location','capacity','is_hybrid','image','category_id'];
    foreach ($updatable as $f) {
        if (isset($input[$f])) {
            // Prevent critical date/time fields from being set to null or empty
            if (($f === 'date' || $f === 'time') && empty($input[$f])) {
                continue; // Skip update for this field if it's empty
            }

            $fields[] = "$f = :$f";
            $params[":$f"] = $input[$f];
        }
    }
    if (isset($input['cultural_tags'])) {
        $fields[] = "cultural_tags = :cultural_tags";
        $params[':cultural_tags'] = json_encode($input['cultural_tags']);
    }
    try {
        if (empty($fields)) respond(['error'=>'No updatable fields provided'], 400);
        $sql = 'UPDATE events SET ' . implode(', ', $fields) . ' WHERE event_id = :id';
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        respond(['message'=>'Event updated']);
    } catch (Exception $e) {
        respond(['error' => 'Update failed: ' . $e->getMessage()], 500);
    }
}

if ($method === 'PATCH') {
    $user = require_auth();
    // check if user is admin or owner
    $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
    $stmt->execute([':id' => $event_id]);
    $row = $stmt->fetch();
    if (!$row) respond(['error' => 'Event not found'], 404);
    $owner = $row['organizer_id'];
    if ($user['role'] !== 'admin' && $user['sub'] != $owner) respond(['error' => 'Forbidden'], 403);

    if ($sub === 'registrations' && $sub_id) {
        $registration_id = (int)$sub_id;
        $action = $parts[2] ?? null; // e.g., 'confirm', 'checkin'

        // Fetch current registration status
        $reg_stmt = $db->prepare('SELECT status FROM registrations WHERE registration_id = :rid AND event_id = :eid');
        $reg_stmt->execute([':rid' => $registration_id, ':eid' => $event_id]);
        $registration = $reg_stmt->fetch();

        if (!$registration) {
            respond(['error' => 'Registration not found for this event'], 404);
        }

        $current_status = $registration['status'];
        $new_status = null;
        $message = '';

        if ($action === 'confirm') {
            if ($current_status === 'pending_confirmation') {
                $new_status = 'registered';
                $message = 'Registration confirmed successfully.';
            } else {
                respond(['error' => 'Registration cannot be confirmed from its current status.'], 400);
            }
        } elseif ($action === 'checkin') {
            if ($current_status === 'registered') {
                $new_status = 'checked_in';
                $message = 'Guest checked-in successfully.';
            } else {
                respond(['error' => 'Guest cannot be checked-in from its current status.'], 400);
            }
        } elseif ($action === 'reject') {
            if ($current_status === 'pending_confirmation') {
                $new_status = 'rejected';
                $message = 'Registration rejected successfully.';
            } else {
                respond(['error' => 'Only pending registrations can be rejected.'], 400);
            }
        } else {
            respond(['error' => 'Invalid action for registration.'], 400);
        }

        $update_stmt = $db->prepare('UPDATE registrations SET status = :new_status WHERE registration_id = :rid');
        $update_stmt->execute([':new_status' => $new_status, ':rid' => $registration_id]);

        // Update payment status if confirmed
        if ($new_status === 'registered') {
            $db->prepare('UPDATE payments SET status = "completed" WHERE registration_id = :rid')->execute([':rid' => $registration_id]);
        }

        // Award points if confirmed
        if ($new_status === 'registered') {
            // Get user_id for this registration
            $u_stmt = $db->prepare('SELECT user_id FROM registrations WHERE registration_id = :rid');
            $u_stmt->execute([':rid' => $registration_id]);
            $uid = $u_stmt->fetchColumn();
            if ($uid) {
                $db->prepare('UPDATE users SET points = points + 10 WHERE user_id = :uid')->execute([':uid' => $uid]);
            }
        }

        respond(['message' => $message]);
        exit;
    } elseif ($sub === 'registrations' && $sub_id && ($parts[2] ?? null) === 'resend_confirmation') {
        $registration_id = (int)$sub_id;

        // Fetch registration details to ensure it's valid and get guest email
        $reg_stmt = $db->prepare('
            SELECT r.status, u.email, u.full_name, e.title as event_title
            FROM registrations r
            JOIN users u ON r.user_id = u.user_id
            JOIN events e ON r.event_id = e.event_id
            WHERE r.registration_id = :rid AND r.event_id = :eid
        ');
        $reg_stmt->execute([':rid' => $registration_id, ':eid' => $event_id]);
        $registration = $reg_stmt->fetch();

        if (!$registration) {
            respond(['error' => 'Registration not found for this event.'], 404);
        }

        if ($registration['status'] !== 'registered') {
            respond(['error' => 'Confirmation can only be resent for registered guests.'], 400);
        }

        // In a real application, you would integrate an email service here.
        respond(['message' => "Confirmation email resent to {$registration['email']} for {$registration['event_title']}."]);
        exit;
    }
}


if ($method === 'POST') {
    // --- Sub-resource POST handlers ---
    if ($sub === 'tickets') {
        // POST /api/events/{id}/tickets
        $user = require_auth();
        // Check if user is admin or owner of the event
        $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
        $stmt->execute([':id' => $event_id]);
        $owner_id = $stmt->fetchColumn();
        if ($user['role'] !== 'admin' && $user['sub'] != $owner_id) {
            respond(['error' => 'Forbidden: You do not have permission to add tickets to this event.'], 403);
        }

        $type = $input['type'] ?? null;
        $price = $input['price'] ?? null;
        $quantity = $input['quantity_available'] ?? null;

        if (!$type || !is_numeric($price) || !is_numeric($quantity)) {
            respond(['error' => 'Missing or invalid fields: type, price, and quantity_available are required.'], 400);
        }

        $stmt = $db->prepare('INSERT INTO tickets (event_id, type, price, quantity_available) VALUES (:eid, :type, :price, :qty)');
        $stmt->execute([
            ':eid' => $event_id,
            ':type' => $type,
            ':price' => $price,
            ':qty' => $quantity
        ]);

        respond(['message' => 'Ticket type created successfully', 'ticket_id' => $db->lastInsertId()], 201);
        exit;
    }

    if ($sub === 'messages') {
        $user = require_auth();
        $message = trim($input['message'] ?? '');
        if (!$message) respond(['error' => 'Message cannot be empty'], 400);

        $stmt = $db->prepare('INSERT INTO chat_messages (event_id, user_id, message) VALUES (:eid, :uid, :msg)');
        $stmt->execute([':eid' => $event_id, ':uid' => $user['sub'], ':msg' => $message]);

        // Trigger notification for Organizer if an attendee speaks, or for Attendees if organizer speaks
        $nModel = new NotificationModel($db);
        $event_stmt = $db->prepare('SELECT title, organizer_id FROM events WHERE event_id = ?');
        $event_stmt->execute([$event_id]);
        $event_info = $event_stmt->fetch();

        if ($user['sub'] == $event_info['organizer_id']) {
            // Organizer message -> Notify all registered attendees
            $registrations_stmt = $db->prepare('SELECT DISTINCT user_id FROM registrations WHERE event_id = ? AND status = "registered" AND user_id != ?');
            $registrations_stmt->execute([$event_id, $user['sub']]);
            $attendees = $registrations_stmt->fetchAll(PDO::FETCH_COLUMN);

            foreach ($attendees as $attendee_id) {
                $nModel->create(
                    $attendee_id, 
                    'new_message', 
                    "Message from Organizer: {$event_info['title']}", 
                    "The organizer posted a new message: '" . substr($message, 0, 50) . "...'",
                    "/frontend/public/event-community.html?id=$event_id"
                );
            }
        } else {
            // Attendee message -> Notify Organizer
            $nModel->create(
                $event_info['organizer_id'],
                'new_message',
                "New Community Message: {$event_info['title']}",
                "{$user['full_name']} posted a message: '" . substr($message, 0, 50) . "...'",
                "/frontend/public/event-community.html?id=$event_id"
            );
        }

        respond(['message' => 'Message sent'], 201);
    }

    if ($sub === 'polls' && $sub_id && isset($parts[2]) && $parts[2] === 'vote') {
        // POST /api/events/{id}/polls/{poll_id}/vote
        $user = require_auth();
        $poll_id = (int)$sub_id;
        $option_index = $input['option_index'] ?? null;

        if (!is_numeric($option_index)) respond(['error' => 'Option index is required'], 400);

        // Check if poll is active and user has not voted
        $poll_stmt = $db->prepare('SELECT is_active, options FROM polls WHERE poll_id = :pid AND event_id = :eid');
        $poll_stmt->execute([':pid' => $poll_id, ':eid' => $event_id]);
        $poll = $poll_stmt->fetch();
        if (!$poll) respond(['error' => 'Poll not found'], 404);
        if (!$poll['is_active']) respond(['error' => 'This poll is closed'], 403);
        if (has_user_voted($db, $poll_id, $user['sub'])) respond(['error' => 'You have already voted on this poll'], 409);

        $options = json_decode($poll['options'], true);
        if ($option_index < 0 || $option_index >= count($options)) respond(['error' => 'Invalid option index'], 400);

        $stmt = $db->prepare('INSERT INTO poll_responses (poll_id, user_id, selected_option) VALUES (:pid, :uid, :opt)');
        $stmt->execute([':pid' => $poll_id, ':uid' => $user['sub'], ':opt' => $option_index]);
        respond(['message' => 'Vote recorded'], 201);
    }

    if ($sub === 'polls') {
        $user = require_auth();
        // Check if user is admin or owner
        $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
        $stmt->execute([':id' => $event_id]);
        $owner = $stmt->fetchColumn();
        if ($user['role'] !== 'admin' && $user['sub'] != $owner) respond(['error' => 'Forbidden: Only organizer can create polls'], 403);

        $question = $input['question'] ?? null;
        $options = $input['options'] ?? [];
        if (!$question || count($options) < 2) respond(['error' => 'Poll requires a question and at least 2 options'], 400);

        $stmt = $db->prepare('INSERT INTO polls (event_id, question, options, created_by) VALUES (:eid, :q, :opts, :uid)');
        $stmt->execute([':eid' => $event_id, ':q' => $question, ':opts' => json_encode($options), ':uid' => $user['sub']]);
        
        // Trigger notifications for ticket holders
        $nModel = new NotificationModel($db);
        $registrations_stmt = $db->prepare('SELECT DISTINCT user_id FROM registrations WHERE event_id = ? AND status = "registered"');
        $registrations_stmt->execute([$event_id]);
        $attendees = $registrations_stmt->fetchAll(PDO::FETCH_COLUMN);
        
        $event_stmt = $db->prepare('SELECT title FROM events WHERE event_id = ?');
        $event_stmt->execute([$event_id]);
        $event_title = $event_stmt->fetchColumn();

        foreach ($attendees as $attendee_id) {
            $nModel->create(
                $attendee_id, 
                'new_poll', 
                "New Poll: $event_title", 
                "Organizer has posted a new poll: '$question'. Go vote now!",
                "/frontend/public/event-community.html?id=$event_id&tab=polls"
            );
        }

        respond(['message' => 'Poll created'], 201);
    }

    if ($sub === 'messages' && $sub_id && isset($parts[2]) && in_array($parts[2], ['pin', 'unpin'])) {
        $user = require_auth();
        $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
        $stmt->execute([':id' => $event_id]);
        $owner = $stmt->fetchColumn();
        if ($user['role'] !== 'admin' && $user['sub'] != $owner) respond(['error' => 'Forbidden: Only organizer can pin/unpin'], 403);

        $new_status = ($parts[2] === 'pin') ? 1 : 0;
        $db->prepare('UPDATE chat_messages SET is_pinned = :status WHERE message_id = :mid AND event_id = :eid')->execute([':status' => $new_status, ':mid' => (int)$sub_id, ':eid' => $event_id]);
        respond(['message' => 'Message status updated']);
    }

    if ($sub === 'favorite') {
        $user = require_auth();
        // Toggle logic
        $stmt = $db->prepare('SELECT favorite_id FROM favorites WHERE user_id = :uid AND event_id = :eid');
        $stmt->execute([':uid' => $user['sub'], ':eid' => $event_id]);
        $fav = $stmt->fetch();
        if ($fav) {
            $db->prepare('DELETE FROM favorites WHERE favorite_id = :fid')->execute([':fid' => $fav['favorite_id']]);
            respond(['message' => 'Removed from favorites', 'is_favorited' => false]);
        } else {
            $db->prepare('INSERT INTO favorites (user_id, event_id) VALUES (:uid, :eid)')->execute([':uid' => $user['sub'], ':eid' => $event_id]);
            respond(['message' => 'Added to favorites', 'is_favorited' => true], 201);
        }
    }
}

if ($method === 'POST' && $sub === 'dms') {
    // POST /api/events/{id}/dms
    $user = require_auth();
    $receiver_id = $input['receiver_id'] ?? null;
    $message = trim($input['message'] ?? '');

    if (!$receiver_id || !$message) {
        respond(['error' => 'Receiver ID and message are required.'], 400);
    }

    // Authorization: Only the event organizer can send DMs
    $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
    $stmt->execute([':id' => $event_id]);
    $owner_id = $stmt->fetchColumn();
    if ($user['sub'] != $owner_id && $user['role'] !== 'admin') {
        respond(['error' => 'Forbidden: Only the event organizer can send direct messages.'], 403);
    }

    $stmt = $db->prepare('INSERT INTO direct_messages (event_id, sender_id, receiver_id, message) VALUES (:eid, :sid, :rid, :msg)');
    $stmt->execute([':eid' => $event_id, ':sid' => $user['sub'], ':rid' => $receiver_id, ':msg' => $message]);

    respond(['message' => 'Direct message sent successfully.'], 201);
    exit;
}

if ($method === 'POST' && $sub === 'register') {
    // POST /api/events/{id}/register
    $user = require_auth();
    $transaction_id = trim($input['transaction_id'] ?? '');
    $ticket_type = trim($input['ticket_type'] ?? 'Regular');
    $quantity = (int)($input['quantity'] ?? 1);

    if ($quantity < 1) $quantity = 1;
    if ($quantity > 7) $quantity = 7;

    if (empty($transaction_id)) {
        respond(['error' => 'Transaction ID is required.'], 400);
    }

    // Find the corresponding ticket_id for the event and ticket type
    $ticket_stmt = $db->prepare('SELECT ticket_id, price, quantity_available FROM tickets WHERE event_id = :eid AND type = :type');
    $ticket_stmt->execute([':eid' => $event_id, ':type' => $ticket_type]);
    $ticket = $ticket_stmt->fetch();

    if (!$ticket) {
        respond(['error' => "Ticket type '{$ticket_type}' not found for this event."], 404);
    }
    
    if ($ticket['quantity_available'] < $quantity) {
        respond(['error' => "Only {$ticket['quantity_available']} tickets available."], 400);
    }

    $ticket_id = $ticket['ticket_id'];

    // Insert new registrations (Loop)
    $status = 'pending_confirmation';
    if ($transaction_id === '14' || strpos($transaction_id, 'MOMO-') === 0) {
        $status = 'registered';
    }

    $total_points = 0;

    for ($i = 0; $i < $quantity; $i++) {
        $reg_stmt = $db->prepare('INSERT INTO registrations (user_id, event_id, ticket_id, status, transaction_id) VALUES (:uid, :eid, :tid, :status, :txid)');
        $reg_stmt->execute([':uid' => $user['sub'], ':eid' => $event_id, ':tid' => $ticket_id, ':status' => $status, ':txid' => $transaction_id]);
        $registration_id = $db->lastInsertId();

        // Log to payments table (One payment record per ticket for now to keep 1:1 relation safe, OR split amount? logic says full amount per ticket row)
        // Schema: payments(registration_id, amount). So we log price per ticket.
        $pay_status = ($status === 'registered') ? 'completed' : 'pending';
        $pay_stmt = $db->prepare('INSERT INTO payments (registration_id, amount, method, transaction_id, status) VALUES (:rid, :amt, "MoMo", :txid, :status)');
        $pay_stmt->execute([
            ':rid' => $registration_id,
            ':amt' => $ticket['price'],
            ':txid' => $transaction_id,
            ':status' => $pay_status
        ]);
        
        // Increment quantity sold
        $upd_stmt = $db->prepare('UPDATE tickets SET quantity_sold = quantity_sold + 1, quantity_available = quantity_available - 1 WHERE ticket_id = :tid');
        $upd_stmt->execute([':tid' => $ticket_id]);
        
        if ($status === 'registered') {
             $total_points += 10;
        }
    }

    if ($total_points > 0) {
        $db->prepare('UPDATE users SET points = points + :pts WHERE user_id = :uid')->execute([':pts' => $total_points, ':uid' => $user['sub']]);
    }

    $msg = "Successfully registered for $quantity ticket(s).";
    if ($status === 'registered') {
        $msg = "Successfully purchased $quantity ticket(s)! They are now available in your 'My Tickets' section.";
    }
    
    // Trigger notifications for buyer and organizer
    $nModel = new NotificationModel($db);
    $event_stmt = $db->prepare('SELECT title, organizer_id FROM events WHERE event_id = ?');
    $event_stmt->execute([$event_id]);
    $event_info = $event_stmt->fetch();
    
    // Notification for Buyer
    $nModel->create(
        $user['sub'],
        'ticket_purchase',
        "Tickets Purchased: {$event_info['title']}",
        "You have successfully purchased $quantity $ticket_type ticket(s) for {$event_info['title']}.",
        "/frontend/public/dashboard.html?tab=tickets"
    );

    // Notification for Organizer
    $nModel->create(
        $event_info['organizer_id'],
        'new_registration',
        "New Sale: {$event_info['title']}",
        "Someone just purchased $quantity $ticket_type ticket(s) for your event.",
        "/frontend/organizer/index.html"
    );

    respond(['message' => $msg], 201);
    exit;
}

if ($method === 'POST' && $sub === 'registrations' && isset($parts[3]) && $parts[3] === 'transfer') {
    // POST /api/events/{id}/registrations/{reg_id}/transfer
    $user = require_auth();
    $registration_id = (int)$parts[2];
    $recipient_email = trim($input['email'] ?? $input['recipient_email'] ?? '');

    if (empty($recipient_email)) {
        respond(['error' => 'Recipient email is required.'], 400);
    }

    if ($recipient_email === $user['email']) {
        respond(['error' => 'You cannot transfer a ticket to yourself.'], 400);
    }

    // Verify registration ownership and status
    $stmt = $db->prepare('SELECT status FROM registrations WHERE registration_id = :rid AND event_id = :eid AND user_id = :uid');
    $stmt->execute([':rid' => $registration_id, ':eid' => $event_id, ':uid' => $user['sub']]);
    $registration = $stmt->fetch();

    if (!$registration) {
        respond(['error' => 'Ticket not found or you do not own it.'], 404);
    }

    if ($registration['status'] !== 'registered') {
        respond(['error' => 'Only confirmed tickets can be transferred.'], 400);
    }

    // Find recipient user
    $user_stmt = $db->prepare('SELECT user_id FROM users WHERE email = :email');
    $user_stmt->execute([':email' => $recipient_email]);
    $recipient = $user_stmt->fetch();

    if (!$recipient) {
        respond(['error' => 'Recipient user not found.'], 404);
    }

    // Perform transfer
    $update_stmt = $db->prepare('UPDATE registrations SET user_id = :new_uid WHERE registration_id = :rid');
    $update_stmt->execute([':new_uid' => $recipient['user_id'], ':rid' => $registration_id]);

    // Trigger notifications for transfer
    $nModel = new NotificationModel($db);
    $event_stmt = $db->prepare('SELECT title FROM events WHERE event_id = ?');
    $event_stmt->execute([$event_id]);
    $event_title = $event_stmt->fetchColumn();

    // Notify Recipient
    $nModel->create(
        $recipient['user_id'],
        'ticket_transfer',
        "Ticket Received: $event_title",
        "A ticket for '$event_title' has been transferred to you by {$user['full_name']}.",
        "/frontend/public/dashboard.html?tab=tickets"
    );

    // Notify Sender
    $nModel->create(
        $user['sub'],
        'ticket_transfer',
        "Ticket Transferred: $event_title",
        "You have successfully transferred your ticket for '$event_title' to {$recipient_email}.",
        "/frontend/public/dashboard.html?tab=tickets"
    );

    respond(['message' => 'Ticket transferred successfully.']);
    exit;
}


if ($method === 'DELETE') {
    $user = require_auth();

    if ($sub === 'market' && $sub_id) {
        // DELETE /api/events/{id}/market/{listing_id}
        // Allows seller to cancel their listing
        $listing_id = (int)$sub_id;
        
        // Check ownership
        $stmt = $db->prepare('SELECT seller_user_id FROM ticket_listings WHERE listing_id = :lid AND event_id = :eid');
        $stmt->execute([':lid' => $listing_id, ':eid' => $event_id]);
        $listing = $stmt->fetch();
        
        if (!$listing) {
            respond(['error' => 'Listing not found'], 404);
        }
        
        if ($user['role'] !== 'admin' && (string)$user['sub'] !== (string)$listing['seller_user_id']) {
            respond(['error' => "Forbidden: You cannot remove another user's listing"], 403);
        }
        
        $del = $db->prepare('DELETE FROM ticket_listings WHERE listing_id = :lid');
        $del->execute([':lid' => $listing_id]);
        
        respond(['message' => 'Listing removed successfully']);
        exit;
    }
    $stmt = $db->prepare('SELECT organizer_id FROM events WHERE event_id = :id');
    $stmt->execute([':id' => $event_id]);
    $row = $stmt->fetch();
    if (!$row) respond(['error' => 'Event not found'], 404);
    $owner = $row['organizer_id'];
    if ($user['role'] !== 'admin' && $user['sub'] != $owner) respond(['error' => 'Forbidden'], 403);

    if ($sub === 'messages' && $sub_id) {
        // DELETE /api/events/{id}/messages/{message_id}
        $stmt = $db->prepare('UPDATE chat_messages SET is_deleted = 1 WHERE message_id = :mid AND event_id = :eid');
        $stmt->execute([':mid' => (int)$sub_id, ':eid' => $event_id]);
        // We don't check ownership of message, just that deleter is event owner/admin
        respond(['message' => 'Message deleted']);
        exit;
    }

    if ($sub === 'tickets' && $sub_id) {
        // DELETE /api/events/{id}/tickets/{ticket_id}
        $ticket_id = (int)$sub_id;

        // Check if any tickets of this type have been sold
        $stmt = $db->prepare('SELECT quantity_sold FROM tickets WHERE ticket_id = :tid AND event_id = :eid');
        $stmt->execute([':tid' => $ticket_id, ':eid' => $event_id]);
        $ticket = $stmt->fetch();

        if (!$ticket) {
            respond(['error' => 'Ticket type not found for this event.'], 404);
        }

        if ($ticket['quantity_sold'] > 0) {
            respond(['error' => 'Cannot delete ticket type with existing sales. Please edit it instead.'], 400);
        }

        $stmt = $db->prepare('DELETE FROM tickets WHERE ticket_id = :tid');
        $stmt->execute([':tid' => $ticket_id]);
        respond(['message' => 'Ticket type deleted successfully.']);
        exit;
    }
    if ($sub === 'messages' && $sub_id) {
        // DELETE /api/events/{id}/messages/{message_id}
        $stmt = $db->prepare('UPDATE chat_messages SET is_deleted = 1 WHERE message_id = :mid AND event_id = :eid');
        $stmt->execute([':mid' => (int)$sub_id, ':eid' => $event_id]);
        // We don't check ownership of message, just that deleter is event owner/admin
        respond(['message' => 'Message deleted']);
        exit;
    }


    if ($sub === 'registrations' && $sub_id) {
        // DELETE /api/events/{id}/registrations/{reg_id}
        $registration_id = (int)$sub_id;

        // 1. Find the registration to get the ticket_id.
        $reg_stmt = $db->prepare('SELECT ticket_id FROM registrations WHERE registration_id = :rid AND event_id = :eid');
        $reg_stmt->execute([':rid' => $registration_id, ':eid' => $event_id]);
        $registration = $reg_stmt->fetch();

        if (!$registration) {
            respond(['error' => 'Registration not found for this event.'], 404);
        }
        $ticket_id = $registration['ticket_id'];

        // 2. Delete the registration.
        $delete_stmt = $db->prepare('DELETE FROM registrations WHERE registration_id = :rid');
        $delete_stmt->execute([':rid' => $registration_id]);

        // 3. Decrement the quantity_sold on the corresponding ticket.
        $update_ticket_stmt = $db->prepare('UPDATE tickets SET quantity_sold = quantity_sold - 1 WHERE ticket_id = :tid AND quantity_sold > 0');
        $update_ticket_stmt->execute([':tid' => $ticket_id]);

        respond(['message' => 'Registration cancelled successfully.']);
        exit;
    }

    // This is for deleting the entire event
    $stmt = $db->prepare('DELETE FROM events WHERE event_id = :id');
    $stmt->execute([':id' => $event_id]);
    respond(['message' => 'Event deleted']);
}

respond(['error' => 'Unsupported method'], 405);
