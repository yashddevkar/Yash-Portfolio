const express = require("express");
const { pool } = require("./authDatabase");

const router = express.Router();

// ======================================
// 1. Authentication Middleware
// ======================================

router.use((req, res, next) => {

    res.set("Cache-Control", "no-store");

    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    next();
});

// ======================================
// 2. Task Validation
// ======================================

function validateTask(req, res, next) {

    const {
        title,
        description = "",
        priority = "medium",
        status = "pending",
        due_date = null
    } = req.body || {};

    if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 150
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid task title (1-150 characters)."
        });
    }

    if (
        typeof description !== "string" ||
        description.length > 2000
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid task description."
        });
    }

    if (!["low", "medium", "high"].includes(priority)) {
        return res.status(400).json({
            success: false,
            message: "Invalid priority."
        });
    }

    if (!["pending", "in-progress", "completed"].includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Invalid task status."
        });
    }

    if (due_date !== null && due_date !== "") {

        const date = new Date(due_date);

        if (
            typeof due_date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(due_date) ||
            Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== due_date ||
            due_date.startsWith("0000")
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid due date."
            });
        }
    }

    req.task = {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        due_date: due_date || null
    };

    next();
}

// Validate task ID

router.param("id", (req, res, next, id) => {

    if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
        return res.status(400).json({
            success: false,
            message: "Invalid task ID."
        });
    }

    next();
});

// ======================================
// 3. CREATE Task
// ======================================

router.post("/", validateTask, async (req, res, next) => {

    try {

        const {
            title,
            description,
            priority,
            status,
            due_date
        } = req.task;

        const result = await pool.query(`
            INSERT INTO public.tasks
            (user_id, title, description, priority, status, due_date)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [
            req.session.userId,
            title,
            description,
            priority,
            status,
            due_date
        ]);

        res.status(201).json({
            success: true,
            message: "Task created successfully!",
            data: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
});

// ======================================
// 4. READ All Tasks
// ======================================

// ======================================
// 4. READ Tasks with Search, Filter
//    and Pagination
// ======================================

router.get("/", async (req, res, next) => {

    try {

        const {
            search = "",
            status = "all",
            priority = "all",
            page = "1",
            limit = "5"
        } = req.query;

        // Validate query parameters

        if (
            typeof search !== "string" ||
            search.length > 150 ||
            !["all", "pending", "in-progress", "completed"].includes(status) ||
            !["all", "low", "medium", "high"].includes(priority)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid search or filter parameters."
            });
        }

        const pageNumber = Number(page);
        const pageSize = Number(limit);

        if (
            typeof page !== "string" ||
            typeof limit !== "string" ||
            !Number.isInteger(pageNumber) ||
            !Number.isInteger(pageSize) ||
            pageNumber < 1 ||
            pageNumber > 100000 ||
            pageSize < 1 ||
            pageSize > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination parameters."
            });
        }

        const offset = (pageNumber - 1) * pageSize;

        // Only retrieve the logged-in user's tasks

        const values = [req.session.userId];

        let condition = "WHERE user_id = $1";

        // Search by title or description

        if (search.trim()) {

            values.push(`%${search.trim()}%`);

            condition += `
                AND (
                    title ILIKE $${values.length}
                    OR description ILIKE $${values.length}
                )
            `;
        }

        // Filter by status

        if (status !== "all") {

            values.push(status);

            condition += ` AND status = $${values.length}`;
        }

        // Filter by priority

        if (priority !== "all") {

            values.push(priority);

            condition += ` AND priority = $${values.length}`;
        }

        // Count matching tasks

        const countResult = await pool.query(`
            SELECT COUNT(*) AS total
            FROM public.tasks
            ${condition}
        `, values);

        const total = Number(countResult.rows[0].total);

        // Retrieve tasks with pagination

        const result = await pool.query(`
            SELECT *
            FROM public.tasks
            ${condition}
            ORDER BY id DESC
            LIMIT $${values.length + 1}
            OFFSET $${values.length + 2}
        `, [...values, pageSize, offset]);

        res.status(200).json({
            success: true,
            data: result.rows,
            pagination: {
                currentPage: pageNumber,
                limit: pageSize,
                totalTasks: total,
                totalPages: Math.max(
                    1,
                    Math.ceil(total / pageSize)
                )
            }
        });

    } catch (error) {

        next(error);
    }
});

// ======================================
// 5. READ Single Task
// ======================================

router.get("/:id", async (req, res, next) => {

    try {

        const result = await pool.query(`
            SELECT * FROM public.tasks
            WHERE id = $1 AND user_id = $2
        `, [
            req.params.id,
            req.session.userId
        ]);

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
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

// ======================================
// 6. UPDATE Task
// ======================================

router.put("/:id", validateTask, async (req, res, next) => {

    try {

        const {
            title,
            description,
            priority,
            status,
            due_date
        } = req.task;

        const result = await pool.query(`
            UPDATE public.tasks
            SET title = $1,
                description = $2,
                priority = $3,
                status = $4,
                due_date = $5,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $6 AND user_id = $7
            RETURNING *
        `, [
            title,
            description,
            priority,
            status,
            due_date,
            req.params.id,
            req.session.userId
        ]);

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Task updated successfully!",
            data: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
});

// ======================================
// 7. DELETE Task
// ======================================

router.delete("/:id", async (req, res, next) => {

    try {

        const result = await pool.query(`
            DELETE FROM public.tasks
            WHERE id = $1 AND user_id = $2
        `, [
            req.params.id,
            req.session.userId
        ]);

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Task deleted successfully!"
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;