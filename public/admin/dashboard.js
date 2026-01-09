document.addEventListener('DOMContentLoaded', () => {
    // State
    let ticketsTable;
    let requisitionsTable;
    let allTickets = [];
    let allRequisitions = [];

    // --- Data Fetching ---
    const fetchAndRenderData = async () => {
        try {
            const [tickets, requisitions, users] = await Promise.all([
                fetch('/api/tickets').then(res => res.json()),
                fetch('/api/requisitions').then(res => res.json()),
                fetch('/api/users').then(res => res.json())
            ]);

            allTickets = tickets;
            allRequisitions = requisitions;

            renderSummaryCards(tickets, requisitions, users);
            renderTicketsTable(tickets);
            renderRequisitionsTable(requisitions);

        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
        }
    };

    // --- Rendering ---
    const renderSummaryCards = (tickets, requisitions, users) => {
        const openTickets = tickets.filter(t => t.status === 'Open' || t.status === 'In Progress').length;
        const pendingRequisitions = requisitions.filter(r => r.status === 'Pending').length;
        const totalUsers = users.length;
        const resolvedToday = tickets.filter(t => {
            const resolvedStatuses = ['Resolved', 'Closed'];
            if (!resolvedStatuses.includes(t.status)) return false;
            const today = new Date();
            const resolvedDate = new Date(t.lastUpdated);
            return today.toDateString() === resolvedDate.toDateString();
        }).length;

        document.getElementById('open-tickets-count').textContent = openTickets;
        document.getElementById('pending-requisitions-count').textContent = pendingRequisitions;
        document.getElementById('resolved-today-count').textContent = resolvedToday;
        document.getElementById('total-users-count').textContent = totalUsers;
    };

    const renderTicketsTable = (tickets) => {
        if (!ticketsTable) {
            ticketsTable = $('#admin-tickets-table').DataTable({ responsive: true });
        }
        ticketsTable.clear();
        tickets.forEach(ticket => {
            const actions = `
                <div class="d-flex flex-column">
                    <select class="form-select form-select-sm mb-2" onchange="updateTicketStatus(${ticket.id}, this.value)">
                        <option ${ticket.status === 'Open' ? 'selected' : ''}>Open</option>
                        <option ${ticket.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                        <option ${ticket.status === 'Awaiting Parts' ? 'selected' : ''}>Awaiting Parts</option>
                        <option ${ticket.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                        <option ${ticket.status === 'Closed' ? 'selected' : ''}>Closed</option>
                    </select>
                    <button class="btn btn-sm btn-outline-secondary" onclick="showTicketDetails(${ticket.id})">Details</button>
                </div>
            `;
            ticketsTable.row.add([
                ticket.id,
                ticket.title,
                ticket.userName,
                ticket.departmentName,
                `<span class="priority-${ticket.priority.toLowerCase()}">${ticket.priority}</span>`,
                `<span class="status-chip status-${ticket.status.toLowerCase().replace(' ', '-')}">${ticket.status}</span>`,
                ticket.assignedTo,
                ticket.filePath ? `<a href="${ticket.filePath}" target="_blank">View</a>` : 'None',
                actions
            ]);
        });
        ticketsTable.draw();
    };

    const renderRequisitionsTable = (requisitions) => {
        if (!requisitionsTable) {
            requisitionsTable = $('#admin-requisitions-table').DataTable({ responsive: true });
        }
        requisitionsTable.clear();
        requisitions.forEach(req => {
            const actions = `
                <div class="d-flex flex-column">
                    <select class="form-select form-select-sm mb-2" onchange="updateRequisitionStatus(${req.id}, this.value)">
                        <option ${req.status === 'Pending' ? 'selected' : ''}>Pending</option>
                        <option ${req.status === 'Approved' ? 'selected' : ''}>Approved</option>
                        <option ${req.status === 'Declined' ? 'selected' : ''}>Declined</option>
                        <option ${req.status === 'Fulfilled' ? 'selected' : ''}>Fulfilled</option>
                    </select>
                    <button class="btn btn-sm btn-outline-secondary" onclick="showRequisitionDetails(${req.id})">Details</button>
                </div>
            `;
            requisitionsTable.row.add([
                req.id,
                req.itemRequested,
                req.userId,
                req.urgencyLevel,
                req.status,
                req.filePath ? `<a href="${req.filePath}" target="_blank">View</a>` : 'None',
                actions
            ]);
        });
        requisitionsTable.draw();
    };

    // --- Modal Logic ---
    window.showTicketDetails = (ticketId) => {
        const ticket = allTickets.find(t => t.id === ticketId);
        if (!ticket) return;

        const modalTitle = document.getElementById('details-modal-title');
        const modalBody = document.getElementById('details-modal-body');

        modalTitle.textContent = `Ticket #${ticket.id}: ${ticket.title}`;
        modalBody.innerHTML = `
            <p><strong>Description:</strong></p>
            <p>${ticket.description || 'No description provided.'}</p>
            <hr>
            <p><strong>Submitted By:</strong> ${ticket.userName}</p>
            <p><strong>Department:</strong> ${ticket.departmentName}</p>
            <p><strong>Date Submitted:</strong> ${new Date(ticket.dateCreated).toLocaleString()}</p>
        `;

        const detailsModal = new bootstrap.Modal(document.getElementById('details-modal'));
        detailsModal.show();
    };

    window.showRequisitionDetails = (reqId) => {
        const requisition = allRequisitions.find(r => r.id === reqId);
        if (!requisition) return;

        const modalTitle = document.getElementById('details-modal-title');
        const modalBody = document.getElementById('details-modal-body');

        modalTitle.textContent = `Requisition #${requisition.id}: ${requisition.itemRequested}`;
        modalBody.innerHTML = `
            <p><strong>Reason for Request:</strong></p>
            <p>${requisition.reason || 'No reason provided.'}</p>
            <hr>
            <p><strong>Quantity:</strong> ${requisition.quantity}</p>
             <p><strong>Submitted By:</strong> User ID ${requisition.userId}</p>
            <p><strong>Date Submitted:</strong> ${new Date(requisition.dateCreated).toLocaleString()}</p>
        `;

        const detailsModal = new bootstrap.Modal(document.getElementById('details-modal'));
        detailsModal.show();
    };


    // --- Update Logic ---
    window.updateTicketStatus = async (ticketId, newStatus) => {
        try {
            const response = await fetch(`/api/tickets/${ticketId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if (!response.ok) throw new Error('Failed to update ticket');
            fetchAndRenderData();
        } catch (error) {
            console.error('Update failed:', error);
        }
    };

    window.updateRequisitionStatus = async (reqId, newStatus) => {
        try {
            const response = await fetch(`/api/requisitions/${reqId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if (!response.ok) throw new Error('Failed to update requisition');
            fetchAndRenderData();
        } catch (error) {
            console.error('Update failed:', error);
        }
    };

    // --- Initial Load ---
    fetchAndRenderData();
});
