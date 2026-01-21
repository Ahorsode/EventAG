/**
 * API Configuration and Helper Functions
 * Connects frontend to PHP backend
 */

// API Configuration
// BASE_URL detection: allow an explicit override via window.__API_BASE__ (useful for testing),
// otherwise try a sensible default for XAMPP (relative path) and fall back to local dev server on 127.0.0.1:8080.
const API_CONFIG = {
    BASE_URL: '/eventAG/backend/public',
    ENDPOINTS: {
        // Auth
        REGISTER: '/api/auth/register',
        LOGIN: '/api/auth/login',
        LOGOUT: '/api/auth/logout',
        USER: '/api/user',

        // Events
        EVENTS: '/api/events',
        EVENT_DETAIL: (id) => `/api/events/${id}`,
        MY_EVENTS: '/api/events/organizer/my-events',
        EVENT_TICKETS: (eventId) => `/api/events/${eventId}/tickets`,
        EVENT_TICKET_DETAIL: (eventId, ticketId) => `/api/events/${eventId}/tickets/${ticketId}`,
        EVENT_TICKET_TYPES_SALES_ANALYTICS: (eventId) => `/api/events/${eventId}/analytics/ticket_types_sales`,
        EVENT_STATS: (eventId) => `/api/events/${eventId}/stats`,
        EVENT_MEMBERS: (eventId) => `/api/events/${eventId}/members`,
        EVENT_SALES_ANALYTICS: (eventId) => `/api/events/${eventId}/analytics/sales`,
        APPROVE_EVENT: (id) => `/api/events/${id}/approve`,
        EVENT_FAVORITE: (id) => `/api/events/${id}/favorite`,

        EVENT_DIRECT_MESSAGE: (eventId) => `/api/events/${eventId}/dms`,
        // Organizer
        ORGANIZER_STATS: '/api/organizer/stats',

        // Event Community
        EVENT_REGISTRATIONS: (eventId) => `/api/events/${eventId}/registrations`,
        EVENT_TRANSFER: (eventId, registrationId) => `/api/events/${eventId}/registrations/${registrationId}/transfer`,
        EVENT_REGISTRATION_DETAIL: (eventId, registrationId) => `/api/events/${eventId}/registrations/${registrationId}`,
        CONFIRM_REGISTRATION: (eventId, registrationId) => `/api/events/${eventId}/registrations/${registrationId}/confirm`,
        REJECT_REGISTRATION: (eventId, registrationId) => `/api/events/${eventId}/registrations/${registrationId}/reject`,
        RESEND_CONFIRMATION: (eventId, registrationId) => `/api/events/${eventId}/registrations/${registrationId}/resend_confirmation`,
        CHECKIN_REGISTRATION: (eventId, registrationId) => `/api/events/${eventId}/registrations/${registrationId}/checkin`,
        EVENT_MESSAGES: (eventId) => `/api/events/${eventId}/messages`,
        EVENT_MESSAGE_DETAIL: (eventId, messageId) => `/api/events/${eventId}/messages/${messageId}`,
        PIN_MESSAGE: (eventId, messageId) => `/api/events/${eventId}/messages/${messageId}/pin`,
        UNPIN_MESSAGE: (eventId, messageId) => `/api/events/${eventId}/messages/${messageId}/unpin`,
        EVENT_POLLS: (eventId) => `/api/events/${eventId}/polls`,
        POLL_DETAIL: (eventId, pollId) => `/api/events/${eventId}/polls/${pollId}`,
        POLL_VOTE: (eventId, pollId) => `/api/events/${eventId}/polls/${pollId}/vote`,
        POLL_TOGGLE: (eventId, pollId) => `/api/events/${eventId}/polls/${pollId}/toggle`,

        // Marketplace
        MARKET_LIST: (eventId) => `/api/events/${eventId}/market`,
        MARKET_SELL: (eventId) => `/api/events/${eventId}/market/sell`,
        MARKETPLACE_LISTING: (eventId, listingId) => `/api/events/${eventId}/market/${listingId}`, // DELETE
        MARKETPLACE_BUY: (eventId, listingId) => `/api/events/${eventId}/market/${listingId}/buy`,

        // Notifications
        NOTIFICATIONS: '/api/notifications',
        NOTIFICATION_READ: (id) => `/api/notifications/${id}/read`,
        NOTIFICATIONS_READ_ALL: '/api/notifications/read-all',
        NOTIFICATIONS_UNREAD_COUNT: '/api/notifications/unread-count',
    }
};

