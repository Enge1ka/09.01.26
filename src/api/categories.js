const express = require('express');
const router = express.Router();
const { openDb } = require('../database');
const { hasRole, isAuthenticated } = require('../middleware/auth');

// GET /api/categories - Get all categories (all authenticated users)
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const db = await openDb();
        const categories = await db.all('SELECT * FROM categories ORDER BY name');
        res.json(categories);
    } catch (err) {
        res.status(500).json({ message: 'Failed to retrieve categories.' });
    }
});

// POST /api/categories - Create a new category (admin only)
router.post('/', hasRole(['admin']), async (req, res) => {
    const { name, inCharge } = req.body;
    if (!name || !inCharge) {
        return res.status(400).json({ message: 'Missing required fields' });
    }

    try {
        const db = await openDb();
        const result = await db.run('INSERT INTO categories (name, inCharge) VALUES (?, ?)', [name, inCharge]);
        res.status(201).json({ id: result.lastID, name, inCharge });
    } catch (err) {
        if (err.code === 'SQLITE_CONSTRAINT') {
            return res.status(409).json({ message: 'Category name already exists' });
        }
        res.status(500).json({ message: 'Failed to create category.' });
    }
});

// DELETE /api/categories/:id - Delete a category (admin only)
router.delete('/:id', hasRole(['admin']), async (req, res) => {
    const { id } = req.params;
    try {
        const db = await openDb();
        const result = await db.run('DELETE FROM categories WHERE id = ?', id);
        if (result.changes === 0) {
            return res.status(404).json({ message: 'Category not found' });
        }
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete category.' });
    }
});

module.exports = router;
