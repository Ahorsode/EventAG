let currentPage = 1;
let currentSearchTerm = '';
let currentSortBy = 'registered_at';
let currentStatusFilter = 'all';
let currentSortOrder = 'DESC';
let currentEventId = null; // Global event ID for the page
let ticketTypesSalesChartInstance = null;
let salesChartInstance = null;

document.addEventListener('DOMContentLoaded', async function () {
    // 1. Authentication and Authorization Check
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

    // 2. Get Event ID from URL and store it globally
    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('event_id');

    if (!eventId) {
        alert('No event specified.');
        window.location.href = 'index.html';
        return;
    }

    currentEventId = eventId; // Assign to global variable

    // 3. Initialize the page
    await initializePage(eventId);
    setupEventListeners();
});

async function initializePage(eventId) {
    await loadEventDetails(eventId);
    await loadRegistrations(eventId);
    await loadEventStats(eventId);
    await loadTicketTypes(eventId);
}

async function loadEventDetails(eventId) {
    try {
        const { event } = await EventsAPI.getEvent(eventId);

        document.getElementById('eventTitle').textContent = event.title;
        document.getElementById('eventImage').src = event.image || 'https://images.unsplash.com/photo-1519167758481-83f29da8ee31?w=600&h=400&fit=crop';

        // Combine date and time for display
        const dateTimeString = `${event.date}T${event.time}`;
        const formattedDate = new Date(dateTimeString).toLocaleString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        document.getElementById('eventDate').textContent = formattedDate;
        document.getElementById('eventLocation').textContent = `${event.venue}, ${event.location}`;
        document.getElementById('eventCapacity').textContent = `${event.capacity} Capacity`;

        const statusEl = document.getElementById('eventStatus');
        statusEl.textContent = event.approval_status.charAt(0).toUpperCase() + event.approval_status.slice(1);
        statusEl.className = `event-status ${event.approval_status}`;

    } catch (error) {
        console.error('Failed to load event details:', error);
        document.getElementById('eventTitle').textContent = 'Error Loading Event';
    }
}

async function loadEventStats(eventId) {
    try {
        const stats = await EventsAPI.getEventStats(eventId);
        const breakdown = stats.status_breakdown || {};

        const pendingGuests = parseInt(breakdown.pending_confirmation || 0);
        const registeredGuests = parseInt(breakdown.registered || 0);
        const checkedInGuests = parseInt(breakdown.checked_in || 0);
        const rejectedGuests = parseInt(breakdown.rejected || 0);

        const confirmedGuests = registeredGuests + checkedInGuests;
        const checkInRate = confirmedGuests > 0 ? (checkedInGuests / confirmedGuests) * 100 : 0;

        document.getElementById('revenueStat').textContent = `GH₵${parseFloat(stats.total_revenue || 0).toFixed(2)}`;
        document.getElementById('guestsStat').textContent = confirmedGuests;
        document.getElementById('checkInRate').textContent = `${checkInRate.toFixed(0)}%`;

        // Populate new status breakdown widget
        document.getElementById('pendingCount').textContent = pendingGuests;
        document.getElementById('registeredCount').textContent = registeredGuests;
        document.getElementById('checkedInCount').textContent = checkedInGuests;
        document.getElementById('rejectedCount').textContent = rejectedGuests;

    } catch (error) {
        console.error('Failed to load event stats:', error);
        document.getElementById('revenueStat').textContent = 'N/A';
        document.getElementById('guestsStat').textContent = 'N/A';
        document.getElementById('checkInRate').textContent = 'N/A';
    }
}

async function loadRegistrations(eventId, page = 1, searchTerm = '', sortBy = 'registered_at', sortOrder = 'DESC', status = 'all') {
    currentPage = page;
    currentSearchTerm = searchTerm;
    currentSortBy = sortBy;
    currentSortOrder = sortOrder;
    currentStatusFilter = status;
    const tableBody = document.getElementById('registrationsTableBody');
    tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 2rem;">Loading registrations...</td></tr>';

    try {
        const params = { page: currentPage, search: currentSearchTerm, sortBy: currentSortBy, sortOrder: currentSortOrder };
        if (currentStatusFilter !== 'all') params.status = currentStatusFilter;
        const response = await OrganizerAPI.getEventRegistrations(eventId, params);
        const registrations = response.registrations || [];

        renderRegistrations(registrations);
        renderPaginationControls(response.total, response.page, response.pageSize);

    } catch (error) {
        console.error('Failed to load registrations:', error);
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem; color: var(--color-danger);">Error loading registrations: ${error.message}</td></tr>`;
        document.getElementById('paginationControls').innerHTML = ''; // Clear pagination on error
    } finally {
        updateSortHeaders();
    }
}

