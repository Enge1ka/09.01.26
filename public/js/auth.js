(async () => {
    try {
        const response = await fetch('/api/auth/session');
        if (!response.ok) {
            window.location.href = '/login.html'; // Not authenticated
            return;
        }
        const user = await response.json();
        if (user.role === 'admin' || user.role === 'tech') {
            // Admins and techs have a different interface
            if (!window.location.pathname.startsWith('/admin')) {
                window.location.href = '/admin/dashboard.html';
            }
        } else {
            // Regular users should not access admin pages
            if (window.location.pathname.startsWith('/admin')) {
                window.location.href = '/dashboard.html';
            }
        }
    } catch (error) {
        window.location.href = '/login.html';
    }
})();
