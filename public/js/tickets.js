document.addEventListener('DOMContentLoaded', () => {
    // --- Selectors ---
    const ticketForm = document.getElementById('ticket-form');
    const ticketList = document.getElementById('ticket-list');
    const resolvedTicketList = document.getElementById('resolved-ticket-list');
    const categorySelect = document.getElementById('category');

    // --- Data Fetching ---
    const fetchCategories = async () => {
        try {
            const response = await fetch('/api/categories');
            const categories = await response.json();
            renderCategories(categories);
        } catch (error) {
            console.error('Failed to fetch categories:', error);
        }
    };

    const fetchData = async () => {
        try {
            const [activeTickets, archivedTickets] = await Promise.all([
                fetch('/api/tickets').then(res => res.json()),
                fetch('/api/tickets/archived').then(res => res.json())
            ]);
            renderActiveTickets(activeTickets);
            renderResolvedTickets(archivedTickets);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        }
    };

    // --- Rendering ---
    const renderActiveTickets = (tickets) => {
        const table = $('#tickets-table').DataTable();
        table.clear();
        tickets.forEach(ticket => {
            table.row.add([
                ticket.id,
                ticket.title,
                ticket.category,
                ticket.priority,
                `<span class="status-chip status-${ticket.status.toLowerCase().replace(' ', '-')}">${ticket.status}</span>`,
                ticket.assignedTo,
                new Date(ticket.lastUpdated).toLocaleDateString(),
                ticket.filePath ? `<a href="${ticket.filePath}" target="_blank">View</a>` : 'None'
            ]);
        });
        table.draw();
    };

    const renderResolvedTickets = (tickets) => {
        const table = $('#resolved-tickets-table').DataTable();
        table.clear();
        tickets.forEach(ticket => {
            table.row.add([
                ticket.id,
                ticket.title,
                ticket.category,
                ticket.status,
                new Date(ticket.lastUpdated).toLocaleDateString()
            ]);
        });
        table.draw();
    };

    const renderCategories = (categories) => {
        categorySelect.innerHTML = '<option value="">Select a category</option>';
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            categorySelect.appendChild(option);
        });
    };

    // --- Event Handlers & Actions ---
    ticketForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitButton = ticketForm.querySelector('button[type="submit"]');
        const spinner = submitButton.querySelector('.spinner-border');

        spinner.classList.remove('d-none');
        submitButton.disabled = true;

        const formData = new FormData();
        formData.append('title', document.getElementById('title').value);
        formData.append('description', document.getElementById('description').value);
        formData.append('categoryId', document.getElementById('category').value);
        formData.append('priority', document.getElementById('priority').value);

        const attachment = document.getElementById('attachment').files[0];
        if (attachment) {
            formData.append('attachment', attachment);
        }

        try {
            const response = await fetch('/api/tickets', {
                method: 'POST',
                body: formData
            });
            if (!response.ok) throw new Error('Failed to create ticket');
            ticketForm.reset();
            fetchData(); // Re-fetch all data
            showToast('success', 'Ticket created successfully');
        } catch (error) {
            console.error(error);
            showToast('error', 'Error creating ticket.');
        } finally {
            spinner.classList.add('d-none');
            submitButton.disabled = false;
        }
    });

    window.confirmResolution = async (ticketId) => {
        try {
            const response = await fetch(`/api/tickets/${ticketId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'Resolved' })
            });
            if (!response.ok) throw new Error('Failed to confirm resolution');
            fetchData(); // Re-fetch all data to move ticket to history
            showToast('success', 'Ticket resolution confirmed');
        } catch (error) {
            console.error(error);
            showToast('error', 'Error confirming resolution.');
        }
    };

    // --- Initial Load ---
    $('#tickets-table').DataTable({
        responsive: true
    });
    $('#resolved-tickets-table').DataTable({
        responsive: true
    });
    fetchCategories();
    fetchData();
});
