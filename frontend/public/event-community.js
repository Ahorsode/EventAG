/**
 * Event Community - Chat, Polls, and Member Management
 */

// Global state
let currentEventId = null;
let currentUser = null;
let isOrganizer = false;
let messages = [];
let polls = [];
let members = [];
let pinnedMessages = [];
let currentTab = 'chat';

// Initialize on page load
document.addEventListener('DOMContentLoaded', async function () {
    // Get event ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentEventId = urlParams.get('event_id') || urlParams.get('eventId');

    if (!currentEventId) {
        alert('Event not found');
        window.history.back();
        return;
    }

    // Check authentication
    if (AuthAPI.isAuthenticated()) {
        currentUser = AuthAPI.getCurrentUser();
    } else if (GuestManager.isGuestMode()) {
        currentUser = {
            user_id: 'guest_' + Date.now(),
            email: 'Guest User',
            role: GuestManager.getGuestType()
        };
    } else {
        if (confirm('You need to login or continue as guest to access the community. Go to login?')) {
            window.location.href = 'login.html';
        }
        return;
    }

    // Load event details
    await loadEventDetails();

    // Check if user has access (purchased ticket or is organizer)
    await checkAccess();

    // Load initial data
    await loadMessages();
    await loadPolls();
    // Members will be loaded on tab click to save initial load time

    // Setup real-time updates (polling every 5 seconds)
    setInterval(loadMessages, 5000);
    setInterval(loadPolls, 10000);
});

/**
 * Load event details
 */
async function loadEventDetails() {
    try {
        const { event } = await EventsAPI.getEvent(currentEventId);

        document.getElementById('eventTitle').textContent = event.title;
        const eDate = event.date || event.event_date;
        const eTime = event.time || event.event_time;

        document.getElementById('eventDate').textContent = `📅 ${Utils.formatDate(eDate, eTime)}`;
        document.getElementById('eventLocation').textContent = `📍 ${event.venue}, ${event.location || 'TBA'}`;

        // Start countdown
        startCountdown(eDate, eTime);

        // Check if current user is organizer
        if (currentUser.user_id === event.organizer_id || currentUser.role === 'admin') {
            isOrganizer = true;
            document.getElementById('organizerControls').classList.add('active');
        }
    } catch (error) {
        console.error('Error loading event:', error);
        alert('Failed to load event details');
    }
}

/**
 * Check if user has access to community
 */
async function checkAccess() {
    // TODO: Check if user has purchased ticket or is organizer
    // For now, allow all authenticated users
    return true;
}

/**
 * Load chat messages
 */
async function loadMessages() {
    try {
        const response = await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_MESSAGES(currentEventId));
        messages = response.messages || [];
        renderMessages();
    } catch (error) {
        console.error('Error loading messages:', error);
        // Show error in UI
        const container = document.getElementById('messagesContainer');
        if (messages.length === 0) {
            container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">Unable to load messages. Please try again.</div>';
        }
    }
}

/**
 * Render messages to DOM
 */
function renderMessages() {
    const container = document.getElementById('messagesContainer');
    const pinnedContainer = document.getElementById('pinnedMessagesList');

    // Separate pinned and regular messages
    pinnedMessages = messages.filter(m => m.is_pinned);
    const regularMessages = messages.filter(m => !m.is_pinned);

    // Show/hide pinned section
    if (pinnedMessages.length > 0) {
        document.getElementById('pinnedMessages').classList.add('active');
        pinnedContainer.innerHTML = pinnedMessages.map(msg => createMessageHTML(msg, true)).join('');
    } else {
        document.getElementById('pinnedMessages').classList.remove('active');
    }

    // Render regular messages
    container.innerHTML = regularMessages.map(msg => createMessageHTML(msg, false)).join('');

    // Scroll to bottom
    container.scrollTop = container.scrollHeight;
}

/**
 * Create message HTML
 */
