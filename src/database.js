const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

let db;

async function openDb() {
    if (db) return db;
    db = await open({
        filename: './database.db',
        driver: sqlite3.Database
    });
    return db;
}

async function initializeDatabase() {
    const db = await openDb();

    await db.exec('PRAGMA foreign_keys = ON;');

    await db.exec(`
        CREATE TABLE IF NOT EXISTS departments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
        );
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('admin', 'tech', 'user')),
            departmentId INTEGER,
            FOREIGN KEY (departmentId) REFERENCES departments (id)
        );
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            inCharge TEXT NOT NULL
        );
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            categoryId INTEGER NOT NULL,
            priority TEXT NOT NULL,
            status TEXT NOT NULL,
            dateCreated TEXT NOT NULL,
            lastUpdated TEXT NOT NULL,
            assignedTo TEXT,
            filePath TEXT,
            userId INTEGER,
            FOREIGN KEY (userId) REFERENCES users (id),
            FOREIGN KEY (categoryId) REFERENCES categories (id)
        );
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS requisitions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            itemRequested TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            reason TEXT NOT NULL,
            urgencyLevel TEXT NOT NULL,
            status TEXT NOT NULL,
            dateCreated TEXT NOT NULL,
            filePath TEXT,
            userId INTEGER,
            FOREIGN KEY (userId) REFERENCES users (id)
        );
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER,
            message TEXT NOT NULL,
            isRead BOOLEAN NOT NULL DEFAULT 0,
            createdAt TEXT NOT NULL,
            FOREIGN KEY (userId) REFERENCES users (id)
        );
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS announcements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            message TEXT NOT NULL,
            createdAt TEXT NOT NULL
        );
    `);

    // Seed initial data
    const depts = await db.get('SELECT COUNT(id) as count FROM departments');
    if (depts.count === 0) {
        await db.run("INSERT INTO departments (name) VALUES ('IT Support'), ('Human Resources'), ('Sales'), ('General')");
    }

    const users = await db.get('SELECT COUNT(id) as count FROM users');
    if (users.count === 0) {
        // In a real app, never store plain text passwords. Use bcrypt.
        await db.run("INSERT INTO users (username, password, role, departmentId) VALUES ('admin', 'admin123', 'admin', 1), ('tech', 'tech123', 'tech', 1), ('user', 'user123', 'user', 4)");
    }

    const categories = await db.get('SELECT COUNT(id) as count FROM categories');
    if (categories.count === 0) {
        const seedCategories = [
            'ICT', 'Electrical', 'Plumbing', 'Mechanical',
            'Furniture', 'Buildings', 'Motor vehicle', 'Procurement of spares'
        ];
        const stmt = await db.prepare('INSERT INTO categories (name, inCharge) VALUES (?, ?)');
        for (const cat of seedCategories) {
            await stmt.run(cat, 'Unassigned');
        }
        await stmt.finalize();
    }

}

const ticketStatuses = {
    open: ['Open', 'In Progress', 'Awaiting User Response', 'Awaiting Parts'],
    closed: ['Resolved', 'Closed', 'Discarded']
};

module.exports = { openDb, initializeDatabase, ticketStatuses };
