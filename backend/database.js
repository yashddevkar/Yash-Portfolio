
const { DatabaseSync } = require("node:sqlite");
const path = require("path");

// Connect to SQLite database
const db = new DatabaseSync(
    path.join(__dirname, "portfolio.db")
);

console.log("SQLite database connected successfully");

// Create projects table
db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        technologies TEXT NOT NULL,
        github_url TEXT,
        live_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// Create contact messages table
db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

console.log("Database tables created successfully");

// Export database connection
module.exports = db;
