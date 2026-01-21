/**
 * Organizer Dashboard Script
 */
let charts = {};
document.addEventListener('DOMContentLoaded', async () => {
    if (!AuthAPI.isAuthenticated()) {
        window.location.href = '../public/login.html';
        return;
    }
    const user = AuthAPI.getCurrentUser();
    if (user.role !== 'organizer' && user.role !== 'admin') {
        alert('Access Denied. Organizer privileges required.');
        window.location.href = '../public/index.html';
        return;
    }

    // Initialize the dashboard
    await initializeDashboard(user);
    setupEventListeners();
    initializeCalendar();
});

async function initializeDashboard(user) {
    // 2. Populate user-specific information
    document.querySelector('.hero-title').textContent = `Welcome back, ${user.full_name || user.email}`;
    // You can also update the profile picture here if you have one

    // 3. Load dynamic data
    await loadStats();
    await loadMyEvents();
}

async function loadStats() {
    try {
        const stats = await OrganizerAPI.getStats();
        document.getElementById('activeEventsStat').textContent = stats.active_events;
        document.getElementById('totalGuestsStat').textContent = stats.total_guests;

        // Format revenue: if > 1000 use K format
        const revenue = stats.total_revenue;
        const formattedRevenue = revenue >= 1000
            ? `GH₵${(revenue / 1000).toFixed(1)}K`
            : `GH₵${revenue.toFixed(0)}`;
        document.getElementById('totalRevenueStat').textContent = formattedRevenue;

        // Populate analytics section with real data
        const analyticsRevenue = document.getElementById('analyticsRevenue');
        const analyticsViews = document.getElementById('analyticsViews');
        const analyticsTickets = document.getElementById('analyticsTickets');

        if (analyticsRevenue) analyticsRevenue.textContent = formattedRevenue;
        if (analyticsViews) analyticsViews.textContent = stats.total_bookings || 0;
        if (analyticsTickets) analyticsTickets.textContent = stats.tickets_sold || 0;

        // Update trends (calculate from available data)
        const trend1 = document.getElementById('analyticsTrend1');
        const trend2 = document.getElementById('analyticsTrend2');
        const trend3 = document.getElementById('analyticsTrend3');

        if (trend1) trend1.textContent = `${stats.active_events} active events`;
        if (trend2) trend2.textContent = `${stats.total_bookings || 0} total bookings`;
        if (trend3) trend3.textContent = `${stats.tickets_sold || 0} tickets sold`;

        // Initialize charts if on analytics section or available
        initCharts(stats);

    } catch (error) {
        console.error('Failed to load stats:', error);
        document.getElementById('activeEventsStat').textContent = 'N/A';
        document.getElementById('totalGuestsStat').textContent = 'N/A';
        document.getElementById('totalRevenueStat').textContent = 'N/A';
    }
}

function initCharts(stats) {
    const revenueCtx = document.getElementById('revenueChart')?.getContext('2d');
    const typeCtx = document.getElementById('ticketTypeChart')?.getContext('2d');

    if (!revenueCtx || !stats.monthly_revenue) return;

    // Destroy existing charts if they exist
    if (charts.revenue) charts.revenue.destroy();
    if (charts.types) charts.types.destroy();

    const labels = stats.monthly_revenue.map(d => d.month);
    const data = stats.monthly_revenue.map(d => d.amount);

    charts.revenue = new Chart(revenueCtx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue (GH₵)',
                data: data,
                borderColor: '#d4af37',
                backgroundColor: 'rgba(212, 175, 55, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#a0a0a0' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#a0a0a0' }
                }
            }
        }
    });

    // Ticket Types Chart - Use real data from API
    if (typeCtx && stats.ticket_types && stats.ticket_types.length > 0) {
        const ticketLabels = stats.ticket_types.map(t => t.type);
        const ticketData = stats.ticket_types.map(t => parseInt(t.sold) || 0);
        const ticketColors = {
            'VIP': '#d4af37',
            'Regular': '#ffffff',
            'Group': '#a0a0a0'
        };
        const backgroundColors = ticketLabels.map(label => ticketColors[label] || '#888888');

        charts.types = new Chart(typeCtx, {
            type: 'doughnut',
            data: {
                labels: ticketLabels,
                datasets: [{
                    data: ticketData,
                    backgroundColor: backgroundColors,
                    borderColor: '#000000',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#ffffff' }
                    }
                }
            }
        });
    } else {
        // Fallback if no ticket data available
        charts.types = new Chart(typeCtx, {
            type: 'doughnut',
            data: {
                labels: ['No Data'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['#555555'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#ffffff' }
                    }
                }
            }
        });
    }
}

