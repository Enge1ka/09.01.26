const express = require('express');
const router = express.Router();
const { openDb } = require('../database');
const { hasRole, isAuthenticated } = require('../middleware/auth');

// GET /api/announcements - Get all announcements (all authenticated users)
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const db = await openDb();
        const announcements = await db.all('SELECT * FROM announcements ORDER BY createdAt DESC');
        res.json(announcements);
    } catch (err) {
        res.status(500).json({ message: 'Failed to retrieve announcements.' });
    }
});

// POST /api/announcements - Create a new announcement (admin only)
router.post('/', hasRole(['admin']), async (req, res) => {
    const { message } = req.body;
    if (!message) {
        return res.status(400).json({ message: 'Missing required field: message' });
    }

    const sql = 'INSERT INTO announcements (message, createdAt) VALUES (?, ?)';
    const params = [message, new Date().toISOString()];

    try {
        const db = await openDb();
        const result = await db.run(sql, params);
        res.status(201).json({ id: result.lastID, message, createdAt: params[1] });
    } catch (err) {
        res.status(500).json({ message: 'Failed to create announcement.' });
    }
});

// DELETE /api/announcements/:id - Delete an announcement (admin only)
router.delete('/:id', hasRole(['admin']), async (req, res) => {
    const { id } = req.params;
    try {
        const db = await openDb();
        const result = await db.run('DELETE FROM announcements WHERE id = ?', id);
        if (result.changes === 0) {
            return res.status(404).json({ message: 'Announcement not found' });
        }
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete announcement.' });
    }
});

module.exports = router;
