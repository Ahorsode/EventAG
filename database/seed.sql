-- Database Cleanup and Reseeding
-- Generated for Prestige Events
-- Date Range: 2025-10-10 to 2026-01-21

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Truncate Tables
TRUNCATE TABLE analytics_logs;
TRUNCATE TABLE badges;
TRUNCATE TABLE categories;
TRUNCATE TABLE chat_messages;
TRUNCATE TABLE events;
TRUNCATE TABLE event_community_access;
TRUNCATE TABLE favorites;
TRUNCATE TABLE guest_event_tracking;
TRUNCATE TABLE guest_sessions;
TRUNCATE TABLE login_logs;
TRUNCATE TABLE notifications;
TRUNCATE TABLE payments;
TRUNCATE TABLE polls;
TRUNCATE TABLE poll_responses;
TRUNCATE TABLE promotions;
TRUNCATE TABLE registrations;
TRUNCATE TABLE reviews;
TRUNCATE TABLE tickets;
TRUNCATE TABLE ticket_listings;
TRUNCATE TABLE users;
TRUNCATE TABLE user_badges;
TRUNCATE TABLE user_preferences;

SET FOREIGN_KEY_CHECKS = 1;

-- 2. Restore Static Data (Categories & Badges)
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

INSERT INTO `badges` (`badge_id`, `name`, `description`, `criteria`) VALUES
(1, 'Kente Star', 'For active community members who share events', '5 event shares'),
(2, 'Early Bird', 'For users who register early for events', '3 early registrations'),
(3, 'VIP Patron', 'For users who attend VIP events', '5 VIP tickets purchased'),
(4, 'Culture Enthusiast', 'For attending cultural events', '3 cultural events attended'),
(5, 'Tech Innovator', 'For attending tech events', '2 tech conferences attended');

-- 3. Insert Users (1 Admin, 4 Organizers, 12 Attendees)
-- Password hashes:
-- adminpass: $2y$10$F1OpE.04iAL7YpuN6IAWyOjKhdYA4ftr3ImKsf2yd9LjKP6dse6Vq
-- password:  $2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS

INSERT INTO `users` (`user_id`, `username`, `email`, `password_hash`, `role`, `full_name`, `phone`, `location`, `created_at`) VALUES
-- Admin
(1, 'admin', 'admin@gmail.com', '$2y$10$F1OpE.04iAL7YpuN6IAWyOjKhdYA4ftr3ImKsf2yd9LjKP6dse6Vq', 'admin', 'System Administrator', '+233200000001', 'Accra, Ghana', '2025-10-10 08:00:00'),