async function loadMyEvents() {
    const grid = document.getElementById('eventsGrid');
    grid.innerHTML = '<p>Loading your events...</p>';

    try {
        const response = await EventsAPI.getMyEvents();
        const events = response.events || [];

        if (events.length === 0) {
            grid.innerHTML = '<p>You have not created any events yet. Click "Create New Event" to get started!</p>';
            return;
        }

        grid.innerHTML = events.map(event => renderEventCard(event)).join('');

    } catch (error) {
        console.error('Failed to load events:', error);
        grid.innerHTML = `<p>Error loading events: ${error.message}</p>`;
    }
}

function renderEventCard(event) {
    const image = event.image || 'https://images.unsplash.com/photo-1519167758481-83f29da8ee31?w=600&h=400&fit=crop';
    const statusClass = event.approval_status === 'approved' ? 'confirmed' : 'pending';
    const statusText = event.approval_status.charAt(0).toUpperCase() + event.approval_status.slice(1);

    return `
        <div class="event-card">
            <img src="${image}" alt="${event.title}" class="event-image">
            <div class="event-content">
                <div class="event-header">
                    <h3 class="event-title">${event.title}</h3>
                    <span class="event-status ${statusClass}">${statusText}</span>
                </div>
                <div class="event-details">
                    <div class="event-detail">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M13 2.66667H3C2.26362 2.66667 1.66667 3.26362 1.66667 4V14C1.66667 14.7364 2.26362 15.3333 3 15.3333H13C13.7364 15.3333 14.3333 14.7364 14.3333 14V4C14.3333 3.26362 13.7364 2.66667 13 2.66667Z" stroke="currentColor" stroke-width="1.5"/><path d="M11 1.33333V4M5 1.33333V4M1.66667 6.66667H14.3333" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                        ${new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div class="event-detail">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke="currentColor" stroke-width="1.5"/><path d="M8 4V8L10.6667 9.33333" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                        ${event.time.substring(0, 5)}
                    </div>
                    <div class="event-detail">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M14 6.66667C14 11.3333 8 15.3333 8 15.3333C8 15.3333 2 11.3333 2 6.66667C2 5.07101 2.63214 3.54019 3.75736 2.41497C4.88258 1.28976 6.4087 0.666672 8 0.666672C9.5913 0.666672 11.1174 1.28976 12.2426 2.41497C13.3679 3.54019 14 5.07101 14 6.66667Z" stroke="currentColor" stroke-width="1.5"/><path d="M8 8.66667C9.10457 8.66667 10 7.77124 10 6.66667C10 5.5621 9.10457 4.66667 8 4.66667C6.89543 4.66667 6 5.5621 6 6.66667C6 7.77124 6.89543 8.66667 8 8.66667Z" stroke="currentColor" stroke-width="1.5"/></svg>
                        ${event.venue}
                    </div>
                </div>
                <div class="event-footer">
                    <div class="event-guests">
                        <!-- Guest avatars can be implemented later -->
                    </div>
                    <button class="btn-secondary" onclick="manageEvent(${event.event_id})">Manage Event</button>
                </div>
            </div>
        </div>
    `;
}

function manageEvent(eventId) {
    // Navigate to the detailed event management page
    window.location.href = `manage-event.html?event_id=${eventId}`;
}

function setupEventListeners() {
    // Setup listeners if needed
}

