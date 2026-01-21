// script3.js - Cleaned & Enhanced Admin Dashboard Logic
// Optimized to prevent duplicate functions and ensure action buttons work correctly.

let eventsDB = [];
let usersDB = [];
let bookingsDB = [];
let paymentsDB = [];
let activityDB = [];
let analyticsData = {
    revenue: { total: 0, monthly: [], growth: 0 },
    users: { total: 0, monthly: [], growth: 0 },
    events: { total: 0, monthly: [], growth: 0 },
    bookings: { total: 0, monthly: [], growth: 0 }
};
let charts = {};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', async function () {
    console.log('Admin Dashboard Initializing...');

    if (!AuthAPI.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }

    await loadDashboardData();
    updateStats();
    initCharts();
});

async function loadDashboardData() {
    try {
        const [stats, users, events, bookings, payments, activity] = await Promise.all([
            AdminAPI.getStats(),
            AdminAPI.getUsers(),
            AdminAPI.getEvents(),
            AdminAPI.getBookings(),
            AdminAPI.getPayments(),
            AdminAPI.getActivity()
        ]);

        analyticsData = stats;
        usersDB = users;
        eventsDB = events;
        bookingsDB = bookings;
        paymentsDB = payments;
        activityDB = activity || [];

        renderAllTables();
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
        showNotification('Failed to load dashboard data', 'error');
    }
}

function renderAllTables() {
    renderEventsTable();
    renderUsersTable();
    renderBookingsTable();
    renderPaymentsTable();
    renderActivityLog();
}

// --- Navigation ---
function showSection(sectionName) {
    document.querySelectorAll('.content-section').forEach(s => s.style.display = 'none');
    const target = document.getElementById(sectionName + '-section');
    if (target) target.style.display = 'block';

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('onclick')?.includes(`'${sectionName}'`)) {
            item.classList.add('active');
        }
    });

    if (sectionName === 'analytics') updateCharts();
}

// --- Modals ---
function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) {
    document.getElementById(id).classList.remove('active');
    const form = document.querySelector(`#${id} form`);
    if (form) form.reset();
}

function createDetailModal(title, content) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal">
            <div class="modal-header">
                <h3 class="modal-title">${title}</h3>
                <button class="close-modal" onclick="this.closest('.modal-overlay').remove()">×</button>
            </div>
            <div class="modal-body" style="padding: 1.5rem 0;">
                ${content}
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    return modal;
}

// --- Table Rendering ---

