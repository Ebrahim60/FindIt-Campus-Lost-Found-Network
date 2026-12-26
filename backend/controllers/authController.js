import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { runQuery } from "../config/db.js";
import { validateRegisterInput } from "../validation/validation.js";

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "8h",
    });
};

// Shape of the user sent to the frontend (never includes the password hash)
const formatUser = (user) => ({
    userId: user.UserId,
    fullName: user.FullName,
    email: user.Email,
    studentId: user.StudentId,
    role: user.Role,
});

// Register user
export const registerUser = async (req, res, next) => {
    try {
        const { errors, values } = validateRegisterInput(req.body);

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                message: "Please fix the highlighted fields",
                errors,
            });
        }

        const existingUsers = await runQuery(
            "SELECT Email, StudentId FROM dbo.Users WHERE Email = @email OR StudentId = @studentId",
            { email: values.email, studentId: values.studentId }
        );

        if (existingUsers.length > 0) {
            const duplicateErrors = {};

            if (existingUsers.some((user) => user.Email === values.email)) {
                duplicateErrors.email = "This email is already registered";
            }

            if (existingUsers.some((user) => user.StudentId.toLowerCase() === values.studentId.toLowerCase())) {
                duplicateErrors.studentId = "This student ID is already registered";
            }

            return res.status(409).json({
                message: "An account with these details already exists",
                errors: duplicateErrors,
            });
        }

        const hashedPassword = await bcrypt.hash(values.password, 10);

        // role is never read from the request, the database default ('user') is used
        const users = await runQuery(
            `INSERT INTO dbo.Users (FullName, Email, StudentId, PasswordHash)
             OUTPUT INSERTED.UserId, INSERTED.FullName, INSERTED.Email, INSERTED.StudentId, INSERTED.Role
             VALUES (@fullName, @email, @studentId, @passwordHash)`,
            {
                fullName: values.fullName,
                email: values.email,
                studentId: values.studentId,
                passwordHash: hashedPassword,
            }
        );

        const user = users[0];

        res.status(201).json({
            message: "User registered successfully",
            data: {
                token: generateToken(user.UserId),
                user: formatUser(user),
            },
        });
    } catch (error) {
        next(error);
    }
};

// Login user
export const loginUser = async (req, res, next) => {
    try {
        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = String(req.body?.password || "");

        if (!email || !password) {
            return res.status(400).json({
                message: "Enter your email and password",
            });
        }

        const users = await runQuery("SELECT * FROM dbo.Users WHERE Email = @email", { email });
        const user = users[0];

        const passwordMatches = user && (await bcrypt.compare(password, user.PasswordHash));

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Incorrect email or password",
            });
        }

        res.status(200).json({
            message: "Login successful",
            data: {
                token: generateToken(user.UserId),
                user: formatUser(user),
            },
        });
    } catch (error) {
        next(error);
    }
};

// Get logged-in user
export const getMe = async (req, res, next) => {
    try {
        res.status(200).json({
            data: { user: formatUser(req.user) },
        });
    } catch (error) {
        next(error);
    }
};
