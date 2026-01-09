document.addEventListener('DOMContentLoaded', () => {
    const profileForm = document.getElementById('profile-form');
    const usernameInput = document.getElementById('username');
    const departmentSelect = document.getElementById('department');
    const newPasswordInput = document.getElementById('new-password');
    const confirmPasswordInput = document.getElementById('confirm-password');
    let currentUser = null;

    const fetchUserData = async () => {
        try {
            const [userRes, deptsRes] = await Promise.all([
                fetch('/api/auth/session'),
                fetch('/api/departments')
            ]);
            currentUser = await userRes.json();
            const departments = await deptsRes.json();

            usernameInput.value = currentUser.username;
            populateDepartments(departments, currentUser.departmentId);

        } catch (error) {
            console.error('Failed to fetch user data:', error);
        }
    };

    const populateDepartments = (departments, currentDeptId) => {
        departmentSelect.innerHTML = '';
        departments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.id;
            option.textContent = dept.name;
            if (dept.id === currentDeptId) {
                option.selected = true;
            }
            departmentSelect.appendChild(option);
        });
    };

    profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const departmentId = departmentSelect.value;
        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (newPassword && newPassword !== confirmPassword) {
            Swal.fire('Error', 'Passwords do not match.', 'error');
            return;
        }

        const body = { departmentId };
        if (newPassword) {
            body.password = newPassword;
        }

        try {
            const response = await fetch(`/api/users/${currentUser.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (!response.ok) throw new Error('Failed to update profile');

            Swal.fire('Success', 'Profile updated successfully!', 'success');
            newPasswordInput.value = '';
            confirmPasswordInput.value = '';

        } catch (error) {
            console.error('Update failed:', error);
            Swal.fire('Error', 'Failed to update profile.', 'error');
        }
    });

    fetchUserData();
});