function renderEventsTable() {
    const tbody = document.getElementById('eventsTableBody');
    if (!tbody) return;
    tbody.innerHTML = eventsDB.map(event => `
        <tr>
            <td>#${event.id}</td>
            <td><strong>${event.name}</strong></td>
            <td>${event.category_id || 'General'}</td>
            <td>${formatDate(event.date)}</td>
            <td>${event.location}</td>
            <td>$${event.price}</td>
            <td>${event.available}/${event.capacity}</td>
            <td><span class="status-badge status-${event.status}">${event.status}</span></td>
            <td>
                <div class="action-buttons">
                    ${event.status === 'pending' ? `<button class="btn-icon approve" onclick="approveEvent(${event.id})" title="Approve">✓</button>` : ''}
                    <button class="btn-icon" onclick="viewEvent(${event.id})" title="View">👁</button>
                    <button class="btn-icon delete" onclick="deleteEvent(${event.id})" title="Delete">🗑</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function renderUsersTable() {
    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;
    tbody.innerHTML = usersDB.map(user => `
        <tr>
            <td>#${user.id}</td>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.role}</td>
            <td>${formatDate(user.joined)}</td>
            <td><span class="status-badge status-${user.status || 'active'}">${user.status || 'active'}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon" onclick="editUser(${user.id})" title="Edit">✎</button>
                    <button class="btn-icon delete" onclick="deleteUser(${user.id})" title="Delete">🗑</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function renderBookingsTable() {
    const tbody = document.getElementById('bookingsTableBody');
    if (!tbody) return;
    tbody.innerHTML = bookingsDB.map(b => `
        <tr>
            <td>#${b.id}</td>
            <td>${b.event}</td>
            <td>${b.customer}</td>
            <td>${b.tickets}</td>
            <td>$${b.amount}</td>
            <td>${formatDate(b.date)}</td>
            <td><span class="status-badge status-${b.status}">${b.status}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon" onclick="viewBooking('${b.id}')" title="View">👁</button>
                    <button class="btn-icon delete" onclick="cancelBooking('${b.id}')" title="Cancel">✕</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function renderPaymentsTable() {
    const tbody = document.getElementById('paymentsTableBody');
    if (!tbody) return;
    tbody.innerHTML = paymentsDB.map(p => `
        <tr>
            <td>#${p.id}</td>
            <td>${p.customer}</td>
            <td>${p.event}</td>
            <td>$${p.amount}</td>
            <td>${p.method}</td>
            <td>${formatDate(p.date)}</td>
            <td><span class="status-badge status-${p.status}">${p.status}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon" onclick="viewPayment('${p.id}')" title="View">👁</button>
                    <button class="btn-icon" onclick="downloadReceipt('${p.id}')" title="Download">⬇</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function renderActivityLog() {
    const tbody = document.getElementById('activityLogTableBody');
    if (!tbody) return;
    tbody.innerHTML = activityDB.map(a => `
        <tr>
            <td>${formatTimestamp(a.time)}</td>
            <td>${a.user}</td>
            <td><strong>${a.activity}</strong></td>
            <td>${a.type}</td>
            <td>${a.details || ''}</td>
        </tr>
    `).join('');
}

// --- Actions ---

async function approveEvent(id) {
    // Create approval modal with three options
    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.id = 'approval-modal';
    modal.innerHTML = `
        <div class="modal" style="max-width: 400px;">
            <div class="modal-header">
                <h3 class="modal-title">Event Approval</h3>
                <button class="close-modal" onclick="document.getElementById('approval-modal').remove()">×</button>
            </div>
            <div class="modal-body" style="padding: 1.5rem;">
                <p style="margin-bottom: 1.5rem; text-align: center;">What action would you like to take for this event?</p>
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button class="btn-primary" style="background: #10b981;" onclick="confirmApproval(${id}, 'approved')">✓ Approve</button>
                    <button class="btn-primary" style="background: #ef4444;" onclick="confirmApproval(${id}, 'rejected')">✕ Reject</button>
                    <button class="btn-secondary" onclick="document.getElementById('approval-modal').remove()">Cancel</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

async function confirmApproval(id, status) {
    try {
        await AdminAPI.updateEventStatus(id, status);
        showNotification(`Event ${status === 'approved' ? 'Approved' : 'Rejected'} successfully`);
        document.getElementById('approval-modal').remove();
        await loadDashboardData();
    } catch (e) {
        showNotification(`Failed to ${status === 'approved' ? 'approve' : 'reject'} event`, 'error');
    }
}

async function deleteEvent(id) {
    if (confirm('Delete this event?')) {
        try {
            await AdminAPI.deleteEvent(id);
            showNotification('Event Deleted');
            await loadDashboardData();
        } catch (e) { showNotification('Delete failed', 'error'); }
    }
}

async function deleteUser(id) {
    if (confirm('Delete this user?')) {
        try {
            await AdminAPI.deleteUser(id);
            showNotification('User Deleted');
            await loadDashboardData();
        } catch (e) { showNotification('Delete failed', 'error'); }
    }
}

async function cancelBooking(id) {
    if (confirm('Cancel this booking?')) {
        try {
            await AdminAPI.cancelBooking(id);
            showNotification('Booking Cancelled');
            await loadDashboardData();
        } catch (e) { showNotification('Cancel failed', 'error'); }
    }
}

// --- Views & Modals ---

function viewEvent(id) {
    const e = eventsDB.find(x => x.id == id);
    if (!e) return;
    createDetailModal('Event Details', `
        <div><strong>Name:</strong> ${e.name}</div>
        <div><strong>Location:</strong> ${e.location}</div>
        <div><strong>Price:</strong> $${e.price}</div>
        <div><strong>Capacity:</strong> ${e.available}/${e.capacity}</div>
        <div style="margin-top:1rem;">${e.description}</div>
    `);
}

function editUser(id) {
    const u = usersDB.find(x => x.id == id);
    if (!u) return;
    document.getElementById('userName').value = u.name;
    document.getElementById('userEmail').value = u.email;
    document.getElementById('userRole').value = u.role;
    document.getElementById('userPhone').value = u.phone || '';
    openModal('addUserModal');
    document.querySelector('#addUserModal .modal-title').textContent = 'Edit User';
}

function viewBooking(id) {
    const b = bookingsDB.find(x => x.id == id);
    if (!b) return;
    createDetailModal('Booking Details', `<pre>${JSON.stringify(b, null, 2)}</pre>`);
}

function viewPayment(id) {
    const p = paymentsDB.find(x => x.id == id);
    if (!p) return;
    createDetailModal('Payment Details', `<pre>${JSON.stringify(p, null, 2)}</pre>`);
}

function downloadReceipt(id) {
    const p = paymentsDB.find(x => x.id == id);
    if (!p) return;
    const content = `Receipt for ${p.customer}\nEvent: ${p.event}\nAmount: $${p.amount}\nDate: ${p.date}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${id}.txt`;
    a.click();
}

// --- Search & Logout ---

function handleGlobalSearch() {
    const query = document.getElementById('topbarSearch').value.toLowerCase();
    showNotification(`Searching for: ${query}`, 'info');
    // Simplified search for brevity, actual filtering could happen here
}

async function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        // Activity log for logout
        console.log('Logging out user at:', new Date().toLocaleString());
        AuthAPI.logout();
    }
}

// --- Analytics & Utils ---

function updateStats() {
    const stats = document.querySelectorAll('.stat-value');
    if (stats.length >= 2) {
        stats[0].textContent = `$${(analyticsData.revenue.total / 1000).toFixed(1)}k`;
        stats[1].textContent = analyticsData.bookings.total;
    }
}

function initCharts() {
    const ctx = document.getElementById('revenueChart')?.getContext('2d');
    if (!ctx || charts.revenue) return;
    charts.revenue = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{ label: 'Revenue', data: analyticsData.revenue.monthly || [0, 0, 0, 0, 0, 0], borderColor: '#d4af37' }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function updateCharts() {
    if (charts.revenue) {
        charts.revenue.data.datasets[0].data = analyticsData.revenue.monthly;
        charts.revenue.update();
    }
}

function formatDate(d) { return d ? new Date(d).toLocaleDateString() : 'N/A'; }
function formatTimestamp(d) { return d ? new Date(d).toLocaleString() : 'N/A'; }

function showNotification(msg, type = 'success') {
    const n = document.createElement('div');
    n.className = `notification ${type}`;
    n.textContent = msg;
    n.style.cssText = `position:fixed; top:20px; right:20px; background:#d4af37; color:black; padding:1rem; border-radius:8px; z-index:9999;`;
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 3000);
}

function exportToCSV(type) {
    showNotification(`Exporting ${type} to CSV...`);
}
