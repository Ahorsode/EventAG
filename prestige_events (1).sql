-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 21, 2026 at 08:05 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `prestige_events`
--

-- --------------------------------------------------------

--
-- Table structure for table `analytics_logs`
--

CREATE TABLE `analytics_logs` (
  `log_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `metric_type` enum('attendance','sales','engagement') NOT NULL,
  `value` int(11) NOT NULL,
  `log_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `analytics_logs`
--

INSERT INTO `analytics_logs` (`log_id`, `event_id`, `metric_type`, `value`, `log_date`, `details`) VALUES
(1, 1, 'attendance', 225, '2025-10-05 20:41:33', '{\"weather\": \"clear\", \"holiday\": false, \"predicted\": 230}'),
(2, 1, 'sales', 245, '2025-10-05 20:41:33', '{\"tickets_sold\": 245, \"revenue\": 38750}'),
(3, 2, 'attendance', 150, '2025-10-05 20:41:33', '{\"weather\": \"rainy\", \"holiday\": false, \"predicted\": 180}'),
(4, 3, 'engagement', 85, '2025-10-05 20:41:33', '{\"poll_responses\": 45, \"chat_messages\": 40}');

-- --------------------------------------------------------

--
-- Table structure for table `badges`
--

CREATE TABLE `badges` (
  `badge_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `criteria` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `badges`
--

INSERT INTO `badges` (`badge_id`, `name`, `description`, `criteria`) VALUES
(1, 'Kente Star', 'For active community members who share events', '5 event shares'),
(2, 'Early Bird', 'For users who register early for events', '3 early registrations'),
(3, 'VIP Patron', 'For users who attend VIP events', '5 VIP tickets purchased'),
(4, 'Culture Enthusiast', 'For attending cultural events', '3 cultural events attended'),
(5, 'Tech Innovator', 'For attending tech events', '2 tech conferences attended');

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `category_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `language` enum('English','Twi','Ga','Ewe','Other') DEFAULT 'English'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`category_id`, `name`, `description`, `language`) VALUES
(1, 'Concerts', 'Live music performances and concerts', 'English'),
(2, 'Festivals', 'Cultural and music festivals', 'English'),
(3, 'Corporate', 'Business and corporate events', 'English'),
(4, 'Weddings', 'Wedding ceremonies and receptions', 'English'),
(5, 'Conferences', 'Professional conferences and seminars', 'English'),
(6, 'Workshops', 'Educational workshops and training', 'English'),
(7, 'Afrobeat Events', 'Afrobeat music and cultural events', 'English'),
(8, 'Highlife Shows', 'Traditional Highlife music performances', 'Twi'),
(9, 'Gospel Events', 'Gospel music and religious gatherings', 'English'),
(10, 'Comedy Shows', 'Stand-up comedy and entertainment', 'English');

-- --------------------------------------------------------

--
-- Table structure for table `chat_messages`
--

CREATE TABLE `chat_messages` (
  `message_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `guest_session_id` int(11) DEFAULT NULL,
  `message` text NOT NULL,
  `is_pinned` tinyint(1) DEFAULT 0,
  `pinned_by` int(11) DEFAULT NULL,
  `pinned_at` timestamp NULL DEFAULT NULL,
  `is_deleted` tinyint(1) DEFAULT 0,
  `deleted_by` int(11) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `timestamp` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `chat_messages`
--

INSERT INTO `chat_messages` (`message_id`, `event_id`, `user_id`, `guest_session_id`, `message`, `is_pinned`, `pinned_by`, `pinned_at`, `is_deleted`, `deleted_by`, `deleted_at`, `timestamp`) VALUES
(1, 1, 4, NULL, 'So excited for this event! Who else is coming?', 0, NULL, NULL, 0, NULL, NULL, '2025-10-05 20:41:33'),
(2, 1, 5, NULL, 'I got VIP tickets! Can\'t wait!', 0, NULL, NULL, 0, NULL, NULL, '2025-10-05 20:41:33'),
(3, 1, 6, NULL, 'Will there be food vendors?', 0, NULL, NULL, 0, NULL, NULL, '2025-10-05 20:41:33'),
(4, 2, 4, NULL, 'Looking forward to the keynote speech', 0, NULL, NULL, 0, NULL, NULL, '2025-10-05 20:41:33'),
(5, 3, 5, NULL, 'This is going to be amazing! Bringing the whole family', 0, NULL, NULL, 0, NULL, NULL, '2025-10-05 20:41:33'),
(6, 1, 10, NULL, 'sup', 0, NULL, NULL, 0, NULL, NULL, '2025-10-08 01:26:55'),
(7, 1, 10, NULL, 'come', 0, NULL, NULL, 0, NULL, NULL, '2025-10-08 01:27:30'),
(8, 7, 10, NULL, 'hi', 0, NULL, NULL, 0, NULL, NULL, '2025-10-08 01:35:00'),
(9, 1, 10, NULL, 'he', 0, NULL, NULL, 0, NULL, NULL, '2025-10-08 01:35:21'),
(10, 1, 13, NULL, 'trere', 0, NULL, NULL, 0, NULL, NULL, '2025-11-09 01:38:12'),
(11, 6, 13, NULL, 'CV', 0, NULL, NULL, 0, NULL, NULL, '2025-11-20 01:43:58'),
(12, 7, 13, NULL, 'ana', 0, NULL, NULL, 0, NULL, NULL, '2025-12-19 08:11:40'),
(13, 2, 13, NULL, 'hey', 0, NULL, NULL, 0, NULL, NULL, '2026-01-20 17:41:20'),
(14, 8, 15, NULL, 'hi guys', 0, NULL, NULL, 0, NULL, NULL, '2026-01-20 18:49:36');

-- --------------------------------------------------------

--
-- Table structure for table `events`
--

CREATE TABLE `events` (
  `event_id` int(11) NOT NULL,
  `organizer_id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `date` date NOT NULL,
  `time` time NOT NULL,
  `venue` varchar(255) NOT NULL,
  `location` varchar(100) DEFAULT NULL,
  `capacity` int(11) DEFAULT 0,
  `is_hybrid` tinyint(1) DEFAULT 0,
  `image` varchar(500) NOT NULL,
  `approval_status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `cultural_tags` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`cultural_tags`)),
  `category_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `events`
--

INSERT INTO `events` (`event_id`, `organizer_id`, `title`, `description`, `date`, `time`, `venue`, `location`, `capacity`, `is_hybrid`, `image`, `approval_status`, `cultural_tags`, `category_id`, `created_at`, `updated_at`) VALUES
(1, 16, 'Afrobeat Night 2025', 'Experience the best of Afrobeat music with top Ghanaian artists. Join us for an unforgettable night of music, dance, and culture.', '2026-02-17', '20:00:00', 'Accra International Conference Centre', 'Accra', 500, 0, 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600&h=400&fit=crop', 'approved', '[\"Afrobeat\", \"Highlife\", \"Dance\"]', 1, '2025-10-05 20:41:33', '2026-01-19 17:22:24'),
(2, 16, 'Ghana Tech Summit 2025', 'Annual technology conference bringing together innovators, entrepreneurs, and tech enthusiasts from across West Africa.', '2026-02-13', '09:00:00', 'Kempinski Hotel Gold Coast City', 'Accra', 300, 1, 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop', 'approved', '[\"Technology\", \"Innovation\", \"Networking\"]', 5, '2025-10-05 20:41:33', '2026-01-19 17:22:24'),
(3, 3, 'Kumasi Cultural Festival', 'Celebrate Ashanti culture with traditional music, dance, food, and crafts. A family-friendly event showcasing our rich heritage.', '2026-03-09', '10:00:00', 'Kumasi Cultural Centre', 'Kumasi', 1000, 0, 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=600&h=400&fit=crop', 'approved', '[\"Culture\", \"Tradition\", \"Ashanti\", \"Twi\"]', 2, '2025-10-05 20:41:33', '2026-01-19 17:22:24'),
(4, 16, 'Corporate Leadership Workshop', 'Intensive workshop for business leaders focusing on modern management techniques and leadership skills.', '2026-03-16', '08:30:00', 'Movenpick Ambassador Hotel', 'Accra', 150, 1, 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=600&h=400&fit=crop', 'approved', '[\"Business\", \"Leadership\", \"Professional Development\"]', 6, '2025-10-05 20:41:33', '2026-01-19 17:22:24'),
(5, 3, 'Gospel Music Concert', 'An evening of praise and worship featuring top gospel artists from Ghana and Nigeria.', '2026-03-06', '18:00:00', 'National Theatre of Ghana', 'Accra', 800, 0, 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&h=400&fit=crop', 'rejected', '[\"Gospel\", \"Music\", \"Worship\"]', 9, '2025-10-05 20:41:33', '2026-01-21 08:22:42'),
(6, 16, 'Comedy Night with Ghanaian Stars', 'Laugh out loud with Ghana\'s funniest comedians in this special comedy show.', '2026-03-14', '19:00:00', 'Alliance Française', 'Accra', 200, 0, 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=600&h=400&fit=crop', 'approved', '[\"Comedy\", \"Entertainment\"]', 10, '2025-10-05 20:41:33', '2026-01-19 17:22:24'),
(7, 3, 'Wedding Expo 2025', 'Everything you need for your perfect wedding. Meet vendors, see displays, and get inspired.', '2026-03-18', '10:00:00', 'Labadi Beach Hotel', 'Accra', 400, 0, 'https://images.unsplash.com/photo-1519741497674-611481863552?w=600&h=400&fit=crop', 'approved', '[\"Wedding\", \"Planning\", \"Vendors\"]', 4, '2025-10-05 20:41:33', '2026-01-19 17:22:24'),
(8, 15, 'hello event', 'what the fuck the Am i doing here go away', '2026-02-25', '00:18:00', 'RMNSCZ', 'accra', 243243, 1, '', 'approved', '[\"food\"]', 4, '2025-11-20 09:15:53', '2026-01-19 17:22:24'),
(10, 15, 'hemm', 'whp is this', '2026-03-01', '08:27:00', 'lksdlfk', 'accra', 233333333, 1, '', 'approved', '[\"art\"]', 5, '2025-11-21 08:25:07', '2026-01-21 08:22:23');

-- --------------------------------------------------------

--
-- Table structure for table `event_community_access`
--

CREATE TABLE `event_community_access` (
  `access_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `guest_session_id` int(11) DEFAULT NULL,
  `access_granted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `access_type` enum('organizer','ticket_holder','guest') NOT NULL,
  `last_active` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `favorites`
--

CREATE TABLE `favorites` (
  `favorite_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `favorites`
--

INSERT INTO `favorites` (`favorite_id`, `user_id`, `event_id`, `created_at`) VALUES
(1, 13, 7, '2025-12-19 09:05:28');

-- --------------------------------------------------------

--
-- Table structure for table `guest_event_tracking`
--

CREATE TABLE `guest_event_tracking` (
  `tracking_id` int(11) NOT NULL,
  `guest_session_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `event_created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `event_status` enum('active','completed','cancelled') DEFAULT 'active',
  `conversion_status` enum('pending','converted','expired') DEFAULT 'pending',
  `converted_user_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `guest_sessions`
--

CREATE TABLE `guest_sessions` (
  `session_id` int(11) NOT NULL,
  `session_token` varchar(255) NOT NULL,
  `guest_type` enum('public','organizer') NOT NULL DEFAULT 'public',
  `guest_email` varchar(100) DEFAULT NULL,
  `guest_name` varchar(100) DEFAULT NULL,
  `event_id` int(11) DEFAULT NULL,
  `event_duration_hours` int(11) DEFAULT NULL,
  `session_start` timestamp NOT NULL DEFAULT current_timestamp(),
  `session_end` time DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `login_logs`
--

CREATE TABLE `login_logs` (
  `log_id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `guest_session_id` int(11) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `login_type` enum('user','guest','admin') NOT NULL,
  `status` enum('success','failed','locked') NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `failure_reason` varchar(255) DEFAULT NULL,
  `login_timestamp` timestamp NOT NULL DEFAULT current_timestamp(),
  `logout_timestamp` timestamp NULL DEFAULT NULL,
  `session_duration` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `login_logs`
--

INSERT INTO `login_logs` (`log_id`, `user_id`, `guest_session_id`, `email`, `login_type`, `status`, `ip_address`, `user_agent`, `failure_reason`, `login_timestamp`, `logout_timestamp`, `session_duration`) VALUES
(1, 13, NULL, 'ben23@gmail.com', '', 'success', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', NULL, '2026-01-21 07:35:41', NULL, NULL),
(2, 1, NULL, 'admin@example.com', 'admin', 'success', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', NULL, '2026-01-21 07:47:18', NULL, NULL),
(3, 15, NULL, 'ben11@gmail.com', '', 'success', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', NULL, '2026-01-21 07:50:31', NULL, NULL),
(4, 13, NULL, 'ben23@gmail.com', '', 'success', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', NULL, '2026-01-21 07:52:36', NULL, NULL),
(5, 1, NULL, 'admin@example.com', 'admin', 'success', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', NULL, '2026-01-21 07:53:40', NULL, NULL),
(6, 13, NULL, 'ben23@gmail.com', '', 'success', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', NULL, '2026-01-21 08:41:54', NULL, NULL),
(7, 15, NULL, 'ben11@gmail.com', '', 'success', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', NULL, '2026-01-21 08:42:30', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `notification_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `type` enum('ticket_purchase','ticket_sale','event_reminder','event_status','new_poll','new_message','admin_alert','sold_out','low_stock','new_registration','content_reported','new_event_approval') NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `link` varchar(255) DEFAULT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`notification_id`, `user_id`, `type`, `title`, `message`, `link`, `is_read`, `created_at`) VALUES
(1, 13, 'ticket_purchase', 'Tickets Purchased: Ghana Tech Summit 2025', 'You have successfully purchased 1 Regular ticket(s) for Ghana Tech Summit 2025.', '/frontend/public/dashboard.html?tab=tickets', 1, '2026-01-20 19:06:17'),
(2, 16, 'new_registration', 'New Sale: Ghana Tech Summit 2025', 'Someone just purchased 1 Regular ticket(s) for your event.', '/frontend/organizer/index.html', 0, '2026-01-20 19:06:17');

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `payment_id` int(11) NOT NULL,
  `registration_id` int(11) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `method` enum('MoMo','Card','Cash') DEFAULT 'MoMo',
  `transaction_id` varchar(100) DEFAULT NULL,
  `status` enum('pending','completed','failed','refunded') DEFAULT 'pending',
  `payment_date` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`payment_id`, `registration_id`, `amount`, `method`, `transaction_id`, `status`, `payment_date`) VALUES
(1, 1, 100.00, 'MoMo', 'MOMO-2025-001', 'completed', '2025-10-05 20:41:33'),
(2, 2, 250.00, 'Card', 'CARD-2025-002', 'completed', '2025-10-05 20:41:33'),
(3, 3, 150.00, 'MoMo', 'MOMO-2025-003', 'completed', '2025-10-05 20:41:33'),
(4, 4, 50.00, 'MoMo', 'MOMO-2025-004', 'completed', '2025-10-05 20:41:33'),
(5, 5, 200.00, 'Card', 'CARD-2025-005', 'completed', '2025-10-05 20:41:33'),
(6, 6, 60.00, 'MoMo', 'MOMO-2025-006', 'completed', '2025-10-05 20:41:33'),
(7, 12, 60.00, 'MoMo', 'MOMO-547715841', 'completed', '2026-01-20 01:54:19'),
(8, 13, 80.00, 'MoMo', 'MOMO-362741751', 'completed', '2026-01-20 02:00:45'),
(9, 14, 67.00, 'MoMo', 'MOMO-641388234', 'completed', '2026-01-20 02:01:06'),
(10, 15, 30.00, 'MoMo', 'MOMO-842315744', 'completed', '2026-01-20 02:32:58'),
(12, 17, 30.00, 'MoMo', 'MOMO-528085302', 'completed', '2026-01-20 02:33:36'),
(13, 18, 30.00, 'MoMo', 'MOMO-291320336', 'completed', '2026-01-20 02:33:49'),
(14, 19, 150.00, 'MoMo', 'MOMO-814098028', 'completed', '2026-01-20 19:06:17');

-- --------------------------------------------------------

--
-- Table structure for table `polls`
--

CREATE TABLE `polls` (
  `poll_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `question` varchar(255) NOT NULL,
  `options` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`options`)),
  `created_by` int(11) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `total_votes` int(11) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `closed_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `polls`
--

INSERT INTO `polls` (`poll_id`, `event_id`, `question`, `options`, `created_by`, `is_active`, `total_votes`, `created_at`, `closed_at`) VALUES
(11, 1, 'Which artist are you most excited to see tonight?', '[\"Sarkodie\",\"Stonebwoy\",\"King Promise\",\"Black Sherif\",\"Kuami Eugene\"]', 16, 1, 0, '2026-01-20 17:25:52', NULL),
(12, 1, 'What\'s the best part of the event so far?', '[\"The Music\",\"The Food\",\"The People\",\"The Venue Decor\",\"The Lighting\"]', 16, 1, 0, '2026-01-20 17:25:52', NULL),
(13, 2, 'What\'s the best part of the event so far?', '[\"The Music\",\"The Food\",\"The People\",\"The Venue Decor\",\"The Lighting\"]', 16, 1, 0, '2026-01-20 17:25:52', NULL),
(14, 2, 'Which genre should the DJ play more of?', '[\"Afrobeats\",\"Amapiano\",\"Highlife\",\"Hip-Hop\",\"Dancehall\"]', 16, 1, 0, '2026-01-20 17:25:52', NULL),
(15, 3, 'Which genre should the DJ play more of?', '[\"Afrobeats\",\"Amapiano\",\"Highlife\",\"Hip-Hop\",\"Dancehall\"]', 3, 1, 0, '2026-01-20 17:25:52', NULL),
(16, 3, 'Are you planning to attend the VIP After-party?', '[\"Definitely!\",\"If I have energy\",\"Probably not\",\"No, going home\"]', 3, 1, 0, '2026-01-20 17:25:52', NULL),
(17, 4, 'Are you planning to attend the VIP After-party?', '[\"Definitely!\",\"If I have energy\",\"Probably not\",\"No, going home\"]', 16, 1, 0, '2026-01-20 17:25:52', NULL),
(18, 4, 'How did you hear about this event?', '[\"Social Media\",\"Friend\\/Word of Mouth\",\"Radio\\/TV\",\"Billboard\\/Poster\"]', 16, 1, 0, '2026-01-20 17:25:52', NULL),
(19, 5, 'How did you hear about this event?', '[\"Social Media\",\"Friend\\/Word of Mouth\",\"Radio\\/TV\",\"Billboard\\/Poster\"]', 3, 1, 0, '2026-01-20 17:25:52', NULL),
(20, 5, 'What should we improve for the next edition?', '[\"Sound Quality\",\"Security\",\"Entrance Speed\",\"Drink Prices\",\"Wait Times\"]', 3, 1, 0, '2026-01-20 17:25:52', NULL),
(21, 6, 'What should we improve for the next edition?', '[\"Sound Quality\",\"Security\",\"Entrance Speed\",\"Drink Prices\",\"Wait Times\"]', 16, 1, 0, '2026-01-20 17:25:52', NULL),
(22, 6, 'Which artist are you most excited to see tonight?', '[\"Sarkodie\",\"Stonebwoy\",\"King Promise\",\"Black Sherif\",\"Kuami Eugene\"]', 16, 1, 0, '2026-01-20 17:25:52', NULL),
(23, 7, 'Which artist are you most excited to see tonight?', '[\"Sarkodie\",\"Stonebwoy\",\"King Promise\",\"Black Sherif\",\"Kuami Eugene\"]', 3, 1, 0, '2026-01-20 17:25:52', NULL),
(24, 7, 'What\'s the best part of the event so far?', '[\"The Music\",\"The Food\",\"The People\",\"The Venue Decor\",\"The Lighting\"]', 3, 1, 0, '2026-01-20 17:25:52', NULL),
(25, 8, 'What\'s the best part of the event so far?', '[\"The Music\",\"The Food\",\"The People\",\"The Venue Decor\",\"The Lighting\"]', 15, 1, 0, '2026-01-20 17:25:52', NULL),
(26, 8, 'Which genre should the DJ play more of?', '[\"Afrobeats\",\"Amapiano\",\"Highlife\",\"Hip-Hop\",\"Dancehall\"]', 15, 1, 0, '2026-01-20 17:25:52', NULL),
(27, 10, 'Which genre should the DJ play more of?', '[\"Afrobeats\",\"Amapiano\",\"Highlife\",\"Hip-Hop\",\"Dancehall\"]', 15, 1, 0, '2026-01-20 17:25:52', NULL),
(28, 10, 'Are you planning to attend the VIP After-party?', '[\"Definitely!\",\"If I have energy\",\"Probably not\",\"No, going home\"]', 15, 1, 0, '2026-01-20 17:25:52', NULL),
(31, 8, 'booi com home', '[\"man\",\"yoo\",\"for\"]', 15, 1, 0, '2026-01-20 18:49:16', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `poll_responses`
--

CREATE TABLE `poll_responses` (
  `response_id` int(11) NOT NULL,
  `poll_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `selected_option` int(11) NOT NULL,
  `timestamp` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `poll_responses`
--

INSERT INTO `poll_responses` (`response_id`, `poll_id`, `user_id`, `selected_option`, `timestamp`) VALUES
(8, 25, 13, 0, '2026-01-20 17:31:16'),
(9, 26, 13, 1, '2026-01-20 17:31:19'),
(10, 13, 13, 2, '2026-01-20 17:33:58'),
(11, 31, 15, 1, '2026-01-20 18:49:18'),
(12, 26, 15, 0, '2026-01-21 09:00:46');

-- --------------------------------------------------------

--
-- Table structure for table `promotions`
--

CREATE TABLE `promotions` (
  `promo_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `promo_type` enum('social_media','email','banner') NOT NULL,
  `content` text DEFAULT NULL,
  `target_audience` varchar(255) DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `promotions`
--

INSERT INTO `promotions` (`promo_id`, `event_id`, `promo_type`, `content`, `target_audience`, `start_date`, `end_date`) VALUES
(1, 1, 'social_media', 'Join us for the biggest Afrobeat night of the year! Early bird tickets available now.', 'Accra youth, 18-35', '2025-11-01', '2025-12-14'),
(2, 2, 'email', 'Ghana Tech Summit 2025 - Register now and get 20% off with code TECH20', 'Tech professionals', '2025-10-15', '2025-11-19'),
(3, 3, 'banner', 'Kumasi Cultural Festival - Celebrating Our Heritage', 'Families in Kumasi', '2025-11-10', '2025-11-30'),
(4, 7, 'social_media', 'Planning your dream wedding? Visit our expo for exclusive deals!', 'Engaged couples', '2025-10-20', '2025-11-14');

-- --------------------------------------------------------

--
-- Table structure for table `registrations`
--

CREATE TABLE `registrations` (
  `registration_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `transaction_id` varchar(100) DEFAULT NULL,
  `event_id` int(11) NOT NULL,
  `ticket_id` int(11) DEFAULT NULL,
  `status` enum('pending_confirmation','registered','checked_in','rejected','no_show') DEFAULT 'pending_confirmation',
  `registration_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `check_in_time` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `registrations`
--

INSERT INTO `registrations` (`registration_id`, `user_id`, `transaction_id`, `event_id`, `ticket_id`, `status`, `registration_date`, `check_in_time`) VALUES
(1, 4, NULL, 1, 1, 'checked_in', '2025-10-05 20:41:33', '2025-12-15 19:45:00'),
(2, 5, NULL, 1, 2, 'registered', '2025-10-05 20:41:33', NULL),
(3, 6, NULL, 2, 4, 'checked_in', '2025-10-05 20:41:33', '2025-11-20 08:30:00'),
(4, 4, NULL, 3, 6, 'registered', '2025-10-05 20:41:33', NULL),
(5, 5, NULL, 4, 8, 'registered', '2025-10-05 20:41:33', NULL),
(6, 6, NULL, 6, 11, 'checked_in', '2025-10-05 20:41:33', '2025-11-30 18:50:00'),
(7, 13, '32453647', 2, 5, 'registered', '2025-11-09 03:05:58', NULL),
(9, 15, '3456784567', 8, 13, 'registered', '2025-11-20 09:44:45', NULL),
(10, 13, '3456784567', 4, 8, 'registered', '2025-11-21 12:43:53', NULL),
(11, 13, '12345678901234', 7, 12, 'registered', '2025-12-19 08:11:55', NULL),
(12, 13, 'MOMO-547715841', 6, 11, 'registered', '2026-01-20 01:54:19', NULL),
(13, 13, 'MOMO-362741751', 1, 3, 'registered', '2026-01-20 02:00:45', NULL),
(14, 13, 'MOMO-641388234', 8, 13, 'registered', '2026-01-20 02:01:06', NULL),
(15, 13, 'MOMO-842315744', 7, 12, 'registered', '2026-01-20 02:32:58', NULL),
(16, 13, 'MOMO-842315744', 7, 12, 'registered', '2026-01-20 02:32:58', NULL),
(17, 13, 'MOMO-528085302', 7, 12, 'registered', '2026-01-20 02:33:36', NULL),
(18, 13, 'MOMO-291320336', 7, 12, 'registered', '2026-01-20 02:33:49', NULL),
(19, 13, 'MOMO-814098028', 2, 4, 'registered', '2026-01-20 19:06:17', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `review_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `target_id` int(11) NOT NULL COMMENT 'ID of the venue or organizer being reviewed',
  `type` enum('venue','organizer') NOT NULL,
  `rating` int(11) NOT NULL CHECK (`rating` >= 1 and `rating` <= 5),
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `reviews`
--

INSERT INTO `reviews` (`review_id`, `user_id`, `event_id`, `target_id`, `type`, `rating`, `comment`, `created_at`) VALUES
(1, 13, 4, 4, 'venue', 4, 'it was very nice', '2025-12-22 08:06:16');

-- --------------------------------------------------------

--
-- Table structure for table `tickets`
--

CREATE TABLE `tickets` (
  `ticket_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `type` enum('Regular','VIP','Group') NOT NULL DEFAULT 'Regular',
  `price` decimal(10,2) NOT NULL,
  `quantity_available` int(11) NOT NULL,
  `quantity_sold` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tickets`
--

INSERT INTO `tickets` (`ticket_id`, `event_id`, `type`, `price`, `quantity_available`, `quantity_sold`) VALUES
(1, 1, 'Regular', 100.00, 300, 150),
(2, 1, 'VIP', 250.00, 150, 75),
(3, 1, 'Group', 80.00, 49, 21),
(4, 2, 'Regular', 150.00, 199, 101),
(5, 2, 'VIP', 350.00, 100, 50),
(6, 3, 'Regular', 50.00, 800, 400),
(7, 3, 'VIP', 120.00, 200, 80),
(8, 4, 'Regular', 200.00, 150, 75),
(9, 5, 'Regular', 80.00, 600, 0),
(10, 5, 'VIP', 150.00, 200, 0),
(11, 6, 'Regular', 60.00, 199, 121),
(12, 7, 'Regular', 30.00, 397, 203),
(13, 8, 'VIP', 67.00, 242, 1),
(14, 8, '', 1000.00, 10, 0);

-- --------------------------------------------------------

--
-- Table structure for table `ticket_listings`
--

CREATE TABLE `ticket_listings` (
  `listing_id` int(11) NOT NULL,
  `event_id` int(11) NOT NULL,
  `registration_id` int(11) NOT NULL,
  `seller_user_id` int(11) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `momo_number` varchar(20) NOT NULL,
  `status` enum('active','sold','cancelled') DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `ticket_listings`
--

INSERT INTO `ticket_listings` (`listing_id`, `event_id`, `registration_id`, `seller_user_id`, `price`, `momo_number`, `status`, `created_at`) VALUES
(1, 6, 12, 13, 69.00, '0554101675', 'active', '2026-01-20 01:54:58'),
(2, 7, 11, 13, 36.00, '0554101675', 'active', '2026-01-20 02:04:30'),
(3, 1, 13, 13, 92.00, '0554101675', 'active', '2026-01-20 02:32:20'),
(4, 7, 18, 13, 34.50, '0554101675', 'active', '2026-01-20 06:50:18'),
(6, 2, 7, 13, 402.50, '0554101675', 'active', '2026-01-20 18:25:02');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('organizer','attendee','admin') NOT NULL DEFAULT 'attendee',
  `full_name` varchar(100) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `location` varchar(100) DEFAULT NULL,
  `profile_pic_url` varchar(255) DEFAULT NULL,
  `points` int(11) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `username`, `email`, `password_hash`, `role`, `full_name`, `phone`, `location`, `profile_pic_url`, `points`, `created_at`, `updated_at`) VALUES
(1, 'admin', 'admin@example.com', '$2y$10$/3STlmowuRSOwpCPceFqA.WbFXgyMcV5lc3kjJCQKONm/qZYOJixa', 'admin', 'Admin User', '+233244123456', 'Accra', NULL, 100, '2025-10-05 20:41:33', '2025-11-20 14:33:41'),
(2, 'organizer1', 'organizer@prestige.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILY8kJq3G', 'organizer', 'Kwame Mensah', '+233244234567', 'Accra', NULL, 50, '2025-10-05 20:41:33', '2025-10-05 20:41:33'),
(3, 'organizer2', 'ama@prestige.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILY8kJq3G', 'organizer', 'Ama Serwaa', '+233244345678', 'Kumasi', NULL, 75, '2025-10-05 20:41:33', '2025-10-05 20:41:33'),
(4, 'attendee1', 'kofi@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILY8kJq3G', 'attendee', 'Kofi Asante', '+233244456789', 'Accra', NULL, 25, '2025-10-05 20:41:33', '2025-10-05 20:41:33'),
(5, 'attendee2', 'akua@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILY8kJq3G', 'attendee', 'Akua Boateng', '+233244567890', 'Kumasi', NULL, 30, '2025-10-05 20:41:33', '2025-10-05 20:41:33'),
(6, 'attendee3', 'yaw@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILY8kJq3G', 'attendee', 'Yaw Osei', '+233244678901', 'Takoradi', NULL, 15, '2025-10-05 20:41:33', '2025-10-05 20:41:33'),
(7, 'string', 'user@example.com', '$2b$12$atr0pITDEDN0rstGBzitMO.smBkMFDZQXC9f9Hn2xbWepRtFLMh52', 'attendee', 'string', 'string', 'string', 'string', 0, '2025-10-05 23:42:51', '2025-10-05 23:42:51'),
(8, 'testuser', 'test@example.com', '$2y$10$mGRCTQsWyPJTI1JZnWNibuGygI0PqxjmCbhqplkhT8B.gGN3rXsgS', 'attendee', NULL, NULL, NULL, NULL, 0, '2025-10-08 01:07:27', '2025-10-08 01:07:27'),
(9, 'test_1759886269808', 'test_1759886269808@example.com', '$2y$10$FZcy2fiff41ZEvi9O.yx9.zI404FSHhc/omkTqF1.uTLzpO5GIGpy', 'attendee', NULL, NULL, NULL, NULL, 0, '2025-10-08 01:17:50', '2025-10-08 01:17:50'),
(10, 'ahorsode', 'ahorsode@gmail.com', '$2y$12$I/P1UthJfNB6TkFktYA/auzfIignpO/L7Y1ctsQTnYvw45yGgm8K.', 'attendee', 'Benjamin Ahorsode', '+233548344653', 'Takoradi', NULL, 0, '2025-10-08 01:19:37', '2025-11-07 00:08:16'),
(11, 'test_1759940687082', 'test_1759940687082@example.com', '$2y$10$RyVDfaU4HN0h0es0visXv.BWwAfpxW1ZBWecO8YhGwRP/i2EO8.dC', 'attendee', NULL, NULL, NULL, NULL, 0, '2025-10-08 16:24:52', '2025-10-08 16:24:52'),
(12, 'test_1759950911952', 'test_1759950911953@example.com', '$2y$10$Cgk.QTCVrGsdwjRs3buKW.IFcHKaVCy/cXtOkp/ve/Z0F.vPS3i86', 'attendee', NULL, NULL, NULL, NULL, 0, '2025-10-08 19:15:13', '2025-10-08 19:15:13'),
(13, 'ben', 'ben23@gmail.com', '$2y$10$7zBT89sKhP7Y.P57T/fhK.GDfpGHV/ZJ0znqgckuQ86NVVYSg2p7m', 'attendee', 'ben dela', '+233554101675', 'Takoradi', NULL, 60, '2025-11-09 01:22:34', '2026-01-20 19:06:17'),
(14, 'be23', 'ben12@gmail.com', '$2y$10$bDGLL1/StpuKNpOnktyBIO/VHySEzh/FMgt8l.fdyn8/Cda3P2DoS', 'organizer', 'ben ahroder', '+233548344653', 'Kumasi', NULL, 0, '2025-11-09 03:43:14', '2025-11-09 03:43:14'),
(15, 'ahor', 'ben11@gmail.com', '$2y$10$IZkFGLuWCMfsGkDbFCCh.O5oFjFZW6ifOcEq6vNCjRaAOqI5ogay.', 'organizer', 'BEN ahor', '245376', 'Kumasi', NULL, 0, '2025-11-20 01:47:45', '2025-11-20 01:47:45'),
(16, 'com', 'ben1@gmail.com', '$2y$10$xcE83/3hVy8euGjbeevQOuKq1TLGXeM42f2dnNZaOBoS0E5xFQtb.', 'organizer', 'hmm aww', '546789', 'Kumasi', NULL, 0, '2025-11-20 10:39:19', '2025-11-20 10:39:19'),
(18, 'organizer_1764973569', 'organizer_1764973569@example.com', '$2y$10$ImRKPCLIaUeLP5LRkOpX6uAzcVtA7f.ZOjw5yKF2BNPRB4bx6rXOa', 'organizer', 'Organizer User', NULL, NULL, NULL, 0, '2025-12-05 22:26:09', '2025-12-05 22:26:09'),
(19, 'organizer_1764973589', 'organizer_1764973589@example.com', '$2y$10$ibSSnSEYJ4LKLQzZFR/ejekhmO8jFbtLw3x1nnY1rGeWiE9CPlFfS', 'organizer', 'Organizer User', NULL, NULL, NULL, 0, '2025-12-05 22:26:29', '2025-12-05 22:26:29'),
(20, 'organizer_1764973618', 'organizer_1764973618@example.com', '$2y$10$S4RckSTvI//iOLZAW9u.6OzA6v58OGMk6fhk4JW0zwSZKs.HKd5aO', 'organizer', 'Organizer User', NULL, NULL, NULL, 0, '2025-12-05 22:26:58', '2025-12-05 22:26:58'),
(21, 'organizer_1764973637', 'organizer_1764973637@example.com', '$2y$10$SysIoDcn6Xyow7U/Xyb3jeGrVXIWHNy9zNGQnUPxfcFzelovKu6Wy', 'organizer', 'Organizer User', NULL, NULL, NULL, 0, '2025-12-05 22:27:17', '2025-12-05 22:27:17'),
(22, 'organizer_1764973669', 'organizer_1764973669@example.com', '$2y$10$R52U5WvFtAS5QzX9PaTib.Tfv5eUVQKp88/mu4YQPLwOhUZImblzu', 'organizer', 'Organizer User', NULL, NULL, NULL, 0, '2025-12-05 22:27:49', '2025-12-05 22:27:49');

-- --------------------------------------------------------

--
-- Table structure for table `user_badges`
--

CREATE TABLE `user_badges` (
  `user_badge_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `badge_id` int(11) NOT NULL,
  `earned_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_badges`
--

INSERT INTO `user_badges` (`user_badge_id`, `user_id`, `badge_id`, `earned_at`) VALUES
(1, 4, 1, '2025-10-05 20:41:33'),
(2, 4, 2, '2025-10-05 20:41:33'),
(3, 5, 3, '2025-10-05 20:41:33'),
(4, 6, 4, '2025-10-05 20:41:33');

-- --------------------------------------------------------

--
-- Table structure for table `user_preferences`
--

CREATE TABLE `user_preferences` (
  `preference_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `preferred_categories` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`preferred_categories`)),
  `preferred_languages` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`preferred_languages`)),
  `preferred_locations` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`preferred_locations`)),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_preferences`
--

INSERT INTO `user_preferences` (`preference_id`, `user_id`, `preferred_categories`, `preferred_languages`, `preferred_locations`, `updated_at`) VALUES
(1, 4, '[1, 2, 7]', '[\"English\", \"Twi\"]', '[\"Accra\", \"Kumasi\"]', '2025-10-05 20:41:33'),
(2, 5, '[1, 5, 9]', '[\"English\"]', '[\"Accra\"]', '2025-10-05 20:41:33'),
(3, 6, '[2, 4, 10]', '[\"English\", \"Ga\"]', '[\"Kumasi\", \"Takoradi\"]', '2025-10-05 20:41:33');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `analytics_logs`
--
ALTER TABLE `analytics_logs`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `fk_analytics_logs_event` (`event_id`);

--
-- Indexes for table `badges`
--
ALTER TABLE `badges`
  ADD PRIMARY KEY (`badge_id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`category_id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `chat_messages`
--
ALTER TABLE `chat_messages`
  ADD PRIMARY KEY (`message_id`),
  ADD KEY `fk_chat_messages_event` (`event_id`),
  ADD KEY `fk_chat_messages_user` (`user_id`),
  ADD KEY `fk_chat_messages_guest_session` (`guest_session_id`),
  ADD KEY `fk_chat_messages_pinned_by` (`pinned_by`),
  ADD KEY `fk_chat_messages_deleted_by` (`deleted_by`);

--
-- Indexes for table `events`
--
ALTER TABLE `events`
  ADD PRIMARY KEY (`event_id`),
  ADD KEY `idx_events_date_location` (`date`,`location`),
  ADD KEY `fk_events_organizer` (`organizer_id`),
  ADD KEY `fk_events_category` (`category_id`);

--
-- Indexes for table `event_community_access`
--
ALTER TABLE `event_community_access`
  ADD PRIMARY KEY (`access_id`),
  ADD UNIQUE KEY `unique_user_access` (`event_id`,`user_id`),
  ADD UNIQUE KEY `unique_guest_access` (`event_id`,`guest_session_id`),
  ADD KEY `fk_community_access_user` (`user_id`),
  ADD KEY `fk_community_access_guest_session` (`guest_session_id`);

--
-- Indexes for table `favorites`
--
ALTER TABLE `favorites`
  ADD PRIMARY KEY (`favorite_id`),
  ADD UNIQUE KEY `unique_favorite` (`user_id`,`event_id`),
  ADD KEY `event_id` (`event_id`);

--
-- Indexes for table `guest_event_tracking`
--
ALTER TABLE `guest_event_tracking`
  ADD PRIMARY KEY (`tracking_id`),
  ADD KEY `fk_guest_tracking_session` (`guest_session_id`),
  ADD KEY `fk_guest_tracking_event` (`event_id`),
  ADD KEY `fk_guest_tracking_converted_user` (`converted_user_id`);

--
-- Indexes for table `guest_sessions`
--
ALTER TABLE `guest_sessions`
  ADD PRIMARY KEY (`session_id`),
  ADD UNIQUE KEY `session_token` (`session_token`),
  ADD KEY `fk_guest_sessions_event` (`event_id`);

--
-- Indexes for table `login_logs`
--
ALTER TABLE `login_logs`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `fk_login_logs_user` (`user_id`),
  ADD KEY `fk_login_logs_guest_session` (`guest_session_id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`notification_id`),
  ADD KEY `idx_notifications_user` (`user_id`),
  ADD KEY `idx_notifications_read` (`user_id`,`is_read`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`payment_id`),
  ADD UNIQUE KEY `transaction_id` (`transaction_id`),
  ADD KEY `fk_payments_registration` (`registration_id`);

--
-- Indexes for table `polls`
--
ALTER TABLE `polls`
  ADD PRIMARY KEY (`poll_id`),
  ADD KEY `fk_polls_event` (`event_id`),
  ADD KEY `fk_polls_created_by` (`created_by`);

--
-- Indexes for table `poll_responses`
--
ALTER TABLE `poll_responses`
  ADD PRIMARY KEY (`response_id`),
  ADD UNIQUE KEY `unique_vote` (`poll_id`,`user_id`),
  ADD KEY `fk_poll_responses_user` (`user_id`);

--
-- Indexes for table `promotions`
--
ALTER TABLE `promotions`
  ADD PRIMARY KEY (`promo_id`),
  ADD KEY `fk_promotions_event` (`event_id`);

--
-- Indexes for table `registrations`
--
ALTER TABLE `registrations`
  ADD PRIMARY KEY (`registration_id`),
  ADD KEY `idx_registrations_event` (`event_id`),
  ADD KEY `fk_registrations_user` (`user_id`),
  ADD KEY `fk_registrations_ticket` (`ticket_id`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`review_id`),
  ADD UNIQUE KEY `unique_review` (`user_id`,`event_id`,`type`),
  ADD KEY `event_id` (`event_id`);

--
-- Indexes for table `tickets`
--
ALTER TABLE `tickets`
  ADD PRIMARY KEY (`ticket_id`),
  ADD KEY `fk_tickets_event` (`event_id`);

--
-- Indexes for table `ticket_listings`
--
ALTER TABLE `ticket_listings`
  ADD PRIMARY KEY (`listing_id`),
  ADD KEY `event_id` (`event_id`),
  ADD KEY `registration_id` (`registration_id`),
  ADD KEY `seller_user_id` (`seller_user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_users_role` (`role`);

--
-- Indexes for table `user_badges`
--
ALTER TABLE `user_badges`
  ADD PRIMARY KEY (`user_badge_id`),
  ADD KEY `fk_user_badges_user` (`user_id`),
  ADD KEY `fk_user_badges_badge` (`badge_id`);

--
-- Indexes for table `user_preferences`
--
ALTER TABLE `user_preferences`
  ADD PRIMARY KEY (`preference_id`),
  ADD KEY `fk_user_preferences_user` (`user_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `analytics_logs`
--
ALTER TABLE `analytics_logs`
  MODIFY `log_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `badges`
--
ALTER TABLE `badges`
  MODIFY `badge_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `category_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `chat_messages`
--
ALTER TABLE `chat_messages`
  MODIFY `message_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `events`
--
ALTER TABLE `events`
  MODIFY `event_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `event_community_access`
--
ALTER TABLE `event_community_access`
  MODIFY `access_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `favorites`
--
ALTER TABLE `favorites`
  MODIFY `favorite_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `guest_event_tracking`
--
ALTER TABLE `guest_event_tracking`
  MODIFY `tracking_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `guest_sessions`
--
ALTER TABLE `guest_sessions`
  MODIFY `session_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `login_logs`
--
ALTER TABLE `login_logs`
  MODIFY `log_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `notification_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `payment_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `polls`
--
ALTER TABLE `polls`
  MODIFY `poll_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;

--
-- AUTO_INCREMENT for table `poll_responses`
--
ALTER TABLE `poll_responses`
  MODIFY `response_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `promotions`
--
ALTER TABLE `promotions`
  MODIFY `promo_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `registrations`
--
ALTER TABLE `registrations`
  MODIFY `registration_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT for table `reviews`
--
ALTER TABLE `reviews`
  MODIFY `review_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `tickets`
--
ALTER TABLE `tickets`
  MODIFY `ticket_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `ticket_listings`
--
ALTER TABLE `ticket_listings`
  MODIFY `listing_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT for table `user_badges`
--
ALTER TABLE `user_badges`
  MODIFY `user_badge_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `user_preferences`
--
ALTER TABLE `user_preferences`
  MODIFY `preference_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `analytics_logs`
--
ALTER TABLE `analytics_logs`
  ADD CONSTRAINT `fk_analytics_logs_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;

--
-- Constraints for table `chat_messages`
--
ALTER TABLE `chat_messages`
  ADD CONSTRAINT `fk_chat_messages_deleted_by` FOREIGN KEY (`deleted_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_chat_messages_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_chat_messages_guest_session` FOREIGN KEY (`guest_session_id`) REFERENCES `guest_sessions` (`session_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_chat_messages_pinned_by` FOREIGN KEY (`pinned_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_chat_messages_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `events`
--
ALTER TABLE `events`
  ADD CONSTRAINT `events_ibfk_1` FOREIGN KEY (`organizer_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `events_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_events_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_events_organizer` FOREIGN KEY (`organizer_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `event_community_access`
--
ALTER TABLE `event_community_access`
  ADD CONSTRAINT `fk_community_access_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_community_access_guest_session` FOREIGN KEY (`guest_session_id`) REFERENCES `guest_sessions` (`session_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_community_access_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `favorites`
--
ALTER TABLE `favorites`
  ADD CONSTRAINT `favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `favorites_ibfk_2` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;

--
-- Constraints for table `guest_event_tracking`
--
ALTER TABLE `guest_event_tracking`
  ADD CONSTRAINT `fk_guest_tracking_converted_user` FOREIGN KEY (`converted_user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_guest_tracking_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_guest_tracking_session` FOREIGN KEY (`guest_session_id`) REFERENCES `guest_sessions` (`session_id`) ON DELETE CASCADE;

--
-- Constraints for table `guest_sessions`
--
ALTER TABLE `guest_sessions`
  ADD CONSTRAINT `fk_guest_sessions_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;

--
-- Constraints for table `login_logs`
--
ALTER TABLE `login_logs`
  ADD CONSTRAINT `fk_login_logs_guest_session` FOREIGN KEY (`guest_session_id`) REFERENCES `guest_sessions` (`session_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_login_logs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `fk_payments_registration` FOREIGN KEY (`registration_id`) REFERENCES `registrations` (`registration_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`registration_id`) REFERENCES `registrations` (`registration_id`) ON DELETE CASCADE;

--
-- Constraints for table `polls`
--
ALTER TABLE `polls`
  ADD CONSTRAINT `fk_polls_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_polls_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;

--
-- Constraints for table `poll_responses`
--
ALTER TABLE `poll_responses`
  ADD CONSTRAINT `fk_poll_responses_poll` FOREIGN KEY (`poll_id`) REFERENCES `polls` (`poll_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_poll_responses_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `promotions`
--
ALTER TABLE `promotions`
  ADD CONSTRAINT `fk_promotions_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;

--
-- Constraints for table `registrations`
--
ALTER TABLE `registrations`
  ADD CONSTRAINT `fk_registrations_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_registrations_ticket` FOREIGN KEY (`ticket_id`) REFERENCES `tickets` (`ticket_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_registrations_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `registrations_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `registrations_ibfk_2` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `registrations_ibfk_3` FOREIGN KEY (`ticket_id`) REFERENCES `tickets` (`ticket_id`) ON DELETE SET NULL;

--
-- Constraints for table `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;

--
-- Constraints for table `tickets`
--
ALTER TABLE `tickets`
  ADD CONSTRAINT `fk_tickets_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `tickets_ibfk_1` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;

--
-- Constraints for table `ticket_listings`
--
ALTER TABLE `ticket_listings`
  ADD CONSTRAINT `ticket_listings_ibfk_1` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ticket_listings_ibfk_2` FOREIGN KEY (`registration_id`) REFERENCES `registrations` (`registration_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ticket_listings_ibfk_3` FOREIGN KEY (`seller_user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `user_badges`
--
ALTER TABLE `user_badges`
  ADD CONSTRAINT `fk_user_badges_badge` FOREIGN KEY (`badge_id`) REFERENCES `badges` (`badge_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_user_badges_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `user_preferences`
--
ALTER TABLE `user_preferences`
  ADD CONSTRAINT `fk_user_preferences_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
