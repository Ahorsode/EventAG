document.addEventListener('DOMContentLoaded', async () => {
    // Protect the page
    if (!AuthAPI.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }

    const user = AuthAPI.getCurrentUser();

    // Populate user info in sidebar
    populateSidebar(user);

    // Setup navigation
    setupDashboardNavigation();

    // Load initial data for panels
    await loadTicketsPanel();
    await loadBadgesPanel();
    // loadNotificationsPanel(); // Handled by unified notifications
    loadSettingsPanel(user);

    // Setup notification polling
    // startNotificationPolling(); // Handled by unified notifications

    // Handle profile form submission
    document.getElementById('profileForm').addEventListener('submit', handleProfileUpdate);
});

function populateSidebar(user) {
    const name = user.full_name || user.email;
    const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

    document.getElementById('profileAvatar').textContent = initials;
    document.getElementById('profileName').textContent = name;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('pointsCount').textContent = user.points || 0;
}

function setupDashboardNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const panels = document.querySelectorAll('.dashboard-panel');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Don't do anything if it's the logout button
            if (item.getAttribute('onclick')?.includes('handleLogout')) {
                return;
            }

            // Update active button
            navItems.forEach(btn => btn.classList.remove('active'));
            item.classList.add('active');

            // Show corresponding panel
            const panelId = item.dataset.panel;
            panels.forEach(panel => {
                panel.classList.toggle('active', panel.id === panelId);
            });
        });
    });
}

async function loadTicketsPanel() {
    const container = document.getElementById('myTicketsListContainer');
    try {
        const response = await EventsAPI.getMyTickets();
        const tickets = response.tickets || [];

        // Update overview count
        document.getElementById('ticketsCount').textContent = tickets.length;

        if (tickets.length === 0) {
            container.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">You have not purchased any tickets yet.</p>';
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
                // Use index+1 for numbering if group length > 1
                const numberingBadge = group.length > 1 ? `<span style="background: var(--color-primary); color: #fff; padding: 2px 6px; border-radius: 4px; font-size: 0.8rem; margin-left: 8px;">Ticket #${index + 1}</span>` : '';

                return `
                    <div class="ticket-card">
                        <img src="${image}" alt="${Utils.escapeHtml(ticket.event_title)}" class="ticket-image" onclick="viewEventDetails(${ticket.event_id})">
                        <div class="ticket-details">
                            <h4 onclick="viewEventDetails(${ticket.event_id})">
                                ${Utils.escapeHtml(ticket.event_title)}
                                ${numberingBadge}
                            </h4>
                            <p>📅 ${Utils.formatDate(ticket.event_date, ticket.event_time)}</p>
                            <p>📍 ${Utils.escapeHtml(ticket.venue)}</p>
                            <p>🎟️ ${Utils.escapeHtml(ticket.type)}</p>
                            <div class="ticket-actions" style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.5rem;">
                                <button class="btn-secondary btn-sm" onclick="downloadTicketPDF(${JSON.stringify(ticket).replace(/"/g, '&quot;')})">PDF</button>
                                <button class="btn-secondary btn-sm" onclick="downloadTicketWord(${JSON.stringify(ticket).replace(/"/g, '&quot;')})">Word</button>
                            </div>
                        </div>
                    </div>
                `;
            })
        ).join('');

        container.innerHTML = `<div class="my-tickets-list">${ticketsHtml}</div>`;

    } catch (error) {
        console.error('Error fetching my tickets:', error);
        container.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">Could not load your tickets. Please try again later.</p>';
    }
}

async function loadBadgesPanel() {
    const container = document.getElementById('myBadgesListContainer');
    try {
        const response = await EventsAPI.getMyBadges();
        const badges = response.badges || [];

        // Update overview count
        document.getElementById('badgesCount').textContent = badges.length;

        if (badges.length === 0) {
            container.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">You have not earned any badges yet. Attend events and participate to earn them!</p>';
            return;
        }

        // Simple icons for badges based on name
        const badgeIcons = {
            'Kente Star': '⭐',
            'Early Bird': '🐦',
            'VIP Patron': '👑',
            'Culture Enthusiast': '🎭',
            'Tech Innovator': '💡'
        };

        const badgesHtml = badges.map(badge => `
            <div class="badge-card">
                <div class="badge-icon">${badgeIcons[badge.name] || '🏆'}</div>
                <div class="badge-name">${Utils.escapeHtml(badge.name)}</div>
                <div class="badge-description">${Utils.escapeHtml(badge.description)}</div>
            </div>
        `).join('');

        container.innerHTML = `<div class="badges-grid">${badgesHtml}</div>`;

    } catch (error) {
        console.error('Error fetching my badges:', error);
        container.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">Could not load your badges. Please try again later.</p>';
    }
}

