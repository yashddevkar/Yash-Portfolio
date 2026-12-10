require("dotenv").config();

const session = require("express-session");
const PgStore = require("connect-pg-simple")(session);
const { pool } = require("./authDatabase");

if (!process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET.length < 32) {
    throw new Error("Invalid SESSION_SECRET");
}

const sessionStore = new PgStore({
    pool: pool,
    schemaName: "public",
    tableName: "user_sessions",
    createTableIfMissing: false,

    errorLog: (error) => {
        console.error("Session store error:", error.message);
    }
});

const sessionMiddleware = session({
    store: sessionStore,
    name: "portfolio.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
});

module.exports = sessionMiddleware;