// Token Management
const TokenManager = {
    get: () => localStorage.getItem('access_token'),
    set: (token) => localStorage.setItem('access_token', token),
    remove: () => localStorage.removeItem('access_token'),
    isValid: () => !!TokenManager.get()
};

// User Management
const UserManager = {
    get: () => JSON.parse(localStorage.getItem('user') || 'null'),
    set: (user) => localStorage.setItem('user', JSON.stringify(user)),
    remove: () => localStorage.removeItem('user'),
    isLoggedIn: () => !!UserManager.get()
};

// API Client
class APIClient {
    /**
     * Make HTTP request to API
     */
    static async request(endpoint, options = {}) {
        const url = `${API_CONFIG.BASE_URL}${endpoint}`;
        const token = TokenManager.get();

        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` }),
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            const contentType = response.headers.get('content-type');

            if (!response.ok) {
                // If the server sent a JSON error, use it. Otherwise, use the text.
                if (contentType && contentType.includes('application/json')) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || `Server error: ${response.status}`);
                } else {
                    const errorText = await response.text();
                    throw new Error(`Server returned non-JSON response (Status: ${response.status}): ${errorText}`);
                }
            }

            // Ensure the successful response is actually JSON before parsing
            if (!contentType || !contentType.includes('application/json')) {
                const responseText = await response.text();
                throw new Error(`Expected JSON but received '${contentType || 'no content type'}'. Response: ${responseText}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Error:', error);

            // Handle 401 Unauthorized
            if (error.message.includes('401') || error.message.includes('Authentication required') || error.message.includes('Invalid or expired token')) {
                console.warn('Authentication failed, redirecting to login...');
                TokenManager.remove();
                UserManager.remove();
                // Check if already on login page to avoid loop
                if (!window.location.pathname.includes('login.html')) {
                    window.location.href = '/eventAG/frontend/public/login.html';
                }
                return; // Stop further execution
            }

            throw error;
        }
    }

    /**
     * Upload image file
     */
    static async uploadImage(file) {
        const url = `${API_CONFIG.BASE_URL}/api/upload`;
        const token = TokenManager.get();

        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    ...(token && { 'Authorization': `Bearer ${token}` })
                    // Don't set Content-Type, let browser set it with boundary for FormData
                },
                body: formData
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Upload failed');
            }

            return await response.json();
        } catch (error) {
            console.error('Image Upload Error:', error);
            throw error;
        }
    }

    /**
     * GET request
     */
    static async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;

        return this.request(url, { method: 'GET' });
    }

    /**
     * POST request
     */
    static async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    /**
     * PUT request
     */
    static async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    /**
     * PATCH request
     */
    static async patch(endpoint, data) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    /**
     * DELETE request
     */
    static async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
}

// Authentication API
const AuthAPI = {
    /**
     * Register new user
     */
    async register(userData) {
        const response = await APIClient.post(API_CONFIG.ENDPOINTS.REGISTER, userData);
        return response;
    },

    /**
     * Login user
     */
    async login(email, password) {
        const response = await APIClient.post(API_CONFIG.ENDPOINTS.LOGIN, { email, password });

        if (response.access_token) {
            TokenManager.set(response.access_token);
            const user = await APIClient.get(API_CONFIG.ENDPOINTS.USER);
            UserManager.set(user);
        }

        return response;
    },

    /**
     * Logout user
     */
    async logout() {
        try {
            await APIClient.post(API_CONFIG.ENDPOINTS.LOGOUT, {});
        } catch (e) {
            console.warn('Logout API call failed, proceeding with local logout');
        }
        TokenManager.remove();
        UserManager.remove();
        window.location.href = '/eventAG/frontend/public/index.html';
    },

    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        return TokenManager.isValid() && UserManager.isLoggedIn();
    },

    /**
     * Get current user
     */
    getCurrentUser() {
        return UserManager.get();
    }
};