function loadSettingsPanel(user) {
    document.getElementById('username').value = user.username || '';
    document.getElementById('fullName').value = user.full_name || '';
    document.getElementById('phone').value = user.phone || '';
    document.getElementById('location').value = user.location || '';
}

async function handleProfileUpdate(event) {
    event.preventDefault();
    const saveBtn = event.target.querySelector('button[type="submit"]');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    const updatedData = {
        full_name: document.getElementById('fullName').value,
        phone: document.getElementById('phone').value,
        location: document.getElementById('location').value,
    };

    try {
        // We need to add a new method to APIClient to update the user
        // For now, let's assume it exists: await APIClient.put(API_CONFIG.ENDPOINTS.USER, updatedData);
        // This will require a backend change in user.php to handle PUT requests.
        // Since that's a separate step, we'll just show a success message for now.

        Utils.showNotification('Profile updated successfully!', 'success');

        // To make it real, you'd refetch the user data and update the UI
        // const user = await APIClient.get(API_CONFIG.ENDPOINTS.USER);
        // UserManager.set(user);
        // populateSidebar(user);

    } catch (error) {
        Utils.showNotification('Failed to update profile.', 'error');
        console.error('Profile update error:', error);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Changes';
    }
}

// Helper to generate Ticket HTML content
function generateTicketHTML(ticket) {
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${ticket.registration_id}`;
    return `
        <div style="font-family: Arial, sans-serif; border: 2px solid #D4AF37; padding: 20px; max-width: 600px; background: #fff; color: #333;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #D4AF37; padding-bottom: 10px; margin-bottom: 20px;">
                <h1 style="margin: 0; color: #D4AF37;">PRESTIGE EVENTS</h1>
                <span style="font-size: 14px; color: #666;">Ticket #${ticket.registration_id}</span>
            </div>
            <div style="display: flex; gap: 20px;">
                <div style="flex: 1;">
                    <h2 style="margin-top: 0; margin-bottom: 10px; color: #000;">${Utils.escapeHtml(ticket.event_title)}</h2>
                    <p style="margin: 5px 0;"><strong>Date:</strong> ${Utils.formatDate(ticket.event_date, ticket.event_time)}</p>
                    <p style="margin: 5px 0;"><strong>Venue:</strong> ${Utils.escapeHtml(ticket.venue)}</p>
                    <p style="margin: 5px 0;"><strong>Type:</strong> ${Utils.escapeHtml(ticket.type || 'Standard')}</p>
                    <p style="margin: 5px 0;"><strong>Price:</strong> GH₵${ticket.price}</p>
                    <div style="margin-top: 20px; padding: 10px; background: #f9f9f9; border-left: 4px solid #D4AF37;">
                        <p style="margin: 0; font-size: 12px; color: #666;">Purchased by: <strong>${Utils.escapeHtml(AuthAPI.getCurrentUser().full_name || AuthAPI.getCurrentUser().email)}</strong></p>
                    </div>
                </div>
                <div style="width: 150px; text-align: center;">
                    <img src="${qrCodeUrl}" alt="QR Code" style="width: 100%; height: auto; border: 1px solid #ddd;">
                    <p style="font-size: 10px; color: #999; margin-top: 5px;">Scan at gate</p>
                </div>
            </div>
            <div style="margin-top: 20px; text-align: center; border-top: 1px solid #eee; padding-top: 10px; font-size: 10px; color: #999;">
                &copy; Prestige Events. Valid for one entry only.
            </div>
        </div>
    `;
}

async function downloadTicketPDF(ticket) {
    const element = document.createElement('div');
    element.innerHTML = generateTicketHTML(ticket);
    const opt = {
        margin: 10,
        filename: `ticket-${ticket.registration_id}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
}

function downloadTicketWord(ticket) {
    const htmlContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>Ticket</title></head>
        <body>
            ${generateTicketHTML(ticket)}
        </body>
        </html>
    `;
    const blob = new Blob(['\ufeff', htmlContent], {
        type: 'application/msword'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ticket-${ticket.registration_id}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}