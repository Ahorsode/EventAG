// Event Form Submission Handler
async function handleEventFormSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const imageInput = document.getElementById('eventImage');
    const submitButton = form.querySelector('button[type="submit"]');

    try {
        // Disable submit button
        submitButton.disabled = true;
        submitButton.textContent = 'Uploading...';

        // Upload image first
        let imagePath = '';
        if (imageInput.files && imageInput.files[0]) {
            const uploadResult = await APIClient.uploadImage(imageInput.files[0]);
            imagePath = uploadResult.image_path;
        } else {
            showNotification('Please select an image', 'error');
            submitButton.disabled = false;
            submitButton.textContent = 'Create Event';
            return;
        }

        // Prepare event data
        const eventData = {
            title: document.getElementById('eventName').value,
            description: document.getElementById('eventDescription').value,
            category_id: document.getElementById('eventCategory').value,
            date: document.getElementById('eventDate').value,
            time: document.getElementById('eventTime').value,
            location: document.getElementById('eventLocation').value,
            capacity: parseInt(document.getElementById('eventCapacity').value),
            price: parseFloat(document.getElementById('eventPrice').value),
            available: parseInt(document.getElementById('eventAvailable').value),
            image_url: imagePath  // Use the uploaded image path
        };

        submitButton.textContent = 'Creating Event...';

        // Create event
        await AdminAPI.createEvent(eventData);

        showNotification('Event created successfully!', 'success');
        closeModal('addEventModal');
        form.reset();
        await loadDashboardData();

    } catch (error) {
        console.error('Event creation error:', error);
        showNotification(error.message || 'Failed to create event', 'error');
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Create Event';
    }
}

// Attach event listener when DOM is ready
document.addEventListener('DOMContentLoaded', function () {
    const eventForm = document.querySelector('#addEventModal form');
    if (eventForm) {
        eventForm.addEventListener('submit', handleEventFormSubmit);
    }
});
