document.addEventListener('DOMContentLoaded', () => {
    const ticketReportsContent = document.getElementById('ticket-reports-content');
    const requisitionReportsContent = document.getElementById('requisition-reports-content');
    const metricsTable = document.getElementById('metrics-table');
    const categoryFilter = document.getElementById('category-filter');
    let categoryChart = null;
    let statusChart = null;
    let allTickets = [];
    let allCategories = [];

    const fetchAndRenderReports = async () => {
        try {
            const [tickets, requisitions, categories, users] = await Promise.all([
                fetch('/api/tickets').then(res => res.json()),
                fetch('/api/requisitions').then(res => res.json()),
                fetch('/api/categories').then(res => res.json()),
                fetch('/api/users').then(res => res.json())
            ]);

            allTickets = tickets;
            allCategories = categories;

            populateCategoryFilter(categories);
            renderTicketReports(tickets, categories);
            renderRequisitionReports(requisitions);
            renderAnalytics(tickets, categories, users);

        } catch (error) {
            console.error('Failed to fetch report data:', error);
        }
    };

    const populateCategoryFilter = (categories) => {
        categoryFilter.innerHTML = '<option value="all">All Categories</option>';
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.name;
            option.textContent = cat.name;
            categoryFilter.appendChild(option);
        });
    };

    categoryFilter.addEventListener('change', () => {
        renderTicketReports(allTickets, allCategories);
    });

    const renderTicketReports = (tickets, categories) => {
        const selectedCategory = categoryFilter.value;
        ticketReportsContent.innerHTML = '';

        const categoriesToRender = selectedCategory === 'all'
            ? categories
            : categories.filter(c => c.name === selectedCategory);

        categoriesToRender.forEach(category => {
            const ticketsInCategory = tickets.filter(t => t.category === category.name);
            if (ticketsInCategory.length === 0) return;

            const section = document.createElement('div');
            section.className = 'printable-area mb-5';
            section.innerHTML = `
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h3>${category.name} Tickets</h3>
                    <div>
                        <button class="btn btn-sm btn-outline-secondary no-print me-2" onclick="window.print()">Print</button>
                        <button class="btn btn-sm btn-outline-success no-print" onclick="exportToCsv('tickets', '${category.name}')">Export to Excel</button>
                    </div>
                </div>
                <table class="table table-bordered table-striped">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Title</th>
                            <th>Description</th>
                            <th>Status</th>
                            <th>Priority</th>
                            <th>User</th>
                            <th>Assigned To</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${ticketsInCategory.map(t => `
                            <tr>
                                <td>${t.id}</td>
                                <td>${t.title}</td>
                                <td>${t.description}</td>
                                <td>${t.status}</td>
                                <td>${t.priority}</td>
                                <td>${t.userName}</td>
                                <td>${t.assignedTo}</td>
                                <td>${new Date(t.dateCreated).toLocaleDateString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
            ticketReportsContent.appendChild(section);
        });
    };

    const renderRequisitionReports = (requisitions) => {
        requisitionReportsContent.innerHTML = '';
        if (requisitions.length === 0) return;

        const section = document.createElement('div');
        section.className = 'printable-area';
        section.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h3>All Requisitions</h3>
                 <div>
                    <button class="btn btn-sm btn-outline-secondary no-print me-2" onclick="window.print()">Print</button>
                    <button class="btn btn-sm btn-outline-success no-print" onclick="exportToCsv('requisitions')">Export to Excel</button>
                </div>
            </div>
            <table class="table table-bordered table-striped">
                 <thead>
                    <tr>
                        <th>ID</th>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th>Urgency</th>
                        <th>User ID</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    ${requisitions.map(r => `
                        <tr>
                            <td>${r.id}</td>
                            <td>${r.itemRequested}</td>
                            <td>${r.quantity}</td>
                            <td>${r.reason}</td>
                            <td>${r.status}</td>
                            <td>${r.urgencyLevel}</td>
                            <td>${r.userId}</td>
                            <td>${new Date(r.dateCreated).toLocaleDateString()}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        requisitionReportsContent.appendChild(section);
    };

    window.exportToCsv = (type, category = '') => {
        let data = type === 'tickets' ? allTickets : [];
        if (type === 'requisitions') {
            data = allRequisitions;
        }

        if (type === 'tickets' && category) {
            data = data.filter(t => t.category === category);
        }

        const headers = Object.keys(data[0]);
        const csvRows = [headers.join(',')];

        for (const row of data) {
            const values = headers.map(header => {
                const escaped = ('' + row[header]).replace(/"/g, '\\"');
                return `"${escaped}"`;
            });
            csvRows.push(values.join(','));
        }

        const blob = new Blob([csvRows.join('\\n')], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.setAttribute('hidden', '');
        a.setAttribute('href', url);
        a.setAttribute('download', `${type}-${category}.csv`);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const renderAnalytics = (tickets, categories, users) => {
        const totalTickets = tickets.length;
        const resolvedTickets = tickets.filter(t => ['Resolved', 'Closed'].includes(t.status));
        const resolutionTimeMs = resolvedTickets
            .map(t => new Date(t.lastUpdated) - new Date(t.dateCreated))
            .reduce((a, b) => a + b, 0);
        const avgResolutionHours = resolvedTickets.length > 0 ? (resolutionTimeMs / resolvedTickets.length / (1000 * 60 * 60)).toFixed(2) : 0;

        const techUsers = users.filter(u => u.role === 'tech');
        const technicianWorkload = techUsers.length > 0 ? (totalTickets / techUsers.length).toFixed(2) : 'N/A';

        metricsTable.innerHTML = `
            <tr><td>Total Tickets</td><td>${totalTickets}</td></tr>
            <tr><td>Resolved Tickets</td><td>${resolvedTickets.length}</td></tr>
            <tr><td>Average Resolution Time (hours)</td><td>${avgResolutionHours}</td></tr>
            <tr><td>Technician Workload</td><td>${technicianWorkload} tickets/tech</td></tr>
        `;

        const categoryCounts = categories.map(c => tickets.filter(t => t.category === c.name).length);
        const statusCounts = tickets.reduce((acc, t) => {
            acc[t.status] = (acc[t.status] || 0) + 1;
            return acc;
        }, {});

        if (categoryChart) categoryChart.destroy();
        categoryChart = new Chart(document.getElementById('category-chart'), {
            type: 'doughnut',
            data: {
                labels: categories.map(c => c.name),
                datasets: [{
                    data: categoryCounts,
                    backgroundColor: ['#1f3a93', '#3498db', '#95a5a6', '#f1c40f', '#e74c3c', '#2ecc71']
                }]
            }
        });

        if (statusChart) statusChart.destroy();
        statusChart = new Chart(document.getElementById('status-chart'), {
            type: 'bar',
            data: {
                labels: Object.keys(statusCounts),
                datasets: [{
                    label: 'Number of Tickets',
                    data: Object.values(statusCounts),
                    backgroundColor: '#1f3a93'
                }]
            },
            options: {
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });
    };

    fetchAndRenderReports();
});
