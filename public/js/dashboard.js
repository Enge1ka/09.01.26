document.addEventListener('DOMContentLoaded', () => {
    const openTicketsCount = document.getElementById('open-tickets-count');
    const pendingRequisitionsCount = document.getElementById('pending-requisitions-count');
    const resolvedTicketsCount = document.getElementById('resolved-tickets-count');
    const announcementsList = document.getElementById('announcements-list');

    const fetchData = async () => {
        try {
            const [activeTickets, archivedTickets, requisitions, announcements] = await Promise.all([
                fetch('/api/tickets').then(res => res.json()),
                fetch('/api/tickets/archived').then(res => res.json()),
                fetch('/api/requisitions').then(res => res.json()),
                fetch('/api/announcements').then(res => res.json())
            ]);

            openTicketsCount.textContent = activeTickets.length;
            pendingRequisitionsCount.textContent = requisitions.length;
            resolvedTicketsCount.textContent = archivedTickets.length;
            renderAnnouncements(announcements);

        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
        }
    };

    const renderAnnouncements = (announcements) => {
        announcementsList.innerHTML = '';
        if (announcements.length === 0) {
            announcementsList.innerHTML = '<p class="text-center text-muted">No announcements at this time.</p>';
            return;
        }
        announcements.forEach(ann => {
            const item = document.createElement('div');
            item.className = 'alert alert-info';
            item.innerHTML = `
                <h5 class="alert-heading">Announcement</h5>
                <p>${ann.message}</p>
                <hr>
                <p class="mb-0 small text-muted">Posted on ${new Date(ann.createdAt).toLocaleString()}</p>
            `;
            announcementsList.appendChild(item);
        });
    };

    fetchData();
});
