require("dotenv").config();

const db = require("./database");
const { pool } = require("./authDatabase");

async function migrateDatabase() {

    let client;

    try {

        // Read existing SQLite records
        const projects = db.prepare(
            "SELECT * FROM projects"
        ).all();

        const contacts = db.prepare(
            "SELECT * FROM contacts"
        ).all();

        // Connect to Neon PostgreSQL
        client = await pool.connect();

        await client.query("BEGIN");

        // Migrate projects
        for (const project of projects) {

            await client.query(`
                INSERT INTO public.projects
                (
                    id, title, description,
                    technologies, github_url,
                    live_url, created_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (id) DO NOTHING
            `, [
                project.id,
                project.title,
                project.description,
                project.technologies,
                project.github_url,
                project.live_url,
                project.created_at
            ]);
        }

        // Migrate contact messages
        for (const contact of contacts) {

            await client.query(`
                INSERT INTO public.contacts
                (
                    id, name, email,
                    subject, message, created_at
                )
                VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT (id) DO NOTHING
            `, [
                contact.id,
                contact.name,
                contact.email,
                contact.subject,
                contact.message,
                contact.created_at
            ]);
        }

        // Synchronize auto-increment IDs
        for (const table of ["projects", "contacts"]) {

            await client.query(`
                SELECT setval(
                    pg_get_serial_sequence(
                        'public.${table}', 'id'
                    ),
                    COALESCE(MAX(id), 1),
                    COUNT(*) > 0
                )
                FROM public.${table}
            `);
        }

        await client.query("COMMIT");

        console.log("Migration completed successfully!");
        console.log("Projects processed:", projects.length);
        console.log("Contacts processed:", contacts.length);

    } catch (error) {

        if (client) {
            await client.query("ROLLBACK");
        }

        console.error("Migration failed:", error.message);

        process.exitCode = 1;

    } finally {

        if (client) {
            client.release();
        }

        db.close();

        await pool.end();
    }
}

migrateDatabase();