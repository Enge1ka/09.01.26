document.addEventListener('DOMContentLoaded', () => {
    let departmentsTable;
    let categoriesTable;

    const fetchAndRenderData = async () => {
        try {
            const [deptsRes, catsRes] = await Promise.all([
                fetch('/api/departments'),
                fetch('/api/categories')
            ]);
            const departments = await deptsRes.json();
            const categories = await catsRes.json();
            renderDepartmentsTable(departments);
            renderCategoriesTable(categories);
        } catch (error) {
            console.error('Failed to fetch settings data:', error);
        }
    };

    const renderDepartmentsTable = (departments) => {
        if (!departmentsTable) {
            departmentsTable = $('#departments-table').DataTable({ responsive: true, "pageLength": 5 });
        }
        departmentsTable.clear();
        departments.forEach(dept => {
            const actions = `<button class="btn btn-sm btn-danger" onclick="deleteDepartment(${dept.id})">Delete</button>`;
            departmentsTable.row.add([dept.id, dept.name, actions]);
        });
        departmentsTable.draw();
    };

    const renderCategoriesTable = (categories) => {
        if (!categoriesTable) {
            categoriesTable = $('#categories-table').DataTable({ responsive: true, "pageLength": 5 });
        }
        categoriesTable.clear();
        categories.forEach(cat => {
            const actions = `<button class="btn btn-sm btn-danger" onclick="deleteCategory(${cat.id})">Delete</button>`;
            categoriesTable.row.add([cat.id, cat.name, actions]);
        });
        categoriesTable.draw();
    };

    document.getElementById('department-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('department-name').value;
        try {
            await fetch('/api/departments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
            document.getElementById('department-name').value = '';
            fetchAndRenderData();
        } catch (error) {
            console.error('Failed to add department:', error);
        }
    });

    document.getElementById('category-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('category-name').value;
        try {
            await fetch('/api/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, inCharge: 'Unassigned' })
            });
            document.getElementById('category-name').value = '';
            fetchAndRenderData();
        } catch (error) {
            console.error('Failed to add category:', error);
        }
    });

    window.deleteDepartment = async (id) => {
        if (!confirm('Are you sure? Deleting a department may affect existing users.')) return;
        try {
            await fetch(`/api/departments/${id}`, { method: 'DELETE' });
            fetchAndRenderData();
        } catch (error) {
            console.error('Failed to delete department:', error);
        }
    };

    window.deleteCategory = async (id) => {
        if (!confirm('Are you sure? Deleting a category may affect existing tickets.')) return;
        try {
            await fetch(`/api/categories/${id}`, { method: 'DELETE' });
            fetchAndRenderData();
        } catch (error) {
            console.error('Failed to delete category:', error);
        }
    };

    fetchAndRenderData();
});
