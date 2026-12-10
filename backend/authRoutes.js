const crypto = require("node:crypto");
const express = require("express");
const bcrypt = require("bcrypt");
const { rateLimit } = require("express-rate-limit");
const { pool } = require("./authDatabase");

const router = express.Router();

// Limit repeated registration requests

const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        success: false,
        message: "Too many attempts. Please try again later."
    }
});

// User Registration API

router.post("/register", registerLimiter, async (req, res) => {
    try {

        const { name, email, password } = req.body || {};

        // Input validation

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length < 2 || cleanName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 100 characters."
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(cleanEmail) || cleanEmail.length > 255) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        if (
            password.length < 15 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 15 characters and no more than 72 bytes."
            });
        }

        // Hash password

        const hashedPassword = await bcrypt.hash(password, 12);

        // Store user in PostgreSQL

        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role`,
            [cleanName, cleanEmail, hashedPassword, "user"]
        );

        return res.status(201).json({
            success: true,
            message: "Registration successful!",
            user: result.rows[0]
        });

    } catch (error) {

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Unable to register with this email."
            });
        }

        console.error("Registration error:", error.code);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
});
// Limit repeated login attempts

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        success: false,
        message: "Too many login attempts. Try again later."
    }
});

// Dummy hash to reduce account enumeration timing differences

const dummyHash = bcrypt.hashSync(
    require("node:crypto").randomBytes(32).toString("hex"),
    12
);

// User Login API

router.post("/login", loginLimiter, async (req, res) => {

    try {

        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            email.length > 255 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const result = await pool.query(
            `SELECT id, name, email, password_hash, role
             FROM users WHERE email = $1`,
            [email.trim().toLowerCase()]
        );

        const user = result.rows[0];

        const isMatch = await bcrypt.compare(
            password,
            user ? user.password_hash : dummyHash
        );

        if (!user || !isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Generate a new session after login

        req.session.regenerate((error) => {

            if (error) {
                return res.status(500).json({
                    success: false,
                    message: "Unable to create session."
                });
            }

            req.session.userId = user.id;

            req.session.save((error) => {

                if (error) {
                    return res.status(500).json({
                        success: false,
                        message: "Unable to save session."
                    });
                }

                return res.status(200).json({
                    success: true,
                    message: "Login successful!",
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        role: user.role
                    }
                });

            });

        });

    } catch (error) {

        console.error("Login error:", error.message);
        console.error("Error details:", error.stack);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });

    }

});
// ======================================
// Authentication Middleware
// ======================================

function requireAuth(req, res, next) {

    if (!req.session || !req.session.userId) {

        return res.status(401).json({
            success: false,
            message: "Please login first."
        });

    }

    next();
}


// ======================================
// Protected User Profile API
// ======================================

router.get("/profile", requireAuth, async (req, res) => {

    try {

        const result = await pool.query(
            `SELECT id, name, email, role, created_at
             FROM users WHERE id = $1`,
            [req.session.userId]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "User not found."
            });

        }

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            user: result.rows[0]
        });

    } catch (error) {

        console.error("Profile error:", error.code);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });

    }

});


// ======================================
// User Logout API
// ======================================

router.post("/logout", requireAuth, (req, res) => {

    req.session.destroy((error) => {

        if (error) {

            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });

        }

        res.clearCookie("portfolio.sid", {
            path: "/",
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        return res.status(200).json({
            success: true,
            message: "Logout successful!"
        });

    });

});
// ======================================
// Change Password API
// ======================================

router.post(
    "/change-password",
    requireAuth,
    loginLimiter,
    async (req, res) => {

        let client;

        try {

            const {
                currentPassword,
                newPassword,
                confirmPassword
            } = req.body || {};

            // Validate input

            if (
                typeof currentPassword !== "string" ||
                typeof newPassword !== "string" ||
                typeof confirmPassword !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "All fields are required."
                });
            }

            if (
                newPassword.length < 15 ||
                Buffer.byteLength(newPassword, "utf8") > 72 ||
                Buffer.byteLength(currentPassword, "utf8") > 72
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid password length."
                });
            }

            if (newPassword !== confirmPassword) {
                return res.status(400).json({
                    success: false,
                    message: "Passwords do not match."
                });
            }

            if (currentPassword === newPassword) {
                return res.status(400).json({
                    success: false,
                    message: "New password must be different."
                });
            }

            const userId = req.session.userId;

            // Retrieve current password hash

            const result = await pool.query(
                "SELECT password_hash FROM users WHERE id = $1",
                [userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "User not found."
                });
            }

            // Verify current password

            const oldHash = result.rows[0].password_hash;

            const isMatch = await bcrypt.compare(
                currentPassword,
                oldHash
            );

            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message: "Current password is incorrect."
                });
            }

            // Hash new password

            const hashedPassword = await bcrypt.hash(
                newPassword,
                12
            );

            client = await pool.connect();

            await client.query("BEGIN");

            // Update password

            const updated = await client.query(
                `UPDATE users
                 SET password_hash = $1,
                     reset_token_hash = NULL,
                     reset_token_expiry = NULL
                 WHERE id = $2 AND password_hash = $3`,
                [hashedPassword, userId, oldHash]
            );

            if (updated.rowCount !== 1) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "Password changed. Please login again."
                });
            }

            // Invalidate existing user sessions

            await client.query(
                `DELETE FROM user_sessions
                 WHERE sess->>'userId' = $1`,
                [String(userId)]
            );

            await client.query("COMMIT");

            // Clear current browser session

            req.session.destroy(() => {

                res.clearCookie("portfolio.sid", {
                    path: "/",
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production",
                    sameSite: "lax"
                });

                return res.status(200).json({
                    success: true,
                    message: "Password changed successfully! Please login again."
                });

            });

        } catch (error) {

            if (client) {
                await client.query("ROLLBACK").catch(() => { });
            }

            console.error("Change password error:", error);

            return res.status(500).json({
                success: false,
                message: "Internal server error."
            });

        } finally {

            if (client) {
                client.release();
            }

        }

    }
);
// ======================================
// Password Reset Rate Limiter
// ======================================

const resetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: {
        success: false,
        message: "Too many attempts. Try again later."
    }
});

// Generate Password Recovery Code

router.post(
    "/generate-recovery-code",
    requireAuth,
    loginLimiter,
    async (req, res) => {
        try {
            const { currentPassword } = req.body || {};

            if (
                typeof currentPassword !== "string" ||
                !currentPassword
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Current password is required."
                });
            }

            const result = await pool.query(
                "SELECT id, password_hash FROM users WHERE id = $1",
                [req.session.userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "User not found."
                });
            }

            const user = result.rows[0];

            const validPassword = await bcrypt.compare(
                currentPassword,
                user.password_hash
            );

            if (!validPassword) {
                return res.status(401).json({
                    success: false,
                    message: "Incorrect current password."
                });
            }

            const recoveryCode = crypto
                .randomBytes(16)
                .toString("hex");

            const recoveryHash = crypto
                .createHash("sha256")
                .update(recoveryCode)
                .digest("hex");

            const updated = await pool.query(
                `UPDATE users
                 SET recovery_code_hash = $1
                 WHERE id = $2 AND password_hash = $3`,
                [recoveryHash, user.id, user.password_hash]
            );

            if (updated.rowCount !== 1) {
                return res.status(409).json({
                    success: false,
                    message: "Please login again."
                });
            }

            res.set("Cache-Control", "no-store");

            return res.status(200).json({
                success: true,
                message: "Recovery code generated successfully!",
                recoveryCode
            });

        } catch (error) {
            console.error("Recovery code error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Internal server error."
            });
        }
    }
);
// ======================================
// Reset Password Using Recovery Code
// ======================================

router.post(
    "/reset-password",
    resetLimiter,
    async (req, res) => {

        let client;

        try {

            const {
                email,
                recoveryCode,
                newPassword,
                confirmPassword
            } = req.body || {};

            // Input validation

            if (
                typeof email !== "string" ||
                typeof recoveryCode !== "string" ||
                typeof newPassword !== "string" ||
                typeof confirmPassword !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "All fields are required."
                });
            }

            if (
                email.length > 255 ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
                !/^[a-fA-F0-9]{32}$/.test(recoveryCode.trim())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid email or recovery code."
                });
            }

            if (
                newPassword.length < 15 ||
                Buffer.byteLength(newPassword, "utf8") > 72
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid password length."
                });
            }

            if (newPassword !== confirmPassword) {
                return res.status(400).json({
                    success: false,
                    message: "Passwords do not match."
                });
            }

            // Hash the provided recovery code

            const recoveryHash = crypto
                .createHash("sha256")
                .update(recoveryCode.trim().toLowerCase())
                .digest("hex");

            // Hash the new password

            const hashedPassword = await bcrypt.hash(
                newPassword,
                12
            );

            client = await pool.connect();

            await client.query("BEGIN");

            // Verify recovery code and update password

            const result = await client.query(
                `UPDATE users
                 SET password_hash = $1,
                     recovery_code_hash = NULL,
                     reset_token_hash = NULL,
                     reset_token_expiry = NULL
                 WHERE email = $2
                 AND recovery_code_hash = $3
                 RETURNING id`,
                [
                    hashedPassword,
                    email.trim().toLowerCase(),
                    recoveryHash
                ]
            );

            if (result.rowCount !== 1) {

                await client.query("ROLLBACK");

                return res.status(400).json({
                    success: false,
                    message: "Invalid email or recovery code."
                });

            }

            const userId = result.rows[0].id;

            // Invalidate previous login sessions

            await client.query(
                `DELETE FROM user_sessions
                 WHERE sess->>'userId' = $1`,
                [String(userId)]
            );

            await client.query("COMMIT");

            res.set("Cache-Control", "no-store");

            return res.status(200).json({
                success: true,
                message: "Password reset successfully! Please login again and generate a new recovery code."
            });

        } catch (error) {

            if (client) {
                await client.query("ROLLBACK").catch(() => { });
            }

            console.error("Reset password error:", error.code);

            return res.status(500).json({
                success: false,
                message: "Internal server error."
            });

        } finally {

            if (client) {
                client.release();
            }

        }

    }
);
module.exports = router;