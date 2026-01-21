/**
 * Prestige Events - Public View Script
 * Connects to PHP backend via API
 */

// Utility functions
const Utils = {
  escapeHtml: function (unsafe) {
    if (typeof unsafe !== 'string') return unsafe;
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  },

  formatDate: function (date, time) {
    try {
      // Add a check to handle null or undefined date/time values
      if (!date || !time) {
        return 'Date not available';
      }

      const dateObj = new Date(`${date}T${time}`);
      return new Intl.DateTimeFormat('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(dateObj);
    } catch (e) {
      console.error('Date formatting error:', e);
      return `${date} ${time}`;
    }
  },

  showNotification: function (message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;

    document.body.appendChild(notification);

    // Trigger fade out after 3 seconds
    setTimeout(() => {
      notification.classList.add('fade-out');
      // Remove the element after the transition ends
      notification.addEventListener('transitionend', () => {
        notification.remove();
      });
    }, 3000);
  },

  showLoading: function (message = 'Loading...') {
    this.hideLoading(); // Clear existing if any
    const overlay = document.createElement('div');
    overlay.id = 'globalLoadingOverlay';
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
      <div class="loading-spinner"></div>
      <div class="loading-text">${this.escapeHtml(message)}</div>
    `;
    document.body.appendChild(overlay);
  },

  hideLoading: function () {
    const overlay = document.getElementById('globalLoadingOverlay');
    if (overlay) {
      overlay.remove();
    }
  },

  formatTimeAgo: function (dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  }
};

// Global state
let cart = [];
let currentFilter = 'all';
let allEvents = [];
let userTickets = [];

// Initialize cart from localStorage if available
try {
  const savedCart = localStorage.getItem('cart');
  if (savedCart) {
    cart = JSON.parse(savedCart);
  }
} catch (e) {
  console.error('Failed to load cart from localStorage:', e);
  cart = [];
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', async function () {
  await loadFeaturedEvent();
  await loadEvents();

  if (AuthAPI.isAuthenticated()) {
    try {
      const response = await EventsAPI.getMyTickets();
      userTickets = response.tickets || [];
    } catch (e) {
      console.error('Failed to load user tickets:', e);
    }
  }

  updateCartCount();
  setupEventListeners();
});

/**
 * Load featured event from API
 */
async function loadFeaturedEvent() {
  const featuredContainer = document.getElementById('featuredEventCard');
  // Add a guard clause to ensure the element exists before proceeding.
  if (!featuredContainer) return;

  try {
    // Fetch first approved event as featured
    const response = await EventsAPI.getEvents({ status: 'approved', page_size: 1 });
    const events = response.events || [];

    if (events.length === 0) {
      featuredContainer.innerHTML = '<p style="text-align: center; padding: 2rem;">No featured events available</p>';
      return;
    }

    const event = events[0];
    const formattedDate = Utils.formatDate(event.date || event.event_date, event.time || event.event_time);
    const category = event.cultural_tags && event.cultural_tags.length > 0
      ? event.cultural_tags[0]
      : 'Event';
    const image = event.image || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&h=400&fit=crop';

    featuredContainer.innerHTML = `
      <div class="event-card">
        <div class="event-image">
          <img src="${image}" alt="${event.title}">
          <span class="event-badge">Featured</span>
          <span class="event-category">${category}</span>
        </div>
        <div class="event-content">
          <h3 class="event-title">${event.title}</h3>
          <div class="event-date">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            ${formattedDate}
          </div>
          <div class="event-location">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            ${event.venue}, ${event.location || 'TBA'}
          </div>
          <div class="event-stats">
            <div class="event-stat">
              <span class="event-stat-label">Capacity</span>
              <span class="event-stat-value">${event.capacity}</span>
            </div>
            <div class="event-stat">
              <span class="event-stat-label">Type</span>
              <span class="event-stat-value">${event.is_hybrid ? 'Hybrid' : 'In-Person'}</span>
            </div>
            <div class="event-stat">
              <span class="event-stat-label">Status</span>
              <span class="event-stat-value">✓ ${event.approval_status}</span>
            </div>
          </div>
          <div class="event-footer">
            <button class="btn-secondary" onclick="viewEventDetails(${event.event_id})">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              View Details
            </button>
            <button class="btn-secondary" onclick="openCommunityChat(${event.event_id})">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              Community
            </button>
            <button class="btn-primary" onclick="openRegistrationModal(${event.event_id}, '${event.title}')">
              Buy Tickets
            </button>
          </div>
        </div>
      </div>
    `;

  } catch (error) {
    console.error('Error loading featured event:', error);
    featuredContainer.innerHTML = `
      <p style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">
        Unable to load featured event
      </p>
    `;
  }
}

/**
 * Load events from API
 */
async function loadEvents() {
  const grid = document.getElementById('eventsGrid');
  // Add a guard clause to ensure the element exists before proceeding.
  if (!grid) return;

  try {
    // Show loading
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 4rem;"><h3>Loading events...</h3></div>';

    // Fetch events from API
    const response = await EventsAPI.getEvents({ status: 'approved' });
    allEvents = response.events || [];

    // Render events
    renderEvents();

  } catch (error) {
    console.error('Error loading events:', error);
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem;">
        <h3 style="color: var(--color-text-secondary);">Unable to load events</h3>
        <p style="color: var(--color-text-secondary); margin-top: 1rem;">${error.message}</p>
        <button class="btn-primary" style="margin-top: 1rem;" onclick="loadEvents()">Retry</button>
      </div>
    `;
  }
}

/**
 * Render events to the grid
 */
function renderEvents(eventsToRender = null) {
  const grid = document.getElementById('eventsGrid');
  const sourceEvents = eventsToRender !== null ? eventsToRender : allEvents;

  const displayedEvents = currentFilter === 'all' || eventsToRender !== null
    ? sourceEvents
    : sourceEvents.filter((e) => e.category_id === parseInt(currentFilter));

  if (displayedEvents.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem;">
        <h3 style="color: var(--color-text-secondary);">${eventsToRender !== null ? 'No search results found' : 'No events found'}</h3>
        <p style="color: var(--color-text-secondary); margin-top: 1rem;">Try a different filter</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = displayedEvents
    .map((event) => {
      // Format date and time
      const formattedDate = Utils.formatDate(event.date || event.event_date, event.time || event.event_time);

      // Get category name from cultural_tags or use default
      const category = event.cultural_tags && event.cultural_tags.length > 0
        ? Utils.escapeHtml(event.cultural_tags[0])
        : 'Event';

      // Determine badge
      const badge = event.approval_status === 'approved' ? 'Featured' : '';

      // Use placeholder image if none provided
      const image = Utils.escapeHtml(event.image || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&h=400&fit=crop');

      // Escape HTML in event data
      const title = Utils.escapeHtml(event.title);
      const venue = Utils.escapeHtml(event.venue);
      const location = Utils.escapeHtml(event.location || 'TBA');

      const isFavorited = event.is_favorited === 1 || event.is_favorited === '1' || event.is_favorited === true;
      const heartFill = isFavorited ? 'red' : 'none';
      const heartStroke = isFavorited ? 'red' : 'currentColor';

      const encodedTitle = encodeURIComponent(title);
      const encodedUrl = encodeURIComponent(window.location.href);

      return `
        <div class="event-card" data-category="${event.category_id}">
          <div class="event-image">
            <img src="${image}" alt="${event.title}">
            ${badge ? `<span class="event-badge">${badge}</span>` : ''}
            <span class="event-category">${category}</span>
            <button class="btn-icon favorite-btn" onclick="toggleFavorite(event, ${event.event_id})" style="position: absolute; top: 10px; right: 10px; background: rgba(255,255,255,0.8); border-radius: 50%; padding: 5px; cursor: pointer; border: none; z-index: 10;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="${heartFill}" stroke="${heartStroke}" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
            </button>
          </div>
          <div class="event-content">
            <h3 class="event-title">${title}</h3>
            <div class="event-date">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              ${formattedDate}
            </div>
            <div class="event-location">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
              ${venue}, ${location}
            </div>
            <div class="event-stats">
              <div class="event-stat">
                <span class="event-stat-label">Capacity</span>
                <span class="event-stat-value">${event.capacity}</span>
              </div>
              <div class="event-stat">
                <span class="event-stat-label">Type</span>
                <span class="event-stat-value">${event.is_hybrid ? 'Hybrid' : 'In-Person'}</span>
              </div>
              <div class="event-stat">
                <span class="event-stat-label">Status</span>
                <span class="event-stat-value">✓ ${event.approval_status}</span>
              </div>
            </div>
            <div class="event-footer" style="flex-wrap: wrap; gap: 0.5rem;">
               <div style="display: flex; gap: 0.5rem; width: 100%; justify-content: flex-end; margin-bottom: 0.5rem;">
                  <a href="https://wa.me/?text=${encodedTitle}%20${encodedUrl}" target="_blank" class="btn-icon" title="Share on WhatsApp" style="color: var(--color-text-primary);">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                  </a>
                  <a href="https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}" target="_blank" class="btn-icon" title="Share on Twitter" style="color: var(--color-text-primary);">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"></path></svg>
                  </a>
              </div>
              <button class="btn-secondary" onclick="viewEventDetails(${event.event_id})">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
                Details
              </button>
              <button class="btn-secondary" onclick="openCommunityChat(${event.event_id})">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                Community
              </button>
              <button class="btn-primary" onclick="openRegistrationModal(${event.event_id}, '${title}')">
                Buy Tickets
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

async function toggleFavorite(e, eventId) {
  // Prevent default behavior if e is defined
  if (e && e.preventDefault) e.preventDefault();
  if (e && e.stopPropagation) e.stopPropagation();

  if (!AuthAPI.isAuthenticated()) {
    alert('Please login to save favorites.');
    return;
  }

  try {
    const response = await EventsAPI.toggleFavorite(eventId);
    Utils.showNotification(response.message, 'success');

    // Refresh events to update UI
    if (typeof loadEvents === 'function') {
      loadEvents();
    } else {
      window.location.reload();
    }

  } catch (error) {
    console.error('Error toggling favorite:', error);
    Utils.showNotification(error.message, 'error');
  }
}
window.toggleFavorite = toggleFavorite;

/**
 * Filter events by category
 */
async function filterEvents(category, event) {
  currentFilter = category;
  const grid = document.getElementById('eventsGrid');

  // Update active button
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.classList.remove('active');
  });

  // Find and activate the clicked button
  const clickedBtn = event.target.closest('.filter-btn');
  if (clickedBtn) {
    clickedBtn.classList.add('active');
  }

  // Show loading state
  grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 4rem;"><h3>Loading events...</h3></div>';

  try {
    const filters = { status: 'approved' };
    if (category !== 'all') {
      filters.category_id = category;
    }
    const response = await EventsAPI.getEvents(filters);
    allEvents = response.events || [];
    renderEvents();
  } catch (error) {
    console.error('Error filtering events:', error);
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem;">
        <h3 style="color: var(--color-text-secondary);">Unable to load events</h3>
      </div>
    `;
  }
}

/**
 * Search events with debouncing and error handling
 */
async function searchEvents() {
  const query = document.getElementById('searchInput').value.trim();
  const grid = document.getElementById('eventsGrid');

  // Clear previous timeout
  if (window.searchTimeout) {
    clearTimeout(window.searchTimeout);
  }

  if (!query) {
    renderEvents();
    return;
  }

  // Show loading state
  grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 4rem;"><h3>Searching...</h3></div>';

  // Debounce the search
  window.searchTimeout = setTimeout(async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

      const response = await EventsAPI.searchEvents(query, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!response || !response.events) {
        throw new Error('Invalid response format');
      }

      // Render search results directly without overwriting allEvents
      const searchGrid = document.getElementById('eventsGrid');
      const searchResults = response.events || [];
      renderEvents(searchResults); // Pass search results to render function

    } catch (error) {
      console.error('Search error:', error);
      if (error.name === 'AbortError') {
        Utils.showNotification('Search timed out. Please try again.', 'error');
      } else {
        Utils.showNotification('Search failed. Please try again.', 'error');
      }
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem;">
          <h3 style="color: var(--color-text-secondary);">Search failed</h3>
          <p style="color: var(--color-text-secondary); margin-top: 1rem;">${error.message}</p>
          <button class="btn-primary" style="margin-top: 1rem;" onclick="searchEvents()">Retry</button>
        </div>
      `;
    }
  }, 300); // Debounce for 300ms
}

/**
 * View event details
 */
async function viewEventDetails(eventId) {
  // Create and show a loading state in the modal
  const modalOverlay = createDetailModal('Loading event...', '<div class="loading-spinner"></div>');
  document.body.appendChild(modalOverlay);

  try {
    const { event } = await EventsAPI.getEvent(eventId);

    const culturalTags = event.cultural_tags ? event.cultural_tags.map(tag => `<span class="detail-tag">${Utils.escapeHtml(tag)}</span>`).join('') : 'N/A';
    const formattedDate = Utils.formatDate(event.date || event.event_date, event.time || event.event_time);
    const image = Utils.escapeHtml(event.image || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&h=400&fit=crop');

    const modalContent = `
      <div class="detail-modal-content">
        <img src="${image}" alt="${Utils.escapeHtml(event.title)}" class="detail-modal-image">
        <div class="detail-modal-body">
          <div class="detail-tags">${culturalTags}</div>
          <p class="detail-description">${Utils.escapeHtml(event.description)}</p>
          <div class="detail-grid">
            <div><strong>📅 Date & Time</strong><p>${formattedDate}</p></div>
            <div><strong>📍 Location</strong><p>${Utils.escapeHtml(event.venue)}, ${Utils.escapeHtml(event.location)}</p></div>
            <div><strong>👥 Capacity</strong><p>${event.capacity}</p></div>
            <div><strong>🎟️ Type</strong><p>${event.is_hybrid ? 'Hybrid Event' : 'In-Person Event'}</p></div>
          </div>

          <div class="reviews-section" style="margin-top: 2rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h4>Venue Reviews (${Utils.escapeHtml(event.venue)})</h4>
                <button class="btn-secondary btn-sm" onclick="openReviewModal(${event.event_id}, ${event.event_id}, 'venue', 'Venue')">Write Review</button>
            </div>
            <div id="venueReviews-${event.event_id}">Loading reviews...</div>
          </div>

          <div class="reviews-section" style="margin-top: 2rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h4>Organizer Reviews (${Utils.escapeHtml(event.organizer)})</h4>
                <button class="btn-secondary btn-sm" onclick="openReviewModal(${event.event_id}, ${event.organizer_id}, 'organizer', 'Organizer')">Write Review</button>
            </div>
            <div id="organizerReviews-${event.event_id}">Loading reviews...</div>
          </div>

        </div>
        <div class="detail-modal-footer">
            <button class="btn-secondary" onclick="openCommunityChat(${event.event_id})">Community</button>
            ${userTickets.some(t => t.event_id == event.event_id)
        ? `<button class="btn-primary" onclick="window.location.href='dashboard.html'">View My Ticket</button>`
        : `<button class="btn-primary" onclick="openRegistrationModal(${event.event_id}, '${Utils.escapeHtml(event.title)}'); document.body.removeChild(this.closest('.modal-overlay'));">Buy Tickets</button>`
      }
        </div>
      </div>
    `;

    // Update modal with event details
    modalOverlay.querySelector('.modal-title').textContent = Utils.escapeHtml(event.title);
    modalOverlay.querySelector('.modal-body').innerHTML = modalContent;

    // Load reviews
    loadReviews(event.event_id, event.event_id, 'venue', `venueReviews-${event.event_id}`);
    loadReviews(event.event_id, event.organizer_id, 'organizer', `organizerReviews-${event.event_id}`);

  } catch (error) {
    console.error('Error loading event details:', error);
    Utils.showNotification('Unable to load event details', 'error');
    // Remove modal on error
    document.body.removeChild(modalOverlay);
  }
}

/**
 * Helper to create a detail modal
 */
function createDetailModal(title, content) {
  const modalOverlay = document.createElement('div');
  modalOverlay.className = 'modal-overlay active';
  modalOverlay.innerHTML = `
        <div class="modal detail-modal">
            <div class="modal-header">
                <h3 class="modal-title">${title}</h3>
                <button class="close-modal" onclick="this.closest('.modal-overlay').remove()">×</button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
        </div>
    `;
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) modalOverlay.remove();
  });
  return modalOverlay;
}

/**
 * Open community chat room for an event
 */
function openCommunityChat(eventId) {
  // Navigate to event community page with event ID as query parameter
  window.location.href = `event-community.html?event_id=${eventId}`;
}

/**
 * Open a modal for the user to submit their transaction ID.
 */
async function openRegistrationModal(eventId, eventTitle) {
  if (!AuthAPI.isAuthenticated()) {
    Utils.showNotification('Please log in to register for an event.', 'error');
    return;
  }

  const modal = createDetailModal(`Register for: ${eventTitle}`, '<div class="loading-spinner"></div>');
  document.body.appendChild(modal);

  try {
    const response = await EventsAPI.getEventTickets(eventId);
    const tickets = response.tickets || [];

    if (tickets.length === 0) {
      modal.querySelector('.modal-body').innerHTML = '<p style="text-align:center; color:var(--color-text-secondary);">Tickets for this event are not available yet.</p>';
      return;
    }

    const ticketOptions = tickets.map(t => `<option value="${t.type}" data-price="${t.price}">${t.type} - GH₵${parseFloat(t.price).toFixed(2)}</option>`).join('');

    const modalContent = `
            <p style="color: var(--color-text-secondary); margin-bottom: 1.5rem;">
                Select your ticket and pay instantly with Mobile Money.
            </p>
            <form id="transactionForm" onsubmit="handleRegistrationSubmit(event, ${eventId})">
                <label for="ticketType" class="form-label">1. Select Ticket Type</label>
                <select id="ticketType" class="ticket-type-select" onchange="updatePaymentAmount()">
                    ${ticketOptions}
                </select>

                <label for="ticketQuantity" class="form-label" style="margin-top: 1rem;">2. Quantity</label>
                <select id="ticketQuantity" class="ticket-type-select" onchange="updatePaymentAmount()">
                    ${[1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}">${n}</option>`).join('')}
                </select>

                <div style="margin-bottom: 1.5rem; margin-top: 1.5rem;">
                    <strong style="color: var(--color-text);">Total Amount to Pay:</strong>
                    <span id="paymentAmount" style="font-size: 1.5rem; font-weight: 700; color: var(--color-primary); display: block;">GH₵${parseFloat(tickets[0].price).toFixed(2)}</span>
                </div>

                <label for="paymentMethod" class="form-label">3. Select Payment Method</label>
                <select id="paymentMethod" class="ticket-type-select">
                    <option value="MTN MoMo">MTN MoMo</option>
                    <option value="Vodafone Cash">Vodafone Cash</option>
                    <option value="AirtelTigo Money">AirtelTigo Money</option>
                </select>

                <label for="momoNumber" class="form-label">4. Enter Mobile Number</label>
                <input type="tel" id="momoNumber" class="transaction-input" placeholder="024xxxxxxx" pattern="[0-9]{10}" required>
                
                <button type="submit" class="btn-primary" style="width: 100%; margin-top: 1.5rem;">Pay & Confirm</button>
            </form>
        `;
    modal.querySelector('.modal-body').innerHTML = modalContent;

  } catch (error) {
    console.error("Error loading ticket types:", error);
    modal.querySelector('.modal-body').innerHTML = '<p style="text-align:center; color:var(--color-text-secondary);">Could not load ticket information. Please try again.</p>';
  }
}

/**
 * Handle the submission of the transaction ID form.
 */
/**
 * Handle the submission of the transaction ID form.
 */
async function handleRegistrationSubmit(domEvent, eventId) {
  domEvent.preventDefault();
  const form = domEvent.target;
  const momoNumber = form.querySelector('#momoNumber').value;
  const ticketType = form.querySelector('#ticketType').value;
  const quantity = parseInt(form.querySelector('#ticketQuantity').value);
  const paymentMethod = form.querySelector('#paymentMethod').value;

  // 1. Close the registration modal
  const regModal = form.closest('.modal-overlay');
  if (regModal) regModal.remove();

  // 2. Open the Processing Modal
  const processingModal = document.createElement('div');
  processingModal.className = 'modal-overlay active';
  processingModal.innerHTML = `
    <div class="modal-container" style="text-align:center; max-width:400px;">
        <div class="modal-header">
            <h3>Processing Payment</h3>
        </div>
        <div class="modal-body">
            <div class="loading-spinner" style="margin: 2rem auto;"></div>
            <p style="font-size: 1.1rem; font-weight: 500;">Please check your phone!</p>
            <p style="color: var(--color-text-secondary); margin-bottom: 1rem;">
                Dial *170# or verify the prompt on <strong>${momoNumber}</strong>
            </p>
            <div style="background: rgba(212, 175, 55, 0.1); padding: 0.5rem; border-radius: 4px; color: var(--color-primary);">
                Confirming in <span id="popupTimer">5</span>s...
            </div>
        </div>
    </div>
  `;
  document.body.appendChild(processingModal);

  // 3. Start Timer
  let seconds = 5;
  const timerInterval = setInterval(() => {
    seconds--;
    const timerEl = processingModal.querySelector('#popupTimer');
    if (timerEl) timerEl.textContent = seconds;
  }, 1000);

  // 4. Auto-Confirm after 5s
  setTimeout(async () => {
    clearInterval(timerInterval);

    // Generate a mock transaction ID
    const mockTxId = 'MOMO-' + Math.floor(Math.random() * 1000000000);

    try {
      const response = await EventsAPI.registerForEvent(eventId, mockTxId, ticketType, quantity);

      // Show Success State
      processingModal.querySelector('.modal-body').innerHTML = `
            <div style="color: #4CAF50; font-size: 3rem; margin-bottom: 1rem;">✓</div>
            <h3 style="margin-bottom: 0.5rem;">Payment Successful!</h3>
            <p style="color: var(--color-text-secondary);">Your ticket has been confirmed.</p>
        `;

      // Close after 2s
      setTimeout(() => {
        processingModal.remove();

        // Refresh logic
        if (AuthAPI.isAuthenticated()) {
          EventsAPI.getMyTickets().then(resp => {
            userTickets = resp.tickets || [];
            // Show success notification after modal closes
            Utils.showNotification('Ticket added to your collection', 'success');
          }).catch(console.error);
        }
      }, 2000);

    } catch (error) {
      console.error('Registration submission error:', error);
      processingModal.querySelector('.modal-body').innerHTML = `
            <div style="color: #F44336; font-size: 3rem; margin-bottom: 1rem;">✕</div>
            <h3 style="margin-bottom: 0.5rem;">Payment Failed</h3>
            <p style="color: var(--color-text-secondary);">${error.message || 'Please try again.'}</p>
            <button class="btn-primary" onclick="this.closest('.modal-overlay').remove()">Close</button>
        `;
    }
  }, 5000);
}

/**
 * Updates the displayed payment amount when a ticket type is selected.
 */
/**
 * Updates the displayed payment amount when ticket type or quantity changes.
 */
function updatePaymentAmount() {
  const typeSelect = document.getElementById('ticketType');
  const quantitySelect = document.getElementById('ticketQuantity');
  const amountDisplay = document.getElementById('paymentAmount');

  if (typeSelect && quantitySelect && amountDisplay) {
    const selectedOption = typeSelect.options[typeSelect.selectedIndex];
    const price = parseFloat(selectedOption.dataset.price);
    const quantity = parseInt(quantitySelect.value);
    const total = price * quantity;

    amountDisplay.textContent = `GH₵${total.toFixed(2)}`;
  }
}
/**
 * Update cart count badge
 */
function updateCartCount() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  const badge = document.getElementById('cartCount');
  if (badge) {
    badge.textContent = count;
  }
}

/**
 * Update cart display in modal
 */
function updateCartDisplay() {
  const cartItems = document.getElementById('cartItems');
  const cartTotal = document.getElementById('cartTotal');

  if (!cartItems || !cartTotal) return;

  if (cart.length === 0) {
    cartItems.innerHTML = '<p style="text-align: center; color: var(--color-text-secondary); padding: 2rem;">Your cart is empty</p>';
    cartTotal.style.display = 'none';
  } else {
    cartItems.innerHTML = cart
      .map(
        (item) => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.title}" class="cart-item-image">
          <div class="cart-item-details">
            <div class="cart-item-title">${item.title}</div>
            <div class="cart-item-price">GH₵${item.price} × ${item.quantity}</div>
            <div class="quantity-control">
              <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">−</button>
              <span style="color: var(--color-text); font-weight: 600;">${item.quantity}</span>
              <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
              <button class="quantity-btn" style="margin-left: auto;" onclick="removeFromCart(${item.id})">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      `
      )
      .join('');

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    document.getElementById('totalAmount').textContent = `GH₵${total.toFixed(2)}`;
    cartTotal.style.display = 'block';
  }
}

/**
 * Update item quantity in cart
 */
function updateQuantity(id, change) {
  const item = cart.find((item) => item.id === id);
  if (item) {
    item.quantity += change;
    if (item.quantity <= 0) {
      removeFromCart(id);
    } else {
      updateCartCount();
      updateCartDisplay();
    }
  }
}

/**
 * Remove item from cart
 */
function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  updateCartCount();
  updateCartDisplay();
  Utils.showNotification('✓ Removed from cart', 'success');
}

/**
 * Toggle cart modal
 */
function toggleCart() {
  const modal = document.getElementById('cartModal');
  if (modal) {
    modal.classList.toggle('active');
    if (modal.classList.contains('active')) {
      updateCartDisplay();
    }
  }
}

/**
 * Checkout process
 */
function checkout() {
  if (cart.length === 0) {
    Utils.showNotification('Your cart is empty', 'error');
    return;
  }

  // Check guest mode restrictions
  if (GuestManager.isGuestMode()) {
    const canBuy = GuestManager.checkAccess('buyTickets');
    if (!canBuy) {
      return; // Guest manager will show upgrade prompt
    }
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = cart.reduce((count, item) => count + item.quantity, 0);

  // Check if user is authenticated
  if (!AuthAPI.isAuthenticated() && !GuestManager.isGuestMode()) {
    if (confirm('You need to login or continue as guest to checkout. Go to login page?')) {
      window.location.href = 'login.html';
    }
    return;
  }

  // TODO: Implement actual payment integration
  alert(
    `🎉 Proceeding to Checkout\n\nItems: ${itemCount} ticket(s)\nTotal: GH₵${total.toFixed(2)}\n\nYou will be redirected to secure payment gateway.\n\nPayment Methods:\n• MTN MoMo\n• Vodafone Cash\n• AirtelTigo Money\n• Credit/Debit Card`
  );

  // Simulate successful checkout
  setTimeout(() => {
    cart = [];
    updateCartCount();
    toggleCart();
    Utils.showNotification('✓ Order placed successfully! Check your email for tickets.', 'success');
  }, 1000);
}

/**
 * Setup event listeners
 */
function setupEventListeners() {

  // Close modal on outside click
  const cartModalEl = document.getElementById('cartModal');
  if (cartModalEl) {
    cartModalEl.addEventListener('click', function (e) {
      if (e.target === this) {
        toggleCart();
      }
    });
  }

  // Search on Enter key
  const searchInputEl = document.getElementById('searchInput');
  if (searchInputEl) {
    searchInputEl.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') {
        searchEvents();
      }
    });
  }
}

/**
 * Show My Tickets information
 */
async function showMyTicketsInfo(event) {
  event.preventDefault();

  // Check if user is logged in
  if (AuthAPI.isAuthenticated()) {
    const modalOverlay = createDetailModal('My Tickets', '<div class="loading-spinner"></div>');
    document.body.appendChild(modalOverlay);

    try {
      const response = await EventsAPI.getMyTickets();
      const tickets = response.tickets || [];

      if (tickets.length === 0) {
        modalOverlay.querySelector('.modal-body').innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">You have not purchased any tickets yet.</p>';
        return;
      }

      // Group tickets by event to handle numbering
      const grouped = {};
      tickets.forEach(t => {
        if (!grouped[t.event_id]) grouped[t.event_id] = [];
        grouped[t.event_id].push(t);
      });

      const ticketsHtml = Object.values(grouped).flatMap(group =>
        group.map((ticket, index) => {
          const image = Utils.escapeHtml(ticket.event_image || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=100&h=100&fit=crop');
          const numberingBadge = group.length > 1 ? `<span style="background: var(--color-primary); color: #fff; padding: 2px 6px; border-radius: 4px; font-size: 0.8rem; margin-left: 8px;">Ticket #${index + 1}</span>` : '';

          return `
                      <div class="ticket-card" onclick="viewEventDetails(${ticket.event_id})">
                          <img src="${image}" alt="${Utils.escapeHtml(ticket.event_title)}" class="ticket-image">
                          <div class="ticket-details">
                              <h4>${Utils.escapeHtml(ticket.event_title)} ${numberingBadge}</h4>
                              <p>📅 ${Utils.formatDate(ticket.event_date, ticket.event_time)}</p>
                              <p>📍 ${Utils.escapeHtml(ticket.venue)}</p>
                          </div>
                      </div>
                  `;
        })
      ).join('');

      modalOverlay.querySelector('.modal-body').innerHTML = `<div class="my-tickets-list">${ticketsHtml}</div>`;

    } catch (error) {
      console.error('Error fetching my tickets:', error);
      modalOverlay.querySelector('.modal-body').innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">Could not load your tickets. Please try again later.</p>';
    }
  } else {
    Utils.showNotification('Please log in to view your tickets.', 'error');
  }
}

/**
 * Show Support information
 */
function showSupportInfo(event) {
  event.preventDefault();
  Utils.showNotification('For support, please email: support@prestigeevents.com', 'info');
}
/**
 * Load reviews for a target
 */
async function loadReviews(eventId, targetId, type, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    const response = await ReviewsAPI.getReviews({ event_id: eventId, target_id: targetId, type: type });
    const reviews = response.reviews || [];

    if (reviews.length === 0) {
      container.innerHTML = '<p style="color: var(--color-text-secondary); font-style: italic;">No reviews yet.</p>';
      return;
    }

    const reviewsHtml = reviews.map(review => `
            <div class="review-card">
                <div class="review-header">
                    <div class="review-user">
                        <div class="review-avatar">${review.full_name.charAt(0).toUpperCase()}</div>
                        <span class="review-name">${Utils.escapeHtml(review.full_name)}</span>
                    </div>
                    <div class="review-rating">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</div>
                </div>
                <p class="review-comment">${Utils.escapeHtml(review.comment)}</p>
                <div class="review-date">${new Date(review.created_at).toLocaleDateString()}</div>
            </div>
        `).join('');

    container.innerHTML = `<div class="reviews-list">${reviewsHtml}</div>`;

  } catch (error) {
    console.error('Error loading reviews:', error);
    container.innerHTML = '<p style="color: var(--color-text-secondary);">Could not load reviews.</p>';
  }
}

/**
 * Open review submission modal
 */
function openReviewModal(eventId, targetId, type, title) {
  if (!AuthAPI.isAuthenticated()) {
    Utils.showNotification('Please log in to write a review.', 'error');
    return;
  }

  const modalContent = `
        <form id="reviewForm" onsubmit="handleReviewSubmit(event, ${eventId}, ${targetId}, '${type}')">
            <div class="form-group">
                <label class="form-label">Rating</label>
                <div class="star-rating">
                    <input type="radio" id="star5" name="rating" value="5" /><label for="star5">★</label>
                    <input type="radio" id="star4" name="rating" value="4" /><label for="star4">★</label>
                    <input type="radio" id="star3" name="rating" value="3" /><label for="star3">★</label>
                    <input type="radio" id="star2" name="rating" value="2" /><label for="star2">★</label>
                    <input type="radio" id="star1" name="rating" value="1" /><label for="star1">★</label>
                </div>
            </div>
            <div class="form-group">
                <label for="reviewComment" class="form-label">Comment</label>
                <textarea id="reviewComment" class="form-input" rows="4" placeholder="Share your experience..." required></textarea>
            </div>
            <button type="submit" class="btn-primary" style="width: 100%;">Submit Review</button>
        </form>
    `;

  const modal = createDetailModal(`Review ${title}`, modalContent);
  document.body.appendChild(modal);
}

/**
 * Handle review submission
 */
async function handleReviewSubmit(event, eventId, targetId, type) {
  event.preventDefault();
  const form = event.target;
  const submitBtn = form.querySelector('button[type="submit"]');

  const ratingEl = form.querySelector('input[name="rating"]:checked');
  if (!ratingEl) {
    Utils.showNotification('Please select a rating.', 'error');
    return;
  }
  const rating = parseInt(ratingEl.value);
  const comment = form.querySelector('#reviewComment').value;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    await ReviewsAPI.submitReview({
      event_id: eventId,
      target_id: targetId,
      type: type,
      rating: rating,
      comment: comment
    });

    Utils.showNotification('Review submitted successfully!', 'success');
    form.closest('.modal-overlay').remove();

    // Reload reviews if the container exists in the current view (e.g. if we are in detail view)
    // This is a bit tricky since the detail modal might be covered or we need to find the right container.
    // For now, we just close. The user will see it next time they open details.

  } catch (error) {
    console.error('Review submission error:', error);
    Utils.showNotification(error.message || 'Failed to submit review.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Review';
  }
}

/**
 * Setup hamburger menu toggle
 */
const hamburger = document.getElementById('hamburgerMenu');
const navMenu = document.getElementById('navMenuContainer');

if (hamburger && navMenu) {
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navMenu.classList.toggle('active');
  });

  // Close menu when clicking outside
  document.addEventListener('click', function (event) {
    const isClickInsideNav = navMenu.contains(event.target);
    const isClickOnHamburger = hamburger.contains(event.target);
    if (!isClickInsideNav && !isClickOnHamburger && navMenu.classList.contains('active')) {
      hamburger.classList.remove('active');
      navMenu.classList.remove('active');
    }
  });
}