// Events API
const EventsAPI = {
    /**
     * Get all events with filters
     */
    async getEvents(filters = {}) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENTS, filters);
    },

    /**
     * Search for events
     */
    async searchEvents(query, options = {}) {
        return await this.getEvents({ search: query, ...options });
    },

    /**
     * Search for events
     */
    async searchEvents(query, options = {}) {
        return await this.getEvents({ search: query, ...options });
    },

    /**
     * Get single event by ID
     */
    async getEvent(eventId) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_DETAIL(eventId));
    },

    /**
     * Get ticket types for a single event
     */
    async getEventTickets(eventId) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_TICKETS(eventId));
    },

    /**
     * Create new event (Organizer/Admin only)
     */
    async createEvent(eventData) {
        return await APIClient.post(API_CONFIG.ENDPOINTS.EVENTS, eventData);
    },

    /**
     * Create a new ticket type for an event
     */
    async createTicket(eventId, ticketData) {
        return await APIClient.post(API_CONFIG.ENDPOINTS.EVENT_TICKETS(eventId), ticketData);
    },

    /**
     * Update a ticket type for an event
     */
    async updateTicket(eventId, ticketId, ticketData) {
        return await APIClient.put(API_CONFIG.ENDPOINTS.EVENT_TICKET_DETAIL(eventId, ticketId), ticketData);
    },

    /**
     * Delete a ticket type for an event
     */
    async deleteTicket(eventId, ticketId) {
        return await APIClient.delete(API_CONFIG.ENDPOINTS.EVENT_TICKET_DETAIL(eventId, ticketId));
    },

    /**
     * Get statistics for a single event
     */
    async getEventStats(eventId) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_STATS(eventId));
    },

    /**
     * Get sales analytics for a single event
     */
    async getSalesAnalytics(eventId) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_SALES_ANALYTICS(eventId));
    },

    /**
     * Get ticket types sales analytics for a single event
     */
    async getTicketTypesSalesAnalytics(eventId) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_TICKET_TYPES_SALES_ANALYTICS(eventId));
    },

    /**
     * Toggle favorite status for an event
     */
    async toggleFavorite(eventId) {
        return await APIClient.post(API_CONFIG.ENDPOINTS.EVENT_FAVORITE(eventId));
    },

    /**
     * Get community members for a single event
     */
    async getCommunityMembers(eventId) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_MEMBERS(eventId));
    },

    /**
     * Marketplace
     */
    async getMarketplaceListings(eventId) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.MARKET_LIST(eventId));
    },

    async sellTicket(eventId, data) {
        return await APIClient.post(API_CONFIG.ENDPOINTS.MARKET_SELL(eventId), data);
    },

    async buyTicket(eventId, listingId, transactionId) {
        return await APIClient.post(API_CONFIG.ENDPOINTS.MARKET_BUY(eventId, listingId), { transaction_id: transactionId });
    },

    /**
     * Send a direct message to a community member
     */
    async sendDirectMessage(eventId, receiverId, message) {
        return await APIClient.post(API_CONFIG.ENDPOINTS.EVENT_DIRECT_MESSAGE(eventId), { receiver_id: receiverId, message: message });
    },

    /**
     * Transfer a ticket to another user
     */
    async transferTicket(eventId, registrationId, email) {
        return await APIClient.post(API_CONFIG.ENDPOINTS.EVENT_TRANSFER(eventId, registrationId), { email });
    },

    /**
     * Update event (Owner/Admin only)
     */
    async updateEvent(eventId, eventData) {
        return await APIClient.put(API_CONFIG.ENDPOINTS.EVENT_DETAIL(eventId), eventData);
    },

    /**
     * Delete event (Owner/Admin only)
     */
    async deleteEvent(eventId) {
        return await APIClient.delete(API_CONFIG.ENDPOINTS.EVENT_DETAIL(eventId));
    },

    /**
     * Get my events (Organizer only)
     */
    async getMyEvents() {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENTS, { context: 'organizer_my_events' });
    },

    /**
     * Approve/Reject event (Admin only)
     */
    async approveEvent(eventId, status) {
        return await APIClient.patch(API_CONFIG.ENDPOINTS.APPROVE_EVENT(eventId), {
            approval_status: status
        });
    },

    /**
     * Get my tickets (Authenticated user)
     */
    async getMyTickets() {
        return await APIClient.get(`${API_CONFIG.ENDPOINTS.USER}/tickets`);
    },

    /**
     * Get my badges (Authenticated user)
     */
    async getMyBadges() {
        return await APIClient.get(`${API_CONFIG.ENDPOINTS.USER}/badges`);
    },

    /**
     * Register for an event by submitting a transaction ID
     */
    async registerForEvent(eventId, transactionId, ticketType, quantity = 1) {
        return await APIClient.post(`/api/events/${eventId}/register`, { transaction_id: transactionId, ticket_type: ticketType, quantity: quantity });
    },

    /**
     * Transfer a ticket to another user
     */
    async transferTicket(eventId, registrationId, recipientEmail) {
        return await APIClient.post(`/api/events/${eventId}/registrations/${registrationId}/transfer`, { recipient_email: recipientEmail });
    }
};

