import bcrypt from "bcryptjs";
import dotenv from "dotenv";

import { connectDB, runQuery } from "./config/db.js";

dotenv.config();

// Create the admin account from the .env values
const seedAdmin = async () => {
    const name = process.env.ADMIN_NAME || "System Admin";
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const studentId = process.env.ADMIN_STUDENT_ID || "ADMIN-001";
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password || password.length < 8) {
        console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 characters) in .env first.");
        process.exit(1);
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const users = await runQuery("SELECT UserId FROM dbo.Users WHERE Email = @email", { email });

        if (users.length > 0) {
            await runQuery(
                "UPDATE dbo.Users SET Role = 'admin', PasswordHash = @passwordHash WHERE UserId = @userId",
                { userId: users[0].UserId, passwordHash: hashedPassword }
            );
            console.log(`Updated existing user ${email}: role = admin, password reset from .env`);
        } else {
            await runQuery(
                `INSERT INTO dbo.Users (FullName, Email, StudentId, PasswordHash, Role)
                 VALUES (@name, @email, @studentId, @passwordHash, 'admin')`,
                { name, email, studentId, passwordHash: hashedPassword }
            );
            console.log(`Admin account created: ${email}`);
        }
    } catch (error) {
        console.error(`Seed failed: ${error.message}`);
        process.exitCode = 1;
    } finally {
        const pool = await connectDB().catch(() => null);
        if (pool) await pool.close();
    }
};

seedAdmin();
