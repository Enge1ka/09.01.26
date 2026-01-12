const express = require('express');
const router = express.Router();
const { openDb } = require('../database');
const { hasRole } = require('../middleware/auth');
const { Parser } = require('json2csv');

// GET /api/reports/tickets/csv - Download a CSV report of all tickets
router.get('/tickets/csv', hasRole(['admin']), async (req, res) => {
    try {
        const db = await openDb();
        const tickets = await db.all(`
            SELECT t.id, t.title, t.description, c.name as category, t.priority, t.status, t.dateCreated, t.lastUpdated, t.assignedTo, u.username as userName, strftime('%Y-%m', t.dateCreated) as month
            FROM tickets t
            JOIN users u ON t.userId = u.id
            JOIN categories c ON t.categoryId = c.id
        `);

        const fields = ['id', 'title', 'description', 'category', 'priority', 'status', 'dateCreated', 'lastUpdated', 'assignedTo', 'userName', 'month'];
        const opts = { fields };
        const parser = new Parser(opts);
        const csv = parser.parse(tickets);

        res.header('Content-Type', 'text/csv');
        res.attachment('tickets.csv');
        res.send(csv);

    } catch (err) {
        res.status(500).json({ message: 'Failed to generate report.' });
    }
});

// GET /api/reports/requisitions/csv - Download a CSV report of all requisitions
router.get('/requisitions/csv', hasRole(['admin']), async (req, res) => {
    try {
        const db = await openDb();
        const requisitions = await db.all(`
            SELECT r.id, r.itemRequested, r.quantity, r.reason, r.urgencyLevel, r.status, r.dateCreated, u.username as userName, strftime('%Y-%m', r.dateCreated) as month
            FROM requisitions r
            JOIN users u ON r.userId = u.id
        `);

        const fields = ['id', 'itemRequested', 'quantity', 'reason', 'urgencyLevel', 'status', 'dateCreated', 'userName', 'month'];
        const opts = { fields };
        const parser = new Parser(opts);
        const csv = parser.parse(requisitions);

        res.header('Content-Type', 'text/csv');
        res.attachment('requisitions.csv');
        res.send(csv);

    } catch (err) {
        res.status(500).json({ message: 'Failed to generate report.' });
    }
});

module.exports = router;