function renderRegistrations(registrations) {
    const tableBody = document.getElementById('registrationsTableBody');

    if (registrations.length === 0) {
        const message = currentSearchTerm ? 'No matching registrations found.' : 'No registrations found for this event yet.';
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem;">${message}</td></tr>`;
        return;
    }

    tableBody.innerHTML = registrations.map(reg => renderRegistrationRow(reg)).join('');
}

function renderPaginationControls(totalItems, currentPage, pageSize) {
    const paginationContainer = document.getElementById('paginationControls');
    paginationContainer.innerHTML = '';
    const totalPages = Math.ceil(totalItems / pageSize);

    if (totalPages <= 1) return;

    // Previous button
    const prevButton = document.createElement('button');
    prevButton.textContent = '‹ Prev';
    prevButton.disabled = currentPage === 1;
    prevButton.onclick = () => loadRegistrations(currentEventId, currentPage - 1, currentSearchTerm, currentSortBy, currentSortOrder, currentStatusFilter);
    paginationContainer.appendChild(prevButton);

    // Page numbers (simplified for brevity)
    const pageInfo = document.createElement('span');
    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    paginationContainer.appendChild(pageInfo);

    // Next button
    const nextButton = document.createElement('button');
    nextButton.textContent = 'Next ›';
    nextButton.disabled = currentPage === totalPages;
    nextButton.onclick = () => loadRegistrations(currentEventId, currentPage + 1, currentSearchTerm, currentSortBy, currentSortOrder, currentStatusFilter);
    paginationContainer.appendChild(nextButton);
}

function renderRegistrationRow(registration) {
    const statusClass = {
        pending_confirmation: 'pending',
        rejected: 'danger',
        registered: 'confirmed',
        checked_in: 'active'
    }[registration.status] || 'pending';

    return `
        <tr>
            <td>${Utils.escapeHtml(registration.guest_name)}</td>
            <td>${Utils.escapeHtml(registration.guest_email)}</td>
            <td>${Utils.escapeHtml(registration.ticket_type)}</td>
            <td><span class="status-badge ${statusClass}">${registration.status.replace('_', ' ')}</span></td>
            <td>${new Date(registration.registered_at).toLocaleDateString()}</td>
            <td class="actions">
                ${registration.status === 'pending_confirmation' ? `<button class="btn-sm btn-danger" onclick="rejectRegistration(${registration.registration_id})">Reject</button>` : ''}
                ${registration.status === 'pending_confirmation' ? `<button class="btn-sm btn-confirm" onclick="confirmRegistration(${registration.event_id}, ${registration.registration_id})">Confirm</button>` : ''}
                ${registration.status === 'registered' ? `<button class="btn-sm btn-checkin" onclick="checkInRegistration(${registration.event_id}, ${registration.registration_id})">Check-in</button>` : ''}
                ${registration.status === 'registered' ? `<button class="btn-sm btn-secondary" onclick="resendConfirmationEmail(${registration.event_id}, ${registration.registration_id})">Resend Confirmation</button>` : ''}
                <button class="btn-sm btn-secondary" onclick="viewRegistrationDetails(${registration.registration_id})">View</button>
            </td>
        </tr>
    `;
}

