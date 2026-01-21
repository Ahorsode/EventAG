/**
 * Unified Notification System
 * Shared between Attendee, Organizer, and Admin dashboards
 */

const UnifiedNotifications = {
    isOpen: false,

    init: function () {
        console.log('UnifiedNotifications initializing...');
        this.updateUnreadCount();
        this.startPolling();
        this.bindEvents();
    },

    bindEvents: function () {
        // Toggle popup on bell click
        const bell = document.getElementById('notificationBell');
        if (bell) {
            bell.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.toggleDropdown();
            };
        }
    },

    toggleDropdown: function () {
        this.openPopup();
    },

    openPopup: function () {
        console.log('Opening notification popup');

        // Use existing createDetailModal from script.js
        if (typeof createDetailModal !== 'function') {
            console.error('createDetailModal not found. script.js might be missing.');
            // Fallback if script.js is not loaded
            alert('Notifications functionality is limited. Please contact support.');
            return;
        }

        const modalOverlay = createDetailModal('Notifications', `
            <div id="notificationPopupContent">
                <div class="loading-spinner-small"></div>
            </div>
            <div class="modal-footer" style="padding: 1rem 0; border-top: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center;">
                <button class="mark-all-btn" onclick="UnifiedNotifications.markAllAsRead()" style="background:none; border:none; color:var(--color-primary); cursor:pointer; text-decoration:underline;">Mark all as read</button>
                <button class="btn-secondary btn-sm" onclick="this.closest('.modal-overlay').remove()">Close</button>
            </div>
        `);

        document.body.appendChild(modalOverlay);
        this.loadPopupNotifications();
    },

    loadPopupNotifications: function () {
        const content = document.getElementById('notificationPopupContent');
        if (!content) return;

        NotificationsAPI.getNotifications({ limit: 10 })
            .then(response => {
                const notifications = response.notifications || [];
                if (notifications.length === 0) {
                    content.innerHTML = '<div class="no-notifications" style="padding: 2rem; text-align: center; color: var(--color-text-secondary);">No new notifications</div>';
                    return;
                }

                content.innerHTML = `
                    <div class="notifications-list" style="max-height: 400px; overflow-y: auto;">
                        ${notifications.map(notif => `
                            <div class="notification-item ${notif.is_read ? '' : 'unread'}" 
                                 onclick="UnifiedNotifications.handleItemClick(${notif.notification_id}, '${notif.link}', this)"
                                 style="padding: 1rem; border-bottom: 1px solid rgba(212,175,55,0.1); cursor: pointer; transition: background 0.2s;">
                                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.25rem;">
                                    <div class="notif-title" style="font-weight: 700; color: var(--color-primary);">${Utils.escapeHtml(notif.title)}</div>
                                    <div class="notif-time" style="font-size: 0.75rem; color: rgba(255,255,255,0.4);">${Utils.formatTimeAgo(notif.created_at)}</div>
                                </div>
                                <div class="notif-msg" style="font-size: 0.85rem; color: var(--color-text-secondary); line-height: 1.4;">${Utils.escapeHtml(notif.message)}</div>
                            </div>
                        `).join('')}
                    </div>
                `;
            })
            .catch(err => {
                console.error('Failed to load notifications:', err);
                content.innerHTML = '<div class="no-notifications">Error loading alerts</div>';
            });
    },

    handleItemClick: function (id, link, element) {
        NotificationsAPI.markAsRead(id)
            .then(() => {
                this.updateUnreadCount();
                if (element) element.classList.remove('unread');

                if (link && link !== 'null' && link !== '') {
                    // Close modal before navigation
                    const modal = element.closest('.modal-overlay');
                    if (modal) modal.remove();
                    window.location.href = link;
                }
            })
            .catch(err => console.error('Error marking as read:', err));
    },

    markAllAsRead: function () {
        NotificationsAPI.markAllAsRead()
            .then(() => {
                this.updateUnreadCount();
                this.loadPopupNotifications();
                if (typeof Utils !== 'undefined') {
                    Utils.showNotification('All notifications marked as read', 'success');
                }
            })
            .catch(err => console.error('Error marking all as read:', err));
    },

    updateUnreadCount: function () {
        NotificationsAPI.getUnreadCount()
            .then(response => {
                const count = response.unread_count || 0;
                const badge = document.getElementById('notificationBadge');
                if (badge) {
                    if (count > 0) {
                        badge.textContent = count > 99 ? '99+' : count;
                        badge.style.display = 'flex';
                    } else {
                        badge.style.display = 'none';
                    }
                }
            })
            .catch(err => console.error('Error updating badge:', err));
    },

    startPolling: function () {
        setInterval(() => this.updateUnreadCount(), 30000);
    },

    viewAll: function () {
        // Obsolete in popup version as popup shows more notifications
        this.openPopup();
    }
};

// Auto-init for dashboards
document.addEventListener('DOMContentLoaded', () => {
    // Only init if Auth and notifications bell exists
    if (typeof AuthAPI !== 'undefined' && AuthAPI.isAuthenticated() && document.getElementById('notificationBell')) {
        UnifiedNotifications.init();
    }
});