function openCreateEventModal() {
    const formHtml = `
        <form id="createEventForm" onsubmit="handleCreateEventSubmit(event)">
            <div class="form-group">
                <label for="createTitle" class="form-label">Event Title</label>
                <input type="text" id="createTitle" class="form-input" placeholder="e.g., Summer Gala 2025" required>
            </div>
            <div class="form-group">
                <label for="createDescription" class="form-label">Description</label>
                <textarea id="createDescription" class="form-input" rows="4" placeholder="Describe your event..." required></textarea>
            </div>
            <div class="form-group">
                <label for="createDate" class="form-label">Date</label>
                <input type="date" id="createDate" class="form-input" required>
            </div>
            <div class="form-group">
                <label for="createTime" class="form-label">Time</label>
                <input type="time" id="createTime" class="form-input" required>
            </div>
            <div class="form-group">
                <label for="createVenue" class="form-label">Venue</label>
                <input type="text" id="createVenue" class="form-input" placeholder="e.g., Grand Ballroom" required>
            </div>
            <div class="form-group">
                <label for="createLocation" class="form-label">City/Location</label>
                <input type="text" id="createLocation" class="form-input" placeholder="e.g., Accra">
            </div>
            <div class="form-group">
                <label for="createCapacity" class="form-label">Capacity</label>
                <input type="number" id="createCapacity" class="form-input" placeholder="e.g., 500" min="1" required>
            </div>
            <div class="form-group">
                <label for="createImage" class="form-label">Image URL</label>
                <input type="url" id="createImage" class="form-input" placeholder="https://example.com/image.jpg">
            </div>
            <div class="form-group">
                <label for="createIsHybrid" class="form-label">Hybrid Event</label>
                <input type="checkbox" id="createIsHybrid">
            </div>
            <div class="form-group">
                <label for="createCategoryId" class="form-label">Category</label>
                <select id="createCategoryId" class="form-input">
                    <option value="1">Concerts</option>
                    <option value="2">Festivals</option>
                    <option value="3">Corporate</option>
                    <option value="4">Weddings</option>
                    <option value="5">Conferences</option>
                    <option value="6">Gala</option>
                    <option value="7">Other</option>
                </select>
            </div>
            <div class="form-group">
                <label for="createCulturalTags" class="form-label">Cultural Tags (comma-separated)</label>
                <input type="text" id="createCulturalTags" class="form-input" placeholder="e.g., Music, Art, Food">
            </div>
            <button type="submit" class="btn-primary" style="width: 100%; margin-top: 1.5rem;">Create Event</button>
        </form>
    `;
    const modal = createModal('Create New Event', formHtml);
    document.body.appendChild(modal);
}

async function handleCreateEventSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating...';

    const eventData = {
        title: document.getElementById('createTitle').value,
        description: document.getElementById('createDescription').value,
        event_date: document.getElementById('createDate').value,
        event_time: document.getElementById('createTime').value,
        venue: document.getElementById('createVenue').value,
        location: document.getElementById('createLocation').value,
        capacity: parseInt(document.getElementById('createCapacity').value),
        image: document.getElementById('createImage').value,
        is_hybrid: document.getElementById('createIsHybrid').checked ? 1 : 0,
        category_id: parseInt(document.getElementById('createCategoryId').value),
        cultural_tags: document.getElementById('createCulturalTags').value.split(',').map(tag => tag.trim()).filter(tag => tag !== '')
    };

    try {
        await EventsAPI.createEvent(eventData);
        Utils.showNotification('Event created successfully!', 'success');
        form.closest('.modal-overlay').remove();
        await loadMyEvents(); // Refresh the list
        await loadStats(); // Refresh stats
    } catch (error) {
        console.error('Error creating event:', error);
        Utils.showNotification(error.message || 'Failed to create event.', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Event';
    }
}

function createModal(title, content) {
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

// ===== DYNAMIC CALENDAR IMPLEMENTATION =====
let currentCalendarDate = new Date();
let organizerEvents = [];

async function initializeCalendar() {
    try {
        // Fetch organizer's events
        const response = await EventsAPI.getMyEvents();
        organizerEvents = response.events || [];
    } catch (error) {
        console.error('Failed to load events for calendar:', error);
        organizerEvents = [];
    }
    renderCalendar();
}

function renderCalendar() {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    // Update month/year display
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('calendarMonth').textContent = `${monthNames[month]} ${year}`;

    // Get calendar data
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    // Get today's date
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    const todayDate = today.getDate();

    // Get event dates for this month
    const eventDates = getEventDatesForMonth(year, month);

    // Build calendar grid
    let calendarHTML = '';

    // Day labels
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayLabels.forEach(label => {
        calendarHTML += `<div class="calendar-day-label">${label}</div>`;
    });

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        calendarHTML += `<div class="calendar-day inactive">${day}</div>`;
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        let classes = 'calendar-day';
        if (isCurrentMonth && day === todayDate) {
            classes += ' today';
        }
        if (eventDates.includes(day)) {
            classes += ' event-day';
        }
        calendarHTML += `<div class="${classes}">${day}</div>`;
    }

    // Next month days to fill the grid
    const totalCells = calendarHTML.split('</div>').length - 1; // Count existing cells
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let day = 1; day <= remainingCells; day++) {
        calendarHTML += `<div class="calendar-day inactive">${day}</div>`;
    }

    document.getElementById('calendarGrid').innerHTML = calendarHTML;
}

function getEventDatesForMonth(year, month) {
    const eventDates = [];
    organizerEvents.forEach(event => {
        const eventDate = new Date(event.date);
        if (eventDate.getFullYear() === year && eventDate.getMonth() === month) {
            eventDates.push(eventDate.getDate());
        }
    });
    return eventDates;
}

function previousMonth() {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
    renderCalendar();
}

function nextMonth() {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
    renderCalendar();
}
