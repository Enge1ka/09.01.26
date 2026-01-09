const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { openDb, ticketStatuses } = require('../database');
const { isAuthenticated, hasRole } = require('../middleware/auth');

// Multer setup for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});
const upload = multer({ storage });

// Helper function to get tickets with all necessary joins
async function getTickets(isArchived, user) {
    const db = await openDb();
    const { role, id: userId } = user;

    let query = `
        SELECT
            t.id, t.title, t.description, c.name as category, t.priority, t.status,
            t.dateCreated, t.lastUpdated, t.assignedTo, t.userId, t.filePath,
            u.username as userName,
            d.name as departmentName
        FROM tickets t
        LEFT JOIN users u ON t.userId = u.id
        LEFT JOIN departments d ON u.departmentId = d.id
        LEFT JOIN categories c ON t.categoryId = c.id
    `;

    let conditions = [];
    let params = [];
    const closedStatuses = ticketStatuses.closed;

    if (isArchived) {
        conditions.push(`t.status IN (${closedStatuses.map(() => '?').join(',')})`);
        params.push(...closedStatuses);
    } else {
        conditions.push(`t.status NOT IN (${closedStatuses.map(() => '?').join(',')})`);
        params.push(...closedStatuses);
    }

    if (role === 'user') {
        conditions.push('t.userId = ?');
        params.push(userId);
    }

    if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY t.lastUpdated DESC';

    return db.all(query, params);
}

// GET /api/tickets - Get ACTIVE tickets
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const tickets = await getTickets(false, req.session.user);
        res.json(tickets);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to retrieve tickets.' });
    }
});

// GET /api/tickets/archived - Get ARCHIVED tickets
router.get('/archived', isAuthenticated, async (req, res) => {
    try {
        const tickets = await getTickets(true, req.session.user);
        res.json(tickets);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to retrieve archived tickets.' });
    }
});

// POST /api/tickets - Create a new ticket
router.post('/', isAuthenticated, upload.single('attachment'), async (req, res) => {
    const { title, description, categoryId, priority } = req.body;
    const { id: userId } = req.session.user;
    const filePath = req.file ? `/uploads/${req.file.filename}` : null;

    if (!title || !description || !categoryId || !priority) {
        return res.status(400).json({ message: 'Missing required fields' });
    }

    try {
        const db = await openDb();

        // Get the category to find out who is in charge
        const category = await db.get('SELECT inCharge FROM categories WHERE id = ?', categoryId);
        if (!category) {
            return res.status(400).json({ message: 'Invalid category' });
        }

        const assignedTo = category.inCharge;
        const now = new Date().toISOString();

        const sql = `
            INSERT INTO tickets (title, description, categoryId, priority, status, dateCreated, lastUpdated, userId, assignedTo, filePath)
            VALUES (?, ?, ?, ?, 'Open', ?, ?, ?, ?, ?)
        `;
        const params = [title, description, categoryId, priority, now, now, userId, assignedTo, filePath];

        const result = await db.run(sql, params);
        const newTicket = await db.get('SELECT * FROM tickets WHERE id = ?', result.lastID);
        res.status(201).json(newTicket);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to create ticket.' });
    }
});

// PUT /api/tickets/:id - Update a ticket
router.put('/:id', isAuthenticated, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const { role, id: userId } = req.session.user;

    if (!status) {
        return res.status(400).json({ message: 'Status field is required for update.' });
    }

    try {
        const db = await openDb();
        const ticket = await db.get('SELECT * FROM tickets WHERE id = ?', id);

        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        // User can close their own ticket, admin/tech can change any status
        const isOwner = ticket.userId === userId;
        const isAdminOrTech = role === 'admin' || role === 'tech';
        const isClosing = status === 'Resolved';

        if (!isAdminOrTech && (!isOwner || !isClosing)) {
            return res.status(403).json({ message: 'Forbidden: You do not have permission to perform this action.' });
        }

        const sql = 'UPDATE tickets SET status = ?, lastUpdated = ? WHERE id = ?';
        const params = [status, new Date().toISOString(), id];

        const result = await db.run(sql, params);
        if (result.changes === 0) {
            // This case should be rare given the check above, but it's good practice
            return res.status(404).json({ message: 'Ticket not found or no changes made' });
        }
        res.json({ id: parseInt(id), status });
    } catch (err) {
        console.error(err)
        res.status(500).json({ message: 'Failed to update ticket.' });
    }
});

module.exports = router;
