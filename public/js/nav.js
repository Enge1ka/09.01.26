document.addEventListener('DOMContentLoaded', () => {
    const navPlaceholder = document.getElementById('nav-placeholder');

    fetch('/nav.html')
        .then(response => response.text())
        .then(data => {
            navPlaceholder.innerHTML = data;

            // Fetch user session and update profile menu
            fetch('/api/auth/session')
                .then(res => res.json())
                .then(user => {
                    if (user) {
                        const usernamePlaceholder = document.getElementById('username-placeholder');
                        usernamePlaceholder.textContent = `${user.username} (${user.role})`;

                        if (user.role === 'admin') {
                            document.querySelectorAll('.user-only').forEach(el => el.style.display = 'none');
                        } else {
                            document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
                        }
                    }
                });

            // Handle logout
            const logoutLink = document.getElementById('logout-link');
            if (logoutLink) {
                logoutLink.addEventListener('click', async (e) => {
                    e.preventDefault();
                    await fetch('/api/auth/logout', { method: 'POST' });
                    window.location.href = '/login.html';
                });
            }
        });
});
