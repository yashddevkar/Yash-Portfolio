require("dotenv").config();

const { Pool, neonConfig } = require("@neondatabase/serverless");

neonConfig.webSocketConstructor = require("ws");

// PostgreSQL database connection

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 30000
});

// Handle unexpected connection errors

pool.on("error", (error) => {
    console.error("PostgreSQL error:", error.code);
});

// Create authentication tables

async function initializeAuthDatabase() {

    await pool.query("SELECT 1");

    console.log("PostgreSQL connected successfully!");

    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(20) DEFAULT 'user'
                CHECK (role IN ('user', 'admin')),
            reset_token_hash VARCHAR(255),
            reset_token_expiry TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
    `);

    console.log("Users table created successfully!");
    await pool.query(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS recovery_code_hash VARCHAR(255);
`);

    console.log("Recovery code column created successfully!");
}

// Export database connection

module.exports = {
    pool,
    initializeAuthDatabase
};

// Test database connection directly

if (require.main === module) {
    initializeAuthDatabase()
        .catch(() => {
            console.error("Database connection failed.");
            process.exitCode = 1;
        })
        .finally(() => pool.end());
}