function createMessageHTML(msg, isPinnedView = false) {
    const initials = msg.user_name.split(' ').map(n => n[0]).join('').toUpperCase();
    const timeAgo = formatTimeAgo(new Date(msg.timestamp));
    const isCurrentUser = msg.user_id === currentUser.user_id;

    return `
        <div class="message ${isCurrentUser ? 'message-me' : 'message-them'} ${msg.is_organizer ? 'message-organizer' : ''} ${msg.is_pinned && !isPinnedView ? 'pinned' : ''}" data-message-id="${msg.message_id}">
            <div class="message-avatar">${initials}</div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-author">${msg.user_name}</span>
                    ${msg.is_organizer ? '<span class="organizer-badge">Organizer</span>' : ''}
                    <span class="message-time">${timeAgo}</span>
                </div>
                <div class="message-text">${msg.message}</div>
                <div class="message-actions">
                    ${isOrganizer && !msg.is_pinned ? `
                        <button class="message-action" onclick="pinMessage(${msg.message_id})">
                            📌 Pin
                        </button>
                    ` : ''}
                    ${isOrganizer && msg.is_pinned ? `
                        <button class="message-action" onclick="unpinMessage(${msg.message_id})">
                            📌 Unpin
                        </button>
                    ` : ''}
                    ${(isCurrentUser || isOrganizer) ? `
                        <button class="message-action" onclick="deleteMessage(${msg.message_id})">
                            🗑️ Delete
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

/**
 * Send message
 */
async function sendMessage() {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();

    if (!message) return;

    try {
        await APIClient.post(
            API_CONFIG.ENDPOINTS.EVENT_MESSAGES(currentEventId),
            { message }
        );

        // Clear input
        input.value = '';
        input.style.height = 'auto';

        // Reload messages
        await loadMessages();

    } catch (error) {
        console.error('Error sending message:', error);
        alert('Failed to send message. Please try again.');
    }
}

/**
 * Handle Enter key in message input
 */
function handleEnter(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

/**
 * Pin message (organizer only)
 */
async function pinMessage(messageId) {
    if (!isOrganizer) {
        alert('Only organizers can pin messages');
        return;
    }

    try {
        await APIClient.post(API_CONFIG.ENDPOINTS.PIN_MESSAGE(currentEventId, messageId));
        await loadMessages();

    } catch (error) {
        console.error('Error pinning message:', error);
        alert('Failed to pin message');
    }
}

/**
 * Unpin message (organizer only)
 */
async function unpinMessage(messageId) {
    if (!isOrganizer) return;

    try {
        await APIClient.post(API_CONFIG.ENDPOINTS.UNPIN_MESSAGE(currentEventId, messageId));
        await loadMessages();
    } catch (error) {
        console.error('Error unpinning message:', error);
    }
}

/**
 * Delete message
 */
async function deleteMessage(messageId) {
    if (!confirm('Delete this message?')) return;

    try {
        await APIClient.delete(API_CONFIG.ENDPOINTS.EVENT_MESSAGE_DETAIL(currentEventId, messageId));
        await loadMessages();
    } catch (error) {
        console.error('Error deleting message:', error);
        alert('Failed to delete message');
    }
}

/**
 * Load polls
 */
async function loadPolls() {
    try {
        const response = await APIClient.get(API_CONFIG.ENDPOINTS.EVENT_POLLS(currentEventId));
        polls = response.polls || [];

        // No transformation needed if backend matches frontend needs
        renderPolls();
    } catch (error) {
        console.error('Error loading polls:', error);
    }
}

/**
 * Render polls
 */
function renderPolls() {
    const container = document.getElementById('pollsList');

    if (polls.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 4rem; color: var(--color-text-secondary);">
                <h3>No polls yet</h3>
                <p>The organizer hasn't created any polls.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = polls.map(poll => {
        const canVote = poll.is_active && !poll.user_voted;
        return `
            <div class="poll-card">
                <div class="poll-header">
                    <h3 class="poll-question">${poll.question}</h3>
                    <span class="poll-status" style="${poll.is_active ? '' : 'background: rgba(239, 68, 68, 0.1); color: #ef4444;'}">
                        ${poll.is_active ? 'Active' : 'Closed'}
                    </span>
                </div>
                <div class="poll-options">
                    ${poll.options.map((option, index) => {
            const hasVotedForThisOption = poll.user_voted && (poll.user_voted.selected_option == index);
            const canVoteOption = poll.is_active && !poll.user_voted;

            if (canVoteOption) {
                return `
                                <div class="poll-option clickable" onclick="votePoll(${poll.poll_id}, ${index})">
                                    <div class="poll-option-content">
                                        <span class="poll-option-text">${option.text}</span>
                                    </div>
                                </div>
                            `;
            } else {
                return `
                            <div class="poll-option ${hasVotedForThisOption ? 'selected' : ''}">
                                <div class="poll-option-result-bg" style="width: ${option.percentage}%"></div>
                                <div class="poll-option-content">
                                    <span class="poll-option-text">${option.text} ${hasVotedForThisOption ? '✓' : ''}</span>
                                    <span class="poll-option-stats">${option.percentage}%</span>
                                </div>
                            </div>
                            `;
            }
        }).join('')}
                </div>
                <div class="poll-footer">
                    <div class="poll-meta">
                        ${poll.total_votes || 0} votes • Created by ${poll.created_by || 'Organizer'}
                    </div>
                    ${isOrganizer ? `
                        <button class="message-action" onclick="closePoll(${poll.poll_id})">
                            ${poll.is_active ? 'Close' : 'Reopen'}
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Vote on poll
 */
async function votePoll(pollId, optionIndex) {
    try {
        await APIClient.post(
            API_CONFIG.ENDPOINTS.POLL_VOTE(currentEventId, pollId),
            { option_index: optionIndex }
        );
        await loadPolls();
    } catch (error) {
        console.error('Error voting:', error);
        alert(error.message || 'Failed to vote on poll');
    }
}

/**
 * Enables the vote button for a poll when an option is selected.
 */
function enableVoteButton(radioElement) {
    const form = radioElement.closest('form');
    if (form) {
        const voteButton = form.querySelector('.btn-vote');
        if (voteButton) {
            voteButton.disabled = false;
        }
    }
}

/**
 * Handles the submission of a poll vote form.
 */
async function submitVote(event, pollId) {
    event.preventDefault();
    const form = event.target;
    const selectedOption = form.querySelector(`input[name="poll-option-${pollId}"]:checked`);

    if (!selectedOption) {
        alert('Please select an option to vote.');
        return;
    }

    const optionIndex = parseInt(selectedOption.value, 10);

    // Call the existing votePoll function
    await votePoll(pollId, optionIndex);
}

/**
 * Close/Reopen poll (organizer only)
 */
async function closePoll(pollId) {
    if (!isOrganizer) return;

    try {
        await APIClient.patch(API_CONFIG.ENDPOINTS.POLL_TOGGLE(currentEventId, pollId));
        await loadPolls();
    } catch (error) {
        console.error('Error toggling poll:', error);
        alert('Failed to toggle poll');
    }
}

/**
 * Open create poll modal
 */
function openCreatePoll() {
    if (!isOrganizer) {
        alert('Only organizers can create polls');
        return;
    }
    document.getElementById('createPollModal').classList.add('active');
}

/**
 * Close create poll modal
 */
function closeCreatePoll() {
    document.getElementById('createPollModal').classList.remove('active');
    document.getElementById('createPollForm').reset();

    // Reset to 2 options
    const builder = document.getElementById('pollOptionsBuilder');
    builder.innerHTML = `
        <div class="poll-option-input">
            <input type="text" class="form-input" placeholder="Option 1" required>
        </div>
        <div class="poll-option-input">
            <input type="text" class="form-input" placeholder="Option 2" required>
        </div>
    `;
}

/**
 * Add poll option
 */
function addPollOption() {
    const builder = document.getElementById('pollOptionsBuilder');
    const optionCount = builder.children.length + 1;

    if (optionCount > 10) {
        alert('Maximum 10 options allowed');
        return;
    }

    const optionDiv = document.createElement('div');
    optionDiv.className = 'poll-option-input';
    optionDiv.innerHTML = `
        <input type="text" class="form-input" placeholder="Option ${optionCount}" required>
        <button type="button" class="btn-remove" onclick="this.parentElement.remove()">×</button>
    `;
    builder.appendChild(optionDiv);
}

/**
 * Submit poll
 */
async function submitPoll(event) {
    event.preventDefault();

    const question = document.getElementById('pollQuestion').value;
    const optionInputs = document.querySelectorAll('#pollOptionsBuilder input');
    const options = Array.from(optionInputs).map(input => input.value);

    try {
        await APIClient.post(
            API_CONFIG.ENDPOINTS.EVENT_POLLS(currentEventId),
            { question, options }
        );

        await loadPolls();
        closeCreatePoll();

        // Switch to polls tab

    } catch (error) {
        console.error('Error creating poll:', error);
        alert('Failed to create poll');
    }
}

/**
 * Load members
 */
async function loadMembers() {
    // Only load if the list is empty to prevent re-fetching
    if (members.length > 0) return;

    const container = document.getElementById('membersList');
    container.innerHTML = '<p style="text-align: center; grid-column: 1 / -1; padding: 4rem; color: var(--color-text-secondary);">Loading members...</p>';

    try {
        const response = await EventsAPI.getCommunityMembers(currentEventId);
        members = response.members || [];
        renderMembers();
    } catch (error) {
        console.error('Error loading members:', error);
        container.innerHTML = '<p style="text-align: center; grid-column: 1 / -1; padding: 4rem; color: var(--color-danger);">Could not load community members.</p>';
    }
}

/**
 * Render members
 */
function renderMembers() {
    const container = document.getElementById('membersList');

    if (members.length === 0) {
        container.innerHTML = '<p style="text-align: center; grid-column: 1 / -1; padding: 4rem; color: var(--color-text-secondary);">No members have joined the community yet.</p>';
        return;
    }

    container.innerHTML = members.map(member => {
        const initials = member.full_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        return `
            <div class="member-card">
                <div class="member-avatar">${initials}</div>
                <div class="member-name">${Utils.escapeHtml(member.full_name)}</div>
                <div class="member-email">${Utils.escapeHtml(member.email)}</div>
                ${isOrganizer && currentUser.user_id != member.user_id ? `
                    <button class="btn-primary btn-sm" style="margin-top: 1rem;" onclick="openDirectMessageModal(${member.user_id}, '${Utils.escapeHtml(member.full_name)}')">
                        Message
                    </button>
                ` : ''}
            </div>
        `;
    }).join('');
}

/**
 * Open modal to send a direct message
 */
function openDirectMessageModal(receiverId, receiverName) {
    const modalContent = `
        <form id="dmForm" onsubmit="handleDirectMessageSubmit(event, ${receiverId})">
            <div class="form-group">
                <label class="form-label">Message</label>
                <textarea class="form-textarea" id="dmTextarea" rows="5" placeholder="Your message to ${receiverName}..." required></textarea>
            </div>
            <button type="submit" class="btn-primary" style="width: 100%;">Send Message</button>
        </form>
    `;
    const modal = createDetailModal(`Message to ${receiverName}`, modalContent);
    document.body.appendChild(modal);
    document.getElementById('dmTextarea').focus();
}

async function handleDirectMessageSubmit(event, receiverId) {
    event.preventDefault();
    const message = document.getElementById('dmTextarea').value.trim();
    if (!message) return;

    try {
        await EventsAPI.sendDirectMessage(currentEventId, receiverId, message);
        Utils.showNotification('Direct message sent successfully!', 'success');
        document.querySelector('#dmForm').closest('.modal-overlay').remove();
    } catch (error) {
        console.error('Error sending direct message:', error);
        Utils.showNotification(error.message || 'Failed to send message.', 'error');
    }
}

/**
 * Switch tabs
 */
function switchTab(tab) {
    currentTab = tab;

    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.closest('.tab-btn').classList.add('active');

    // Update section title
    const titles = {
        chat: 'Chat Room',
        polls: 'Polls',
        members: 'Members',
        marketplace: 'Ticket Marketplace'
    };
    document.getElementById('sectionTitle').textContent = titles[tab];

    // Show/hide sections
    document.getElementById('chatSection').style.display = tab === 'chat' ? 'flex' : 'none';
    document.getElementById('pollsSection').classList.toggle('active', tab === 'polls');
    document.getElementById('membersSection').classList.toggle('active', tab === 'members');

    // Explicit display toggle for marketplace
    const marketEl = document.getElementById('marketplaceSection');
    if (marketEl) marketEl.style.display = tab === 'marketplace' ? 'block' : 'none';

    // Show/hide organizer controls
    const showControls = tab === 'polls' && isOrganizer;
    document.getElementById('organizerControls').style.display = showControls ? 'block' : 'none';

    // Lazy load
    if (tab === 'members') loadMembers();
    if (tab === 'marketplace') loadMarketplaceListings();
}

/**
 * Utility: Format time ago using Intl.RelativeTimeFormat
 */
const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const timeUnits = {
    year: 24 * 60 * 60 * 1000 * 365,
    month: 24 * 60 * 60 * 1000 * 30,
    week: 24 * 60 * 60 * 1000 * 7,
    day: 24 * 60 * 60 * 1000,
    hour: 60 * 60 * 1000,
    minute: 60 * 1000,
    second: 1000
};

function formatTimeAgo(date) {
    const elapsed = date - new Date();

    for (const unit in timeUnits) {
        if (Math.abs(elapsed) > timeUnits[unit] || unit === 'second') {
            return rtf.format(Math.round(elapsed / timeUnits[unit]), unit);
        }
    }
}

/**
 * Marketplace Functions
 */

let marketplaceListings = [];

async function loadMarketplaceListings() {
    const container = document.getElementById('marketplaceList');
    if (!container) return; // Guard clause

    container.innerHTML = '<p style="text-align: center; grid-column: 1 / -1; padding: 4rem; color: var(--color-text-secondary);">Loading listings...</p>';

    try {
        const response = await EventsAPI.getMarketplaceListings(currentEventId);
        marketplaceListings = response.listings || [];
        renderMarketplaceListings();
    } catch (error) {
        console.error('Error loading marketplace:', error);
        container.innerHTML = '<p style="text-align: center; grid-column: 1 / -1; padding: 4rem; color: var(--color-danger);">Could not load marketplace listings.</p>';
    }
}

function renderMarketplaceListings() {
    const container = document.getElementById('marketplaceList');
    if (!container) return;

    if (marketplaceListings.length === 0) {
        container.innerHTML = '<p style="text-align: center; grid-column: 1 / -1; padding: 4rem; color: var(--color-text-secondary);">No tickets for sale currently.</p>';
        return;
    }

    // Group listings by seller to add numbering (Ticket #1, Ticket #2, etc.)
    const groupedListings = {};
    marketplaceListings.forEach(item => {
        if (!groupedListings[item.seller_user_id]) groupedListings[item.seller_user_id] = [];
        groupedListings[item.seller_user_id].push(item);
    });

    // Flatten back to array but with numbering context
    const listingsWithNumbering = Object.values(groupedListings).flatMap(group =>
        group.map((item, index) => ({
            ...item,
            numbering: group.length > 1 ? index + 1 : null
        }))
    );

    // Sort by date created (or whatever original order was, usually date desc)
    listingsWithNumbering.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    container.innerHTML = listingsWithNumbering.map(item => {
        const isMyListing = item.seller_user_id == currentUser.user_id;
        const initials = item.seller_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

        const numberBadge = item.numbering ? `<span style="font-size: 0.8rem; background: var(--color-bg-secondary); padding: 2px 6px; border-radius: 4px; margin-left: 0.5rem; border: 1px solid rgba(212, 175, 55, 0.3);">Ticket #${item.numbering}</span>` : '';

        return `
            <div class="poll-card" style="display: flex; flex-direction: column; gap: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="background: rgba(212, 175, 55, 0.2); color: var(--color-primary); padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.8rem; font-weight: 700;">
                        ${Utils.escapeHtml(item.ticket_type)}
                    </span>
                    <span style="color: var(--color-text-secondary); font-size: 0.85rem;">
                        ${new Date(item.created_at).toLocaleDateString()}
                    </span>
                </div>
                
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                     <div class="member-avatar" style="width: 40px; height: 40px; font-size: 1rem;">${initials}</div>
                     <div>
                        <div style="color: var(--color-text); font-weight: 600; display: flex; align-items: center;">
                            ${Utils.escapeHtml(item.seller_name)}
                            ${numberBadge}
                        </div>
                        <div style="color: var(--color-text-secondary); font-size: 0.8rem;">Seller</div>
                     </div>
                </div>

                <div style="font-size: 1.5rem; font-weight: 700; color: var(--color-text);">
                    GH₵ ${parseFloat(item.price).toFixed(2)}
                </div>

                ${!isMyListing ? `
                    <button class="btn-primary" onclick="openBuyTicketModal(${item.listing_id}, '${Utils.escapeHtml(item.ticket_type)}', ${item.price}, '${Utils.escapeHtml(item.momo_number)}')" style="margin-top: auto;">
                        Buy Ticket
                    </button>
                ` : `
                    <button class="btn-secondary" onclick="removeMarketplaceListing(${item.listing_id})" style="margin-top: auto; border-color: var(--color-danger); color: var(--color-danger);">
                        Remove Listing
                    </button>
                `}
            </div>
        `;
    }).join('');
}

async function removeMarketplaceListing(listingId) {
    if (!confirm('Are you sure you want to remove this ticket from the marketplace?')) return;

    try {
        await APIClient.delete(API_CONFIG.ENDPOINTS.MARKETPLACE_LISTING(currentEventId, listingId));
        Utils.showNotification('Listing removed successfully', 'success');
        loadMarketplaceListings();
    } catch (error) {
        console.error('Error removing listing:', error);
        alert(error.message || 'Failed to remove listing');
    }
}

async function openSellTicketModal() {
    // Check auth
    if (!AuthAPI.isAuthenticated()) {
        alert('Please login to sell tickets.');
        return;
    }

    // Fetch user's tickets first to see if they HAVE any for this event
    Utils.showLoading('Checking your tickets...');

    try {
        const response = await EventsAPI.getMyTickets();
        const myTickets = response.tickets || [];

        // Filter by event ID 
        const eventTickets = myTickets.filter(t => String(t.event_id) === String(currentEventId));

        // Filter by sellable status
        const eligibleTickets = eventTickets.filter(t =>
            t.status === 'registered' || t.status === 'checked_in'
        );

        if (eventTickets.length > 0 && eligibleTickets.length === 0) {
            const hasPending = eventTickets.some(t => t.status === 'pending_confirmation');
            if (hasPending) {
                alert('Your ticket for this event is still pending confirmation. You can only sell tickets once the organizer has confirmed your payment.');
            } else {
                alert('You do not have any sellable tickets for this event.');
            }
            Utils.hideLoading();
            return;
        }

        if (eligibleTickets.length === 0) {
            alert('You do not have any confirmed tickets for this event that can be sold.');
            Utils.hideLoading();
            return;
        }

        // Fetch user's active listings to filter them out
        let activeListings = [];
        try {
            const mResponse = await EventsAPI.getMarketplaceListings(currentEventId);
            const listings = mResponse.listings || [];
            activeListings = listings.filter(l => l.seller_user_id == currentUser.user_id).map(l => l.registration_id);
        } catch (e) {
            console.warn('Could not fetch listings to filter', e);
        }

        // Filter out tickets that are already listed
        const availableTickets = eligibleTickets.filter(t => !activeListings.includes(t.registration_id));

        if (availableTickets.length === 0) {
            alert('You have no available tickets to sell (all your tickets are already listed or pending).');
            Utils.hideLoading();
            return;
        }

        // Calculate price based on the first available ticket
        const initialPrice = parseFloat(availableTickets[0].paid_amount || availableTickets[0].price || 0);
        const fee = initialPrice * 0.15;
        const sellingPrice = initialPrice + fee;

        const modalContent = `
            <div id="sellTicketLoading" style="text-align: center; padding: 2rem; display: none;">
                <div class="loading-spinner"></div>
                <p>Preparing form...</p>
            </div>
            <form id="sellTicketForm" onsubmit="handleSellTicketSubmit(event)">
                <div class="form-group">
                    <label class="form-label">Select Ticket to Sell</label>
                    <select id="sellTicketId" class="form-input" required>
                        ${availableTickets.map((t, i) =>
            `<option value="${t.registration_id}" data-original-price="${t.paid_amount || t.price || 0}" ${availableTickets.length === 1 ? 'selected' : ''}>
                Ticket #${i + 1} - ${t.type} (Original: GH₵${t.paid_amount || t.price || 0})
             </option>`
        ).join('')}
                    </select>
                </div>
                
                <div style="background: rgba(212, 175, 55, 0.1); padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem; text-align: center;">
                     <div style="font-size: 0.9rem; color: var(--color-text-secondary); margin-bottom: 0.25rem;">Fixed Resale Price (Original + 15% Fee)</div>
                     <div id="displaySellingPrice" style="font-size: 1.5rem; font-weight: 700; color: var(--color-primary);">GH₵${sellingPrice.toFixed(2)}</div>
                </div>

                <div class="form-group">
                    <label class="form-label">MoMo Number (for receiving payment)</label>
                    <input type="text" id="sellTicketMomo" class="form-input" placeholder="024xxxxxxx" required>
                </div>
                <button type="submit" class="btn-primary">List Ticket for Sale</button>
            </form>
        `;

        const modal = createDetailModal('Sell Ticket', modalContent);
        document.body.appendChild(modal);

        // Add listener to update price when ticket selection changes
        const select = document.getElementById('sellTicketId');
        if (select) {
            select.addEventListener('change', (e) => {
                const selectedRegId = e.target.value;
                const option = select.options[select.selectedIndex];
                const originalPrice = parseFloat(option.dataset.originalPrice || 0);

                const newSellingPrice = originalPrice * 1.15;
                document.getElementById('displaySellingPrice').textContent = `GH₵${newSellingPrice.toFixed(2)}`;
            });
        }
        Utils.hideLoading(); // Hide loading after modal is prepared
    } catch (error) {
        Utils.hideLoading();
        console.error('Error fetching tickets:', error);
        alert('Failed to check your tickets. Please try again later.');
    }
}

async function handleSellTicketSubmit(event) {
    event.preventDefault();
    const btn = event.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Listing...';

    const regId = document.getElementById('sellTicketId').value;
    // Price is now calculated on backend, but we can verify or just send 0 as placeholder
    // Or we leave it out and backend handles it.
    const momo = document.getElementById('sellTicketMomo').value;

    if (!regId || !momo) {
        alert('Please fill all fields');
        btn.disabled = false;
        btn.textContent = 'List Ticket for Sale';
        return;
    }

    try {
        await EventsAPI.sellTicket(currentEventId, {
            registration_id: regId,
            momo_number: momo
        });

        Utils.showNotification('Ticket listed successfully!', 'success');
        document.querySelector('#sellTicketForm').closest('.modal-overlay').remove();
        loadMarketplaceListings();

    } catch (error) {
        console.error('Error selling ticket:', error);
        Utils.showNotification(error.message || 'Failed to list ticket.', 'error');
        btn.disabled = false;
        btn.textContent = 'List Ticket for Sale';
    }
}

function openBuyTicketModal(listingId, ticketType, price, sellerMomo) {
    const modalContent = `
        <p style="margin-bottom: 1.5rem; color: var(--color-text-secondary);">
            To buy this <strong>${ticketType}</strong> ticket, please allow the system to process the transfer.
            <br><br>
            Please send <strong>GH₵ ${parseFloat(price).toFixed(2)}</strong> to <strong>${sellerMomo}</strong>.
        </p>
        <form id="buyTicketForm" onsubmit="handleBuyTicketSubmit(event, ${listingId})">
            <div class="form-group">
                <label class="form-label">Enter Transaction ID</label>
                <input type="text" id="buyTransId" class="form-input" placeholder="Enter '14' for auto-confirmation" required>
            </div>
            <button type="submit" class="btn-primary">Confirm Payment & Transfer</button>
        </form>
    `;

    const modal = createDetailModal('Buy Ticket', modalContent);
    document.body.appendChild(modal);
}

async function handleBuyTicketSubmit(event, listingId) {
    event.preventDefault();
    const btn = event.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Processing...';

    const transactionId = document.getElementById('buyTransId').value.trim();

    try {
        await EventsAPI.buyTicket(currentEventId, listingId, transactionId);

        Utils.showNotification('Ticket purchased and transferred to you!', 'success');
        document.querySelector('#buyTicketForm').closest('.modal-overlay').remove();
        loadMarketplaceListings();

    } catch (error) {
        console.error('Error buying ticket:', error);
        Utils.showNotification(error.message || 'Failed to buy ticket.', 'error');
        btn.disabled = false;
        btn.textContent = 'Confirm Payment & Transfer';
    }
}

/**
 * Start Countdown Timer
 */
let countdownInterval = null;

function startCountdown(dateStr, timeStr) {
    const container = document.getElementById('countdownContainer');
    const timer = document.getElementById('countdownTimer');

    if (!container || !timer) return;

    // cleanup previous interval if any
    if (countdownInterval) clearInterval(countdownInterval);

    try {
        // Handle undefined or null time
        if (!timeStr) timeStr = '00:00:00';

        const eventDate = new Date(`${dateStr}T${timeStr}`);

        function updateTags() {
            const now = new Date();
            const diff = eventDate - now;

            if (diff <= 0) {
                // Event started
                container.innerHTML = '<div class="event-started">Event Started</div>';
                if (countdownInterval) clearInterval(countdownInterval);
                return;
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            timer.innerHTML = `
                <div class="countdown-item">
                    <div class="countdown-value">${days}</div>
                    <div class="countdown-unit">Days</div>
                </div>
                <div class="countdown-item">
                    <div class="countdown-value">${String(hours).padStart(2, '0')}</div>
                    <div class="countdown-unit">Hrs</div>
                </div>
                <div class="countdown-item">
                    <div class="countdown-value">${String(minutes).padStart(2, '0')}</div>
                    <div class="countdown-unit">Mins</div>
                </div>
                <div class="countdown-item">
                    <div class="countdown-value">${String(seconds).padStart(2, '0')}</div>
                    <div class="countdown-unit">Secs</div>
                </div>
            `;
        }

        updateTags(); // Run immediately
        countdownInterval = setInterval(updateTags, 1000);

    } catch (error) {
        console.error('Error starting countdown:', error);
        container.style.display = 'none';
    }
}
