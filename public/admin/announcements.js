document.addEventListener('DOMContentLoaded', () => {
    const announcementForm = document.getElementById('announcement-form');
    const announcementMessageInput = document.getElementById('announcement-message');
    const announcementsList = document.getElementById('announcements-list');

    const fetchAndRenderAnnouncements = async () => {
        try {
            const response = await fetch('/api/announcements');
            const announcements = await response.json();
            renderAnnouncements(announcements);
        } catch (error) {
            console.error('Failed to fetch announcements:', error);
        }
    };

    const renderAnnouncements = (announcements) => {
        announcementsList.innerHTML = '';
        if (announcements.length === 0) {
            announcementsList.innerHTML = '<p class="text-center text-muted">No announcements posted yet.</p>';
            return;
        }
        announcements.forEach(ann => {
            const item = document.createElement('div');
            item.className = 'list-group-item d-flex justify-content-between align-items-start';
            item.innerHTML = `
                <div class="ms-2 me-auto">
                    <div class="fw-bold">Posted on ${new Date(ann.createdAt).toLocaleString()}</div>
                    ${ann.message}
                </div>
                <button class="btn btn-sm btn-danger" onclick="deleteAnnouncement(${ann.id})">Delete</button>
            `;
            announcementsList.appendChild(item);
        });
    };

    announcementForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const message = announcementMessageInput.value;
        try {
            const response = await fetch('/api/announcements', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message })
            });
            if (!response.ok) throw new Error('Failed to post announcement');
            announcementMessageInput.value = '';
            fetchAndRenderAnnouncements();
        } catch (error) {
            console.error('Post failed:', error);
        }
    });

    window.deleteAnnouncement = async (id) => {
        if (!confirm('Are you sure you want to delete this announcement?')) return;
        try {
            const response = await fetch(`/api/announcements/${id}`, { method: 'DELETE' });
            if (!response.ok) throw new Error('Failed to delete announcement');
            fetchAndRenderAnnouncements();
        } catch (error) {
            console.error('Delete failed:', error);
        }
    };

    fetchAndRenderAnnouncements();
});
