const taskRoutes = require("./taskRoutes");
const path = require("node:path");
const { pool } = require("./authDatabase");
const sessionMiddleware = require("./sessionConfig");
require("dotenv").config();
const authRoutes = require("./authRoutes");
const express = require("express");
const cors = require("cors");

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
// TaskFlow APIs
app.use("/api/tasks", sessionMiddleware);
app.use("/api/tasks", taskRoutes);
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
// GET: Retrieve all projects
app.get("/api/projects", async (req, res, next) => {

    try {

        const result = await pool.query(
            "SELECT * FROM public.projects ORDER BY id DESC"
        );

        res.status(200).json({
            success: true,
            data: result.rows
        });

    } catch (error) {

        next(error);
    }
});

// GET: Retrieve a single project
// GET: Retrieve a single project
app.get("/api/projects/:id", async (req, res, next) => {

    try {

        const result = await pool.query(
            "SELECT * FROM public.projects WHERE id = $1",
            [req.params.id]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });

    } catch (error) {

        next(error);
    }
});

// POST: Add a new project
app.post("/api/projects", requireAdmin, validateProject, async (req, res, next) => {

    try {

        const {
            title,
            description,
            technologies,
            github_url,
            live_url
        } = req.body;

        const result = await pool.query(`
            INSERT INTO public.projects
            (title, description, technologies, github_url, live_url)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id
        `, [
            title.trim(),
            description.trim(),
            technologies.trim(),
            github_url || null,
            live_url || null
        ]);

        res.status(201).json({
            success: true,
            message: "Project added successfully",
            id: result.rows[0].id
        });

    } catch (error) {
        next(error);
    }
});

// PUT: Update an existing project
app.put("/api/projects/:id", requireAdmin, validateProject, async (req, res, next) => {

    try {

        const {
            title,
            description,
            technologies,
            github_url,
            live_url
        } = req.body;

        const result = await pool.query(`
            UPDATE public.projects
            SET title = $1,
                description = $2,
                technologies = $3,
                github_url = $4,
                live_url = $5
            WHERE id = $6
        `, [
            title.trim(),
            description.trim(),
            technologies.trim(),
            github_url || null,
            live_url || null,
            req.params.id
        ]);

        if (result.rowCount === 0) {

            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Project updated successfully"
        });

    } catch (error) {
        next(error);
    }
});

// DELETE: Delete a project
app.delete("/api/projects/:id", requireAdmin, async (req, res, next) => {

    try {

        const result = await pool.query(
            "DELETE FROM public.projects WHERE id = $1",
            [req.params.id]
        );

        if (result.rowCount === 0) {

            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Project deleted successfully"
        });

    } catch (error) {
        next(error);
    }
});

// POST: Save contact form messages
app.post("/api/contact", async (req, res, next) => {

    try {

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

        await pool.query(`
            INSERT INTO public.contacts
            (name, email, subject, message)
            VALUES ($1, $2, $3, $4)
        `, [
            name.trim(),
            email.trim(),
            subject.trim(),
            message.trim()
        ]);

        res.status(201).json({
            success: true,
            message: "Message submitted successfully"
        });

    } catch (error) {
        next(error);
    }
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