async function loadTicketTypes(eventId) {
    const container = document.getElementById('ticketTypesContainer');
    try {
        const { tickets } = await EventsAPI.getEventTickets(eventId);
        if (!tickets || tickets.length === 0) {
            container.innerHTML = '<p style="text-align:center; padding: 2rem;">No ticket types configured for this event.</p>';
            return;
        }

        container.innerHTML = tickets.map(ticket => `
            <div class="ticket-type-card">
                <h4>${Utils.escapeHtml(ticket.type)}</h4>
                <div class="ticket-price">GH₵${parseFloat(ticket.price).toFixed(2)}</div>
                <div class="ticket-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(ticket.quantity_sold / ticket.quantity_available) * 100}%"></div>
                    </div>
                    <div class="progress-label">${ticket.quantity_sold} / ${ticket.quantity_available} sold</div>
                </div>
                <div class="ticket-actions">
                    <button class="btn-sm btn-secondary" onclick="openEditTicketModal(${ticket.ticket_id}, '${Utils.escapeHtml(ticket.type)}', ${ticket.price}, ${ticket.quantity_available})">Edit</button>
                    <button class="btn-sm btn-danger" onclick="deleteTicket(${ticket.ticket_id})">Delete</button>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Failed to load ticket types:', error);
        container.innerHTML = `<p style="text-align:center; padding: 2rem; color: var(--color-danger);">Error loading ticket types: ${error.message}</p>`;
    }
}

function setupEventListeners() {
    document.querySelectorAll('.tab-btn').forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.dataset.tab;

            document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
            document.getElementById(`${tabId}-tab`).classList.add('active');
        });
    });

    const searchInput = document.getElementById('registrationSearch');
    searchInput.addEventListener('input', (e) => {
        // Debounce search to avoid excessive API calls
        if (window.searchTimeout) {
            clearTimeout(window.searchTimeout);
        }
        window.searchTimeout = setTimeout(() => {
            loadRegistrations(currentEventId, 1, e.target.value, currentSortBy, currentSortOrder, currentStatusFilter);
        }, 300);
    });

    document.querySelectorAll('.data-table th.sortable').forEach(header => {
        header.addEventListener('click', () => {
            const sortBy = header.dataset.sort;
            const newSortOrder = (sortBy === currentSortBy && currentSortOrder === 'ASC') ? 'DESC' : 'ASC';
            loadRegistrations(currentEventId, 1, currentSearchTerm, sortBy, newSortOrder, currentStatusFilter);
        });
    });

    document.querySelectorAll('#registrationFilters .filter-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            document.querySelectorAll('#registrationFilters .filter-btn').forEach(btn => btn.classList.remove('active'));
            e.currentTarget.classList.add('active');
            const status = e.currentTarget.dataset.status;
            loadRegistrations(currentEventId, 1, currentSearchTerm, currentSortBy, currentSortOrder, status);
        });
    });
}

function updateSortHeaders() {
    document.querySelectorAll('.data-table th.sortable').forEach(header => {
        header.classList.remove('sort-asc', 'sort-desc');
        if (header.dataset.sort === currentSortBy) {
            header.classList.add(currentSortOrder === 'ASC' ? 'sort-asc' : 'sort-desc');
        }
    });
}

async function confirmRegistration(eventId, registrationId) {
    if (!confirm('Are you sure you want to confirm this registration?')) {
        return;
    }
    try {
        await OrganizerAPI.confirmRegistration(eventId, registrationId);
        Utils.showNotification('Registration confirmed successfully!', 'success');
        await loadRegistrations(eventId, currentPage, currentSearchTerm, currentSortBy, currentSortOrder, currentStatusFilter); // Refresh the list
    } catch (error) {
        console.error('Error confirming registration:', error);
        Utils.showNotification(error.message || 'Failed to confirm registration.', 'error');
    }
}

async function checkInRegistration(eventId, registrationId) {
    if (!confirm('Are you sure you want to check-in this guest?')) {
        return;
    }
    try {
        await OrganizerAPI.checkInRegistration(eventId, registrationId);
        Utils.showNotification('Guest checked-in successfully!', 'success');
        await loadRegistrations(eventId, currentPage, currentSearchTerm, currentSortBy, currentSortOrder, currentStatusFilter); // Refresh the list
    } catch (error) {
        console.error('Error checking-in guest:', error);
        Utils.showNotification(error.message || 'Failed to check-in guest.', 'error');
    }
}

async function resendConfirmationEmail(eventId, registrationId) {
    if (!confirm('Are you sure you want to resend the confirmation email to this guest?')) {
        return;
    }
    try {
        const response = await OrganizerAPI.resendConfirmation(eventId, registrationId);
        Utils.showNotification(response.message, 'success');
    } catch (error) {
        console.error('Error resending confirmation:', error);
        Utils.showNotification(error.message || 'Failed to resend confirmation email.', 'error');
    }
}

async function editEventDetails(eventId) {
    // 1. Show loading modal
    const modalOverlay = createEditEventModal('Loading Event Details...', '<div class="loading-spinner"></div>');
    document.body.appendChild(modalOverlay);

    try {
        const { event } = await EventsAPI.getEvent(eventId);

        // 2. Populate form with event data
        const formHtml = `
            <form id="editEventForm" onsubmit="handleEditEventSubmit(event, '${eventId}')">
                <div class="form-group">
                    <label for="editTitle" class="form-label">Event Title</label>
                    <input type="text" id="editTitle" class="form-input" value="${Utils.escapeHtml(event.title)}" required>
                </div>
                <div class="form-group">
                    <label for="editDescription" class="form-label">Description</label>
                    <textarea id="editDescription" class="form-input" rows="5" required>${Utils.escapeHtml(event.description)}</textarea>
                </div>
                <div class="form-group">
                    <label for="editDate" class="form-label">Date</label>
                    <input type="date" id="editDate" class="form-input" value="${event.date}" required>
                </div>
                <div class="form-group">
                    <label for="editTime" class="form-label">Time</label>
                    <input type="time" id="editTime" class="form-input" value="${event.time}" required>
                </div>
                <div class="form-group">
                    <label for="editVenue" class="form-label">Venue</label>
                    <input type="text" id="editVenue" class="form-input" value="${Utils.escapeHtml(event.venue)}" required>
                </div>
                <div class="form-group">
                    <label for="editLocation" class="form-label">City/Location</label>
                    <input type="text" id="editLocation" class="form-input" value="${Utils.escapeHtml(event.location || '')}">
                </div>
                <div class="form-group">
                    <label for="editCapacity" class="form-label">Capacity</label>
                    <input type="number" id="editCapacity" class="form-input" value="${event.capacity}" min="1" required>
                </div>
                <div class="form-group">
                    <label for="editImage" class="form-label">Image URL</label>
                    <input type="url" id="editImage" class="form-input" value="${Utils.escapeHtml(event.image || '')}">
                </div>
                <div class="form-group">
                    <label for="editIsHybrid" class="form-label">Hybrid Event</label>
                    <input type="checkbox" id="editIsHybrid" ${event.is_hybrid ? 'checked' : ''}>
                </div>
                <div class="form-group">
                    <label for="editCulturalTags" class="form-label">Cultural Tags (comma-separated)</label>
                    <input type="text" id="editCulturalTags" class="form-input" value="${(event.cultural_tags && event.cultural_tags.length > 0) ? event.cultural_tags.join(', ') : ''}">
                </div>
                <div class="form-group">
                    <label for="editCategoryId" class="form-label">Category</label>
                    <select id="editCategoryId" class="form-input">
                        <!-- Categories would ideally be fetched from an API -->
                        <option value="1" ${event.category_id == 1 ? 'selected' : ''}>Concerts</option>
                        <option value="2" ${event.category_id == 2 ? 'selected' : ''}>Festivals</option>
                        <option value="3" ${event.category_id == 3 ? 'selected' : ''}>Corporate</option>
                        <option value="4" ${event.category_id == 4 ? 'selected' : ''}>Weddings</option>
                        <option value="5" ${event.category_id == 5 ? 'selected' : ''}>Conferences</option>
                        <option value="6" ${event.category_id == 6 ? 'selected' : ''}>Gala</option>
                        <option value="7" ${event.category_id == 7 ? 'selected' : ''}>Other</option>
                    </select>
                </div>
                <button type="submit" class="btn-primary" style="width: 100%; margin-top: 1.5rem;">Save Changes</button>
            </form>
        `;
        modalOverlay.querySelector('.modal-title').textContent = `Edit Event: ${Utils.escapeHtml(event.title)}`;
        modalOverlay.querySelector('.modal-body').innerHTML = formHtml;

    } catch (error) {
        console.error('Failed to load event for editing:', error);
        Utils.showNotification(error.message || 'Failed to load event details for editing.', 'error');
        modalOverlay.remove(); // Close modal on error
    }
}

// Helper function for creating a generic modal (adapted from public/script.js)
function createEditEventModal(title, content) {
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

async function handleEditEventSubmit(domEvent, eventId) {
    domEvent.preventDefault();
    const form = domEvent.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    const updatedData = {
        title: document.getElementById('editTitle').value,
        description: document.getElementById('editDescription').value,
        date: document.getElementById('editDate').value,
        time: document.getElementById('editTime').value,
        venue: document.getElementById('editVenue').value,
        location: document.getElementById('editLocation').value,
        capacity: parseInt(document.getElementById('editCapacity').value),
        image: document.getElementById('editImage').value,
        is_hybrid: document.getElementById('editIsHybrid').checked ? 1 : 0,
        category_id: parseInt(document.getElementById('editCategoryId').value),
        cultural_tags: document.getElementById('editCulturalTags').value.split(',').map(tag => tag.trim()).filter(tag => tag !== '')
    };

    try {
        await EventsAPI.updateEvent(eventId, updatedData);
        Utils.showNotification('Event updated successfully!', 'success');
        form.closest('.modal-overlay').remove(); // Close the modal
        await loadEventDetails(eventId); // Refresh event details on the page
    } catch (error) {
        console.error('Error updating event:', error);
        Utils.showNotification(error.message || 'Failed to update event.', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Changes';
    }
}

async function cancelEvent(eventId) {
    const confirmationText = "Are you sure you want to permanently cancel this event? This action cannot be undone and will remove all associated data, including registrations and tickets.";
    if (!confirm(confirmationText)) {
        return;
    }

    try {
        await EventsAPI.deleteEvent(eventId);
        Utils.showNotification('Event has been successfully cancelled.', 'success');

        // Redirect to the organizer dashboard after a short delay
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    } catch (error) {
        console.error('Error cancelling event:', error);
        Utils.showNotification(error.message || 'Failed to cancel the event.', 'error');
    }
}

async function viewRegistrationDetails(registrationId) {
    const modal = createEditEventModal('Guest Details', '<div class="loading-spinner"></div>');
    document.body.appendChild(modal);

    try {
        const response = await OrganizerAPI.getRegistrationDetails(currentEventId, registrationId);
        const reg = response.registration;

        const statusClass = {
            pending_confirmation: 'pending',
            registered: 'confirmed',
            checked_in: 'active'
        }[reg.status] || 'pending';

        const modalContent = `
            <div class="detail-grid" style="grid-template-columns: 1fr 1fr; gap: 1rem 2rem;">
                <div><strong>Guest Name</strong><p>${Utils.escapeHtml(reg.full_name)}</p></div>
                <div><strong>Email</strong><p>${Utils.escapeHtml(reg.email)}</p></div>
                <div><strong>Phone</strong><p>${Utils.escapeHtml(reg.phone || 'Not provided')}</p></div>
                <div><strong>Status</strong><p><span class="status-badge ${statusClass}">${reg.status.replace('_', ' ')}</span></p></div>
                <div><strong>Registered On</strong><p>${new Date(reg.registration_date).toLocaleString()}</p></div>
                <div><strong>Ticket Type</strong><p>${Utils.escapeHtml(reg.ticket_type)}</p></div>
                <div><strong>Ticket Price</strong><p>GH₵${parseFloat(reg.ticket_price).toFixed(2)}</p></div>
                <div><strong>Transaction ID</strong><p>${Utils.escapeHtml(reg.transaction_id || 'N/A')}</p></div>
                ${reg.check_in_time ? `<div><strong>Checked-In At</strong><p>${new Date(reg.check_in_time).toLocaleString()}</p></div>` : ''}
            </div>
            <div class="detail-modal-footer" style="margin-top: 2rem;">
                ${reg.status === 'pending_confirmation' ? `<button class="btn-primary" onclick="confirmRegistration(${reg.event_id}, ${reg.registration_id}); this.closest('.modal-overlay').remove();">Confirm Registration</button>` : ''}
                ${reg.status === 'registered' ? `<button class="btn-primary" onclick="checkInRegistration(${reg.event_id}, ${reg.registration_id}); this.closest('.modal-overlay').remove();">Check-In Guest</button>` : ''}
                ${reg.status === 'pending_confirmation' ? `<button class="btn-danger" onclick="rejectRegistration(${reg.registration_id}); this.closest('.modal-overlay').remove();">Reject Registration</button>` : ''}
                ${reg.status === 'registered' ? `<button class="btn-secondary" onclick="resendConfirmationEmail(${reg.event_id}, ${reg.registration_id});">Resend Confirmation</button>` : ''}
                <button class="btn-danger" onclick="cancelRegistration(${reg.registration_id}); this.closest('.modal-overlay').remove();">Cancel Registration</button>
                <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">Close</button>
            </div>
        `;

        modal.querySelector('.modal-body').innerHTML = modalContent;

    } catch (error) {
        console.error('Error fetching registration details:', error);
        modal.querySelector('.modal-body').innerHTML = `<p style="text-align:center; color:var(--color-danger);">${error.message || 'Could not load guest details.'}</p>`;
    }
}

async function cancelRegistration(registrationId) {
    if (!confirm('Are you sure you want to cancel this registration? This will permanently remove the guest and make their ticket available again.')) {
        return;
    }

    try {
        await OrganizerAPI.cancelRegistration(currentEventId, registrationId);
        Utils.showNotification('Registration cancelled successfully!', 'success');

        // Refresh both the registrations list and the stats/ticket counts
        await loadRegistrations(currentEventId, currentPage, currentSearchTerm, currentSortBy, currentSortOrder);
        await loadEventStats(currentEventId);
        await loadTicketTypes(currentEventId);
    } catch (error) {
        console.error('Error cancelling registration:', error);
        Utils.showNotification(error.message || 'Failed to cancel registration.', 'error');
    }
}

async function rejectRegistration(registrationId) {
    if (!confirm('Are you sure you want to reject this pending registration? This action cannot be undone.')) {
        return;
    }

    try {
        await OrganizerAPI.rejectRegistration(currentEventId, registrationId);
        Utils.showNotification('Registration rejected successfully!', 'success');

        // Refresh the registrations list
        await loadRegistrations(currentEventId, currentPage, currentSearchTerm, currentSortBy, currentSortOrder, currentStatusFilter);
    } catch (error) {
        console.error('Error rejecting registration:', error);
        Utils.showNotification(error.message || 'Failed to reject registration.', 'error');
    }
}

function openAddTicketModal() {
    const formHtml = `
        <form id="ticketForm" onsubmit="handleTicketSubmit(event)">
            <div class="form-group">
                <label for="ticketType" class="form-label">Ticket Type</label>
                <input type="text" id="ticketType" class="form-input" placeholder="e.g., VIP, Early Bird" required>
            </div>
            <div class="form-group">
                <label for="ticketPrice" class="form-label">Price (GH₵)</label>
                <input type="number" id="ticketPrice" class="form-input" placeholder="e.g., 50.00" min="0" step="0.01" required>
            </div>
            <div class="form-group">
                <label for="ticketQuantity" class="form-label">Quantity Available</label>
                <input type="number" id="ticketQuantity" class="form-input" placeholder="e.g., 100" min="1" required>
            </div>
            <button type="submit" class="btn-primary" style="width: 100%; margin-top: 1.5rem;">Add Ticket</button>
        </form>
    `;
    const modal = createEditEventModal('Add New Ticket Type', formHtml);
    document.body.appendChild(modal);
}

function openEditTicketModal(ticketId, type, price, quantity) {
    const formHtml = `
        <form id="ticketForm" onsubmit="handleTicketSubmit(event, ${ticketId})">
            <div class="form-group">
                <label for="ticketType" class="form-label">Ticket Type</label>
                <input type="text" id="ticketType" class="form-input" value="${type}" required>
            </div>
            <div class="form-group">
                <label for="ticketPrice" class="form-label">Price (GH₵)</label>
                <input type="number" id="ticketPrice" class="form-input" value="${price}" min="0" step="0.01" required>
            </div>
            <div class="form-group">
                <label for="ticketQuantity" class="form-label">Quantity Available</label>
                <input type="number" id="ticketQuantity" class="form-input" value="${quantity}" min="1" required>
            </div>
            <button type="submit" class="btn-primary" style="width: 100%; margin-top: 1.5rem;">Save Changes</button>
        </form>
    `;
    const modal = createEditEventModal('Edit Ticket Type', formHtml);
    document.body.appendChild(modal);
}

async function handleTicketSubmit(domEvent, ticketId = null) {
    domEvent.preventDefault();
    const form = domEvent.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    const ticketData = {
        type: document.getElementById('ticketType').value,
        price: parseFloat(document.getElementById('ticketPrice').value),
        quantity_available: parseInt(document.getElementById('ticketQuantity').value)
    };

    try {
        if (ticketId) { // Editing existing ticket
            await EventsAPI.updateTicket(currentEventId, ticketId, ticketData);
            Utils.showNotification('Ticket type updated successfully!', 'success');
        } else { // Creating new ticket
            await EventsAPI.createTicket(currentEventId, ticketData);
            Utils.showNotification('Ticket type added successfully!', 'success');
        }
        form.closest('.modal-overlay').remove();
        await loadTicketTypes(currentEventId); // Refresh the list
    } catch (error) {
        console.error('Error saving ticket type:', error);
        Utils.showNotification(error.message || 'Failed to save ticket type.', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = ticketId ? 'Save Changes' : 'Add Ticket';
    }
}

async function deleteTicket(ticketId) {
    if (!confirm('Are you sure you want to delete this ticket type? This cannot be undone.')) {
        return;
    }
    try {
        await EventsAPI.deleteTicket(currentEventId, ticketId);
        Utils.showNotification('Ticket type deleted successfully!', 'success');
        await loadTicketTypes(currentEventId); // Refresh the list
    } catch (error) {
        console.error('Error deleting ticket type:', error);
        Utils.showNotification(error.message || 'Failed to delete ticket type.', 'error');
    }
}