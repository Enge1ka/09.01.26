document.addEventListener('DOMContentLoaded', () => {
    let usersTable;
    let allUsers = [];
    let allDepartments = [];
    const userForm = document.getElementById('user-form');
    const userIdInput = document.getElementById('user-id');
    const formTitle = document.getElementById('user-form-title');
    const passwordInput = document.getElementById('password');
    const cancelBtn = document.getElementById('cancel-edit');

    const fetchUsersAndDepartments = async () => {
        try {
            const [usersRes, deptsRes] = await Promise.all([
                fetch('/api/users'),
                fetch('/api/departments')
            ]);
            allUsers = await usersRes.json();
            allDepartments = await deptsRes.json();
            renderUsersTable();
            populateDepartments();
        } catch (error) {
            console.error('Failed to fetch data:', error);
        }
    };

    const populateDepartments = () => {
        const deptSelect = document.getElementById('department');
        deptSelect.innerHTML = '';
        allDepartments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.id;
            option.textContent = dept.name;
            deptSelect.appendChild(option);
        });
    };

    const renderUsersTable = () => {
        if (!usersTable) {
            usersTable = $('#users-table').DataTable({ responsive: true });
        }
        usersTable.clear();
        allUsers.forEach(user => {
            const department = allDepartments.find(d => d.id === user.departmentId)?.name || 'N/A';
            const actions = `
                <button class="btn btn-sm btn-primary" onclick="editUser(${user.id})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteUser(${user.id})">Delete</button>
            `;
            usersTable.row.add([user.id, user.username, user.role, department, actions]);
        });
        usersTable.draw();
    };

    userForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = userIdInput.value;
        const url = id ? `/api/users/${id}` : '/api/users';
        const method = id ? 'PUT' : 'POST';

        const body = {
            username: document.getElementById('username').value,
            role: document.getElementById('role').value,
            departmentId: document.getElementById('department').value
        };
        if (passwordInput.value || !id) {
            body.password = passwordInput.value;
        }

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (!response.ok) throw new Error('Failed to save user');
            resetForm();
            fetchUsersAndDepartments();
        } catch (error) {
            console.error('Save failed:', error);
        }
    });

    window.editUser = (id) => {
        const user = allUsers.find(u => u.id === id);
        if (!user) return;
        formTitle.textContent = 'Edit User';
        userIdInput.value = user.id;
        document.getElementById('username').value = user.username;
        document.getElementById('username').disabled = true;
        passwordInput.required = false;
        document.getElementById('role').value = user.role;
        document.getElementById('department').value = user.departmentId;
        cancelBtn.style.display = 'inline-block';
    };

    window.deleteUser = async (id) => {
        if (!confirm('Are you sure you want to delete this user?')) return;
        try {
            const response = await fetch(`/api/users/${id}`, { method: 'DELETE' });
            if (!response.ok) throw new Error('Failed to delete user');
            fetchUsersAndDepartments();
        } catch (error) {
            console.error('Delete failed:', error);
        }
    };

    const resetForm = () => {
        userForm.reset();
        formTitle.textContent = 'Add New User';
        userIdInput.value = '';
        document.getElementById('username').disabled = false;
        passwordInput.required = true;
        cancelBtn.style.display = 'none';
    };

    cancelBtn.addEventListener('click', resetForm);

    fetchUsersAndDepartments();
});