// Organizer API
const OrganizerAPI = {
    /**
     * Get dashboard stats for the logged-in organizer
     */
    async getStats() {
        return await APIClient.get(API_CONFIG.ENDPOINTS.ORGANIZER_STATS);
    },

    /**
     * Get all registrations for a specific event
     */
    async getEventRegistrations(eventId, params = {}) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_REGISTRATIONS(eventId), params);
    },

    /**
     * Get details for a single registration
     */
    async getRegistrationDetails(eventId, registrationId) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_REGISTRATION_DETAIL(eventId, registrationId));
    },

    /**
     * Confirm a specific registration
     */
    async confirmRegistration(eventId, registrationId) {
        return await APIClient.patch(API_CONFIG.ENDPOINTS.CONFIRM_REGISTRATION(eventId, registrationId));
    },
    /**
     * Check-in a specific registration
     */
    async checkInRegistration(eventId, registrationId) {
        return await APIClient.patch(API_CONFIG.ENDPOINTS.CHECKIN_REGISTRATION(eventId, registrationId));
    },

    /**
     * Resend confirmation email for a specific registration
     */
    async resendConfirmation(eventId, registrationId) {
        return await APIClient.patch(API_CONFIG.ENDPOINTS.RESEND_CONFIRMATION(eventId, registrationId));
    },

    /**
     * Reject a specific registration
     */
    async rejectRegistration(eventId, registrationId) {
        return await APIClient.patch(API_CONFIG.ENDPOINTS.REJECT_REGISTRATION(eventId, registrationId));
    },

    /**
     * Cancel a specific registration
     */
    async cancelRegistration(eventId, registrationId) {
        return await APIClient.delete(API_CONFIG.ENDPOINTS.EVENT_REGISTRATION_DETAIL(eventId, registrationId));
    }
};

// Reviews API
const ReviewsAPI = {
    /**
     * Submit a review
     */
    async submitReview(reviewData) {
        return await APIClient.post('/api/reviews', reviewData);
    },

    /**
     * Get reviews
     */
    async getReviews(filters) {
        return await APIClient.get('/api/reviews', filters);
    }
};

// Admin API
const AdminAPI = {
    async getStats() {
        return await APIClient.get('/api/admin/stats');
    },
    async getUsers() {
        return await APIClient.get('/api/admin/users');
    },
    async getEvents() {
        return await APIClient.get('/api/admin/events');
    },

    async approveEvent(id) {
        return await APIClient.patch(`/api/admin/events/${id}/approve`);
    },
    async updateEventStatus(id, status) {
        return await APIClient.patch(`/api/admin/events/${id}/status`, { status });
    },
    async getBookings() {
        return await APIClient.get('/api/admin/bookings');
    },
    async getPayments() {
        return await APIClient.get('/api/admin/payments');
    },
    async deleteUser(userId) {
        return await APIClient.delete(`/api/admin/users/${userId}`);
    },
    async deleteEvent(eventId) {
        return await APIClient.delete(`/api/admin/events/${eventId}`);
    },
    async createUser(userData) {
        return await APIClient.post('/api/admin/users', userData);
    },
    async cancelBooking(bookingId) {
        return await APIClient.delete(`/api/admin/bookings/${bookingId}`);
    },
    async getActivity() {
        return await APIClient.get('/api/admin/activity');
    }
};

// Notifications API
const NotificationsAPI = {
    async getNotifications(params = {}) {
        return await APIClient.get(API_CONFIG.ENDPOINTS.NOTIFICATIONS, params);
    },
    async getUnreadCount() {
        return await APIClient.get(API_CONFIG.ENDPOINTS.NOTIFICATIONS_UNREAD_COUNT);
    },
    async markAsRead(notificationId) {
        return await APIClient.post(API_CONFIG.ENDPOINTS.NOTIFICATION_READ(notificationId));
    },
    async markAllAsRead() {
        return await APIClient.post(API_CONFIG.ENDPOINTS.NOTIFICATIONS_READ_ALL);
    }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { APIClient, AuthAPI, EventsAPI, OrganizerAPI, AdminAPI, ReviewsAPI, NotificationsAPI, TokenManager, UserManager, API_CONFIG };
}
