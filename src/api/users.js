const express = require('express');
const router = express.Router();
const { openDb } = require('../database');
const { hasRole, isAuthenticated } = require('../middleware/auth');

// GET /api/users - Get all users (admin only)
router.get('/', hasRole(['admin']), async (req, res) => {
    try {
        const db = await openDb();
        const users = await db.all('SELECT id, username, role, departmentId FROM users');
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: 'Failed to retrieve users.' });
    }
});

// POST /api/users - Create a new user (admin only)
router.post('/', hasRole(['admin']), async (req, res) => {
    const { username, password, role, departmentId } = req.body;
    if (!username || !password || !role || !departmentId) {
        return res.status(400).json({ message: 'Missing required fields' });
    }

    const sql = 'INSERT INTO users (username, password, role, departmentId) VALUES (?, ?, ?, ?)';
    const params = [username, password, role, departmentId];

    try {
        const db = await openDb();
        const result = await db.run(sql, params);
        res.status(201).json({ id: result.lastID, username, role, departmentId });
    } catch (err) {
        res.status(500).json({ message: 'Failed to create user.' });
    }
});

// PUT /api/users/:id - Update a user
router.put('/:id', isAuthenticated, async (req, res) => {
    const { id } = req.params;
    const { role, departmentId, password } = req.body;
    const { id: currentUserId, role: currentUserRole } = req.session.user;

    // A user can update their own info, or an admin can update any user's info
    if (currentUserId !== parseInt(id) && currentUserRole !== 'admin') {
        return res.status(403).json({ message: 'Forbidden' });
    }

    let sql = 'UPDATE users SET ';
    const params = [];

    if (currentUserRole === 'admin' && role) {
        sql += 'role = ?, ';
        params.push(role);
    }
    if (departmentId) {
        sql += 'departmentId = ?, ';
        params.push(departmentId);
    }
    if (password) {
        sql += 'password = ?, ';
        params.push(password);
    }

    sql = sql.slice(0, -2); // Remove trailing comma and space
    sql += ' WHERE id = ?';
    params.push(id);

    try {
        const db = await openDb();
        const result = await db.run(sql, params);
        if (result.changes === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ message: 'User updated successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update user.' });
    }
});

// DELETE /api/users/:id - Delete a user (admin only)
router.delete('/:id', hasRole(['admin']), async (req, res) => {
    const { id } = req.params;
    try {
        const db = await openDb();
        const result = await db.run('DELETE FROM users WHERE id = ?', id);
        if (result.changes === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete user.' });
    }
});


module.exports = router;