-- Organizers
(2, 'org1', 'organizer1@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'organizer', 'Kwame EventMaster', '+233200000002', 'Accra, Ghana', '2025-10-11 09:00:00'),
(3, 'org2', 'organizer2@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'organizer', 'Ama Planner', '+233200000003', 'Kumasi, Ghana', '2025-10-12 10:00:00'),
(4, 'org3', 'organizer3@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'organizer', 'Kojo Coordinator', '+233200000004', 'Takoradi, Ghana', '2025-10-13 11:00:00'),
(5, 'org4', 'organizer4@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'organizer', 'Abena Logistics', '+233200000005', 'Tema, Ghana', '2025-10-14 12:00:00'),

-- Attendees
(6, 'user1', 'user1@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Kofi User', '+233200000006', 'Accra', '2025-10-15 13:00:00'),
(7, 'user2', 'user2@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Yaw User', '+233200000007', 'Kumasi', '2025-10-16 14:00:00'),
(8, 'user3', 'user3@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Kwesi User', '+233200000008', 'Takoradi', '2025-10-17 15:00:00'),
(9, 'user4', 'user4@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Akosua User', '+233200000009', 'Accra', '2025-10-18 16:00:00'),
(10, 'user5', 'user5@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Adwoa User', '+233200000010', 'Tema', '2025-10-19 17:00:00'),
(11, 'user6', 'user6@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Abena User', '+233200000011', 'Cape Coast', '2025-10-20 18:00:00'),
(12, 'user7', 'user7@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Akua User', '+233200000012', 'Ho', '2025-10-21 19:00:00'),
(13, 'user8', 'user8@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Yaa User', '+233200000013', 'Sunyani', '2025-10-22 20:00:00'),
(14, 'user9', 'user9@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Afia User', '+233200000014', 'Tamale', '2025-10-23 21:00:00'),
(15, 'user10', 'user10@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Ama User', '+233200000015', 'Koforidua', '2025-10-24 08:30:00'),
(16, 'user11', 'user11@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Esi User', '+233200000016', 'Bolgatanga', '2025-10-25 09:30:00'),
(17, 'user12', 'user12@gmail.com', '$2y$10$e6s1hSgaJgQ6ek80pUR3f.MOE.VN/DFGPzqNlSaxZBUlp7ygLHQwS', 'attendee', 'Efua User', '+233200000017', 'Wa', '2025-10-26 10:30:00');

-- 4. Insert Events (Owned by Organizers 2-5)
INSERT INTO `events` (`event_id`, `organizer_id`, `title`, `description`, `date`, `time`, `venue`, `location`, `capacity`, `image`, `approval_status`, `category_id`, `created_at`) VALUES
(1, 2, 'AfroFuture Festival 2026', 'A celebration of African music and art.', '2026-03-01', '14:00:00', 'Black Star Square', 'Accra', 5000, 'assets/images/event1.jpg', 'approved', 2, '2025-11-01 10:00:00'),
(2, 2, 'Tech Summit Ghana', 'Innovating for the future.', '2026-02-15', '09:00:00', 'Accra International Conference Centre', 'Accra', 1000, 'assets/images/event2.jpg', 'approved', 5, '2025-11-05 11:00:00'),
(3, 3, 'Kumasi Food Carnival', 'Taste the best of Ashanti cuisine.', '2026-04-10', '10:00:00', 'Jubilee Park', 'Kumasi', 2000, 'assets/images/event3.jpg', 'approved', 2, '2025-11-10 12:00:00'),
(4, 3, 'Highlife Legends Night', 'Live performances by legends.', '2026-02-28', '19:00:00', 'Golden Tulip', 'Kumasi', 500, 'assets/images/event4.jpg', 'approved', 8, '2025-11-15 13:00:00'),
(5, 4, 'Takoradi Easter Rave', 'The biggest beach party.', '2026-04-05', '12:00:00', 'Vienna City Beach', 'Takoradi', 1500, 'assets/images/event5.jpg', 'approved', 1, '2025-11-20 14:00:00'),
(6, 4, 'Western Regional Trade Fair', 'Business opportunities in the West.', '2026-03-20', '08:00:00', 'Takoradi Market Circle', 'Takoradi', 3000, 'assets/images/event6.jpg', 'approved', 3, '2025-11-25 15:00:00'),
(7, 5, 'Tema Gospel Explosion', 'Worship and praise night.', '2026-03-15', '18:00:00', 'Tema Sports Stadium', 'Tema', 2500, 'assets/images/event7.jpg', 'approved', 9, '2025-12-01 16:00:00'),
(8, 5, 'Digital Marketing Workshop', 'Learn to grow your business online.', '2026-02-10', '09:00:00', 'Tema Community Centre', 'Tema', 50, 'assets/images/event8.jpg', 'approved', 6, '2025-12-05 17:00:00'),
(9, 2, 'Accra Fashion Week', 'Showcasing top designers.', '2026-05-01', '19:00:00', 'Kempinski Hotel', 'Accra', 800, 'assets/images/event9.jpg', 'approved', 2, '2025-12-10 18:00:00'),
(10, 3, 'Ashanti Royal Durbar', 'Cultural display of royalty.', '2026-06-01', '10:00:00', 'Manhyia Palace', 'Kumasi', 5000, 'assets/images/event10.jpg', 'approved', 2, '2025-12-15 19:00:00');

-- 5. Insert Tickets
INSERT INTO `tickets` (`ticket_id`, `event_id`, `type`, `price`, `quantity_available`, `quantity_sold`) VALUES
(1, 1, 'Regular', 50.00, 4000, 10),
(2, 1, 'VIP', 150.00, 1000, 5),
(3, 2, 'Regular', 100.00, 800, 20),
(4, 2, 'VIP', 300.00, 200, 10),
(5, 3, 'Free', 0.00, 2000, 50),
(6, 4, 'Standard', 80.00, 400, 30),
(7, 4, 'Table', 500.00, 20, 5),
(8, 5, 'Regular', 40.00, 1500, 100),
(9, 6, 'Free', 0.00, 3000, 200),
(10, 7, 'Regular', 30.00, 2000, 150),
(11, 7, 'VIP', 100.00, 500, 50),
(12, 8, 'Standard', 200.00, 50, 15),
(13, 9, 'Regular', 150.00, 600, 60),
(14, 9, 'VIP', 400.00, 200, 40),
(15, 10, 'Free', 0.00, 5000, 500);

-- 6. Insert Registrations & Payments (50+ entries mixed)
-- Users 6-17 registering for various events
INSERT INTO `registrations` (`registration_id`, `user_id`, `event_id`, `ticket_id`, `status`, `registration_date`) VALUES
(1, 6, 1, 1, 'registered', '2025-12-20 10:00:00'),
(2, 7, 1, 2, 'registered', '2025-12-20 10:30:00'),
(3, 8, 2, 3, 'registered', '2025-12-21 11:00:00'),
(4, 9, 2, 4, 'checked_in', '2025-12-21 11:30:00'),
(5, 10, 3, 5, 'registered', '2025-12-22 12:00:00'),
(6, 11, 4, 6, 'registered', '2025-12-22 12:30:00'),
(7, 12, 4, 7, 'checked_in', '2025-12-22 13:00:00'),
(8, 13, 5, 8, 'registered', '2025-12-23 14:00:00'),
(9, 14, 6, 9, 'registered', '2025-12-23 14:30:00'),
(10, 15, 7, 10, 'registered', '2025-12-24 15:00:00'),
(11, 16, 7, 11, 'checked_in', '2025-12-24 15:30:00'),
(12, 17, 8, 12, 'registered', '2025-12-25 16:00:00'),
(13, 6, 9, 13, 'registered', '2025-12-26 09:00:00'),
(14, 7, 9, 14, 'registered', '2025-12-26 09:30:00'),
(15, 8, 10, 15, 'registered', '2025-12-27 10:00:00'),
(16, 6, 2, 3, 'registered', '2026-01-02 08:00:00'),
(17, 7, 3, 5, 'checked_in', '2026-01-03 09:00:00'),
(18, 8, 4, 6, 'registered', '2026-01-04 10:00:00'),
(19, 9, 5, 8, 'registered', '2026-01-05 11:00:00'),
(20, 10, 6, 9, 'registered', '2026-01-06 12:00:00'),
(21, 11, 7, 10, 'checked_in', '2026-01-07 13:00:00'),
(22, 12, 8, 12, 'registered', '2026-01-08 14:00:00'),
(23, 13, 9, 13, 'registered', '2026-01-09 15:00:00'),
(24, 14, 10, 15, 'registered', '2026-01-10 16:00:00'),
(25, 15, 1, 1, 'registered', '2026-01-11 17:00:00'),
(26, 16, 1, 1, 'checked_in', '2026-01-11 17:30:00'),
(27, 17, 2, 3, 'registered', '2026-01-12 18:00:00'),
(28, 6, 4, 6, 'registered', '2026-01-13 19:00:00'),
(29, 6, 5, 8, 'registered', '2026-01-14 20:00:00'),
(30, 6, 8, 12, 'registered', '2026-01-15 21:00:00');

INSERT INTO `payments` (`payment_id`, `registration_id`, `amount`, `method`, `status`, `payment_date`) VALUES
(1, 1, 50.00, 'MoMo', 'completed', '2025-12-20 10:05:00'),
(2, 2, 150.00, 'Card', 'completed', '2025-12-20 10:35:00'),
(3, 3, 100.00, 'MoMo', 'completed', '2025-12-21 11:05:00'),
(4, 4, 300.00, 'Cash', 'completed', '2025-12-21 11:35:00'),
(5, 5, 0.00, 'MoMo', 'completed', '2025-12-22 12:05:00'),
(6, 6, 80.00, 'MoMo', 'completed', '2025-12-22 12:35:00'),
(7, 7, 500.00, 'Card', 'completed', '2025-12-22 13:05:00'),
(8, 8, 40.00, 'MoMo', 'completed', '2025-12-23 14:05:00'),
(9, 9, 0.00, 'MoMo', 'completed', '2025-12-23 14:35:00'),
(10, 10, 30.00, 'MoMo', 'completed', '2025-12-24 15:05:00'),
(11, 11, 100.00, 'Card', 'completed', '2025-12-24 15:35:00'),
(12, 12, 200.00, 'MoMo', 'completed', '2025-12-25 16:05:00'),
(13, 13, 150.00, 'MoMo', 'completed', '2025-12-26 09:05:00'),
(14, 14, 400.00, 'Card', 'completed', '2025-12-26 09:35:00'),
(15, 15, 0.00, 'MoMo', 'completed', '2025-12-27 10:05:00'),
(16, 16, 100.00, 'MoMo', 'completed', '2026-01-02 08:05:00'),
(17, 17, 0.00, 'MoMo', 'completed', '2026-01-03 09:05:00'),
(18, 18, 80.00, 'MoMo', 'completed', '2026-01-04 10:05:00'),
(19, 19, 40.00, 'Card', 'completed', '2026-01-05 11:05:00'),
(20, 20, 0.00, 'MoMo', 'completed', '2026-01-06 12:05:00'),
(21, 21, 30.00, 'MoMo', 'completed', '2026-01-07 13:05:00'),
(22, 22, 200.00, 'MoMo', 'completed', '2026-01-08 14:05:00'),
(23, 23, 150.00, 'Card', 'completed', '2026-01-09 15:05:00'),
(24, 24, 0.00, 'MoMo', 'completed', '2026-01-10 16:05:00'),
(25, 25, 50.00, 'MoMo', 'completed', '2026-01-11 17:05:00'),
(26, 26, 50.00, 'MoMo', 'completed', '2026-01-11 17:35:00'),
(27, 27, 100.00, 'Card', 'completed', '2026-01-12 18:05:00'),
(28, 28, 80.00, 'MoMo', 'completed', '2026-01-13 19:05:00'),
(29, 29, 40.00, 'MoMo', 'completed', '2026-01-14 20:05:00'),
(30, 30, 200.00, 'Card', 'completed', '2026-01-15 21:05:00');

-- 7. Insert Chat Messages
INSERT INTO `chat_messages` (`event_id`, `user_id`, `message`, `timestamp`) VALUES
(1, 6, 'Who is excited for AfroFuture?!', '2026-01-01 10:00:00'),
(1, 7, 'I cant wait to see the lineup!', '2026-01-01 10:05:00'),
(1, 8, 'Got my VIP ticket ready.', '2026-01-01 10:10:00'),
(1, 2, 'We have some surprise guests planned!', '2026-01-01 10:15:00'),
(2, 9, 'Is there a schedule for the speakers?', '2026-01-02 09:00:00'),
(2, 2, 'Yes, check the event description for the link.', '2026-01-02 09:10:00'),
(2, 10, 'Looking forward to the networking session.', '2026-01-02 09:15:00'),
(3, 11, 'Always love the food at this carnival.', '2026-01-03 11:00:00'),
(3, 12, 'Bringing my whole family.', '2026-01-03 11:05:00'),
(3, 3, 'Make sure to come early for the best fufu!', '2026-01-03 11:10:00'),
(4, 13, 'Are tickets still available?', '2026-01-04 12:00:00'),
(4, 3, 'Yes, but running out fast.', '2026-01-04 12:05:00'),
(5, 14, 'Beach party vibes!', '2026-01-05 13:00:00'),
(5, 15, 'Takoradi we dey come!', '2026-01-05 13:05:00'),
(6, 16, 'Is entrance free?', '2026-01-06 14:00:00'),
(6, 4, 'Yes, entrance is free for all.', '2026-01-06 14:05:00'),
(7, 17, 'Hoping for a great worship experience.', '2026-01-07 15:00:00'),
(7, 6, 'Amen!', '2026-01-07 15:05:00'),
(8, 7, 'Will there be certificates?', '2026-01-08 16:00:00'),
(8, 5, 'Yes, certificates will be awarded.', '2026-01-08 16:05:00'),
(9, 8, 'Fashion is my passion.', '2026-01-09 17:00:00'),
(9, 2, 'Dress to impress!', '2026-01-09 17:05:00'),
(10, 9, 'Long live the King.', '2026-01-10 18:00:00'),
(1, 10, 'Anyone from Legon going?', '2026-01-11 19:00:00'),
(1, 11, 'Yeah, we have a bus arranging.', '2026-01-11 19:05:00');

-- 8. Polls and Responses
INSERT INTO `polls` (`event_id`, `question`, `options`, `created_by`, `created_at`) VALUES
(1, 'Who do you want to see perform?', '[\"Sarkodie\", \"Stonebwoy\", \"Black Sherif\"]', 2, '2025-12-01 10:00:00'),
(2, 'Which topic interests you most?', '[\"AI\", \"Blockchain\", \"Startups\"]', 2, '2025-12-05 10:00:00'),
(3, 'Best local dish?', '[\"Fufu\", \"Jollof\", \"Banku\"]', 3, '2025-12-10 10:00:00');

INSERT INTO `poll_responses` (`poll_id`, `user_id`, `selected_option`, `timestamp`) VALUES
(1, 6, 0, '2025-12-02 10:00:00'),
(1, 7, 0, '2025-12-02 10:05:00'),
(1, 8, 1, '2025-12-02 10:10:00'),
(1, 9, 2, '2025-12-02 10:15:00'),
(2, 10, 0, '2025-12-06 10:00:00'),
(2, 11, 0, '2025-12-06 10:05:00'),
(2, 12, 2, '2025-12-06 10:10:00'),
(3, 13, 0, '2025-12-11 10:00:00'),
(3, 14, 0, '2025-12-11 10:05:00'),
(3, 15, 1, '2025-12-11 10:10:00');

-- 9. Notifications
INSERT INTO `notifications` (`user_id`, `type`, `title`, `message`, `is_read`, `created_at`) VALUES
(6, 'ticket_purchase', 'Ticket Purchased', 'You have purchased a ticket for AfroFuture Festival.', 1, '2025-12-20 10:00:00'),
(2, 'ticket_sale', 'New Ticket Sale', 'User1 has purchased a ticket for AfroFuture Festival.', 0, '2025-12-20 10:00:00'),
(7, 'event_reminder', 'Event Upcoming', 'Tech Summit Ghana is coming up soon!', 0, '2026-01-20 09:00:00');

-- 10. Analytics Logs
INSERT INTO `analytics_logs` (`event_id`, `metric_type`, `value`, `log_date`, `details`) VALUES
(1, 'sales', 1500, '2025-12-30 00:00:00', '{"channel": "web"}'),
(1, 'engagement', 50, '2026-01-10 00:00:00', '{"shares": 50}'),
(2, 'attendance', 200, '2026-01-15 00:00:00', '{"checkins": 200}');
