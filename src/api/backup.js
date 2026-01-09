const express = require('express');
const router = express.Router();
const path = require('path');
const { hasRole } = require('../middleware/auth');

// GET /api/backup - Download the database file (admin only)
router.get('/', hasRole(['admin']), (req, res) => {
    const dbPath = path.join(__dirname, '..', '..', 'database.db');
    res.download(dbPath, 'backup.db', (err) => {
        if (err) {
            console.error('Error downloading database:', err);
            res.status(500).send('Could not download the file.');
        }
    });
});

module.exports = router;
