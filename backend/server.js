const path = require("node:path");
const { pool } = require("./authDatabase");
const sessionMiddleware = require("./sessionConfig");
require("dotenv").config();
const authRoutes = require("./authRoutes");
const express = require("express");
const cors = require("cors");
const db = require("./database");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger.json");
const { timingSafeEqual } = require("node:crypto");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "16kb" }));
// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));
// Swagger API Documentation
// Session Management
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

app.use("/api/auth", sessionMiddleware);

app.use("/api/auth", authRoutes);
app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument)
);

// Protect project management routes
function requireAdmin(req, res, next) {
    const key = process.env.ADMIN_API_KEY;
    const provided = req.get("x-api-key") || "";

    if (!key || key.length < 32) {
        return res.status(503).json({
            success: false,
            message: "Admin access is not configured"
        });
    }

    const a = Buffer.from(key);
    const b = Buffer.from(provided);

    if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized access"
        });
    }

    next();
}

// Validate project input
function validateProject(req, res, next) {
    const body = req.body || {};
    const fields = ["title", "description", "technologies"];

    for (const field of fields) {
        if (
            typeof body[field] !== "string" ||
            !body[field].trim() ||
            body[field].length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: `Invalid or missing ${field}`
            });
        }
    }

    for (const field of ["github_url", "live_url"]) {
        if (body[field] == null || body[field] === "") continue;

        try {
            if (typeof body[field] !== "string") throw new Error();

            const url = new URL(body[field]);

            if (!["https:", "http:"].includes(url.protocol)) {
                throw new Error();
            }
        } catch {
            return res.status(400).json({
                success: false,
                message: `Invalid ${field}`
            });
        }
    }

    next();
}

// Validate project ID
app.param("id", (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(Number(id))) {
        return res.status(400).json({
            success: false,
            message: "Invalid project ID"
        });
    }

    next();
});

// Home route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Yash Portfolio REST API is running"
    });
});

// GET: Retrieve all projects
app.get("/api/projects", (req, res) => {
    const projects = db.prepare(
        "SELECT * FROM projects ORDER BY id DESC"
    ).all();

    res.status(200).json({
        success: true,
        data: projects
    });
});

// GET: Retrieve a single project
app.get("/api/projects/:id", (req, res) => {
    const project = db.prepare(
        "SELECT * FROM projects WHERE id = ?"
    ).get(req.params.id);

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found"
        });
    }

    res.status(200).json({
        success: true,
        data: project
    });
});

// POST: Add a new project
app.post("/api/projects", requireAdmin, validateProject, (req, res) => {
    const {
        title,
        description,
        technologies,
        github_url,
        live_url
    } = req.body;

    const result = db.prepare(`
        INSERT INTO projects
        (title, description, technologies, github_url, live_url)
        VALUES (?, ?, ?, ?, ?)
    `).run(
        title.trim(),
        description.trim(),
        technologies.trim(),
        github_url || null,
        live_url || null
    );

    res.status(201).json({
        success: true,
        message: "Project added successfully",
        id: Number(result.lastInsertRowid)
    });
});

// PUT: Update an existing project
app.put("/api/projects/:id", requireAdmin, validateProject, (req, res) => {
    const {
        title,
        description,
        technologies,
        github_url,
        live_url
    } = req.body;

    const result = db.prepare(`
        UPDATE projects
        SET title = ?, description = ?, technologies = ?,
            github_url = ?, live_url = ?
        WHERE id = ?
    `).run(
        title.trim(),
        description.trim(),
        technologies.trim(),
        github_url || null,
        live_url || null,
        req.params.id
    );

    if (result.changes === 0) {
        return res.status(404).json({
            success: false,
            message: "Project not found"
        });
    }

    res.status(200).json({
        success: true,
        message: "Project updated successfully"
    });
});

// DELETE: Delete a project
app.delete("/api/projects/:id", requireAdmin, (req, res) => {
    const result = db.prepare(
        "DELETE FROM projects WHERE id = ?"
    ).run(req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({
            success: false,
            message: "Project not found"
        });
    }

    res.status(200).json({
        success: true,
        message: "Project deleted successfully"
    });
});

// POST: Save contact form messages
app.post("/api/contact", (req, res) => {
    const body = req.body || {};
    const fields = ["name", "email", "subject", "message"];

    for (const field of fields) {
        if (
            typeof body[field] !== "string" ||
            !body[field].trim() ||
            body[field].length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: `Invalid or missing ${field}`
            });
        }
    }

    const { name, email, subject, message } = body;

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
        return res.status(400).json({
            success: false,
            message: "Invalid email address"
        });
    }

    db.prepare(`
        INSERT INTO contacts (name, email, subject, message)
        VALUES (?, ?, ?, ?)
    `).run(
        name.trim(),
        email.trim(),
        subject.trim(),
        message.trim()
    );

    res.status(201).json({
        success: true,
        message: "Message submitted successfully"
    });
});
// PostgreSQL connection testing

app.get("/api/db-test", async (req, res) => {
    try {

        await pool.query("SELECT 1");

        return res.status(200).json({
            success: true,
            message: "PostgreSQL connection successful"
        });

    } catch (error) {

        console.error("Database test error:", error.message);

        return res.status(503).json({
            success: false,
            message: "Database connection unavailable"
        });

    }
});
// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

// Global error handling
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON request"
        });
    }

    if (err.status === 413) {
        return res.status(413).json({
            success: false,
            message: "Request is too large"
        });
    }

    console.error(err);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
