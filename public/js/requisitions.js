document.addEventListener('DOMContentLoaded', () => {
    // --- Selectors ---
    const requisitionForm = document.getElementById('requisition-form');
    const requisitionList = document.getElementById('requisition-list');

    // --- Data Fetching ---
    const fetchRequisitions = async () => {
        try {
            const response = await fetch('/api/requisitions');
            const requisitions = await response.json();
            renderRequisitions(requisitions);
        } catch (error) {
            console.error('Failed to fetch requisitions:', error);
        }
    };

    // --- Rendering ---
    const renderRequisitions = (requisitions) => {
        const table = $('#requisitions-table').DataTable();
        table.clear();
        requisitions.forEach(req => {
            table.row.add([
                req.id,
                req.itemRequested,
                req.quantity,
                req.status,
                new Date(req.dateCreated).toLocaleDateString(),
                req.filePath ? `<a href="${req.filePath}" target="_blank">View</a>` : 'None'
            ]);
        });
        table.draw();
    };

    // --- Event Handlers & Actions ---
    requisitionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('itemRequested', document.getElementById('item').value);
        formData.append('quantity', document.getElementById('quantity').value);
        formData.append('reason', document.getElementById('reason').value);
        formData.append('urgencyLevel', document.getElementById('urgency').value);

        const attachment = document.getElementById('attachment').files[0];
        if (attachment) {
            formData.append('attachment', attachment);
        }

        try {
            const response = await fetch('/api/requisitions', {
                method: 'POST',
                body: formData
            });
            if (!response.ok) throw new Error('Failed to create requisition');
            requisitionForm.reset();
            fetchRequisitions(); // Re-fetch requisitions
            showToast('success', 'Requisition submitted successfully');
        } catch (error) {
            console.error(error);
            showToast('error', 'Error creating requisition.');
        }
    });

    // --- Initial Load ---
    $('#requisitions-table').DataTable({
        responsive: true
    });
    fetchRequisitions();
});
