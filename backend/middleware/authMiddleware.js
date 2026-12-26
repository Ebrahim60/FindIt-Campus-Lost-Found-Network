import jwt from "jsonwebtoken";
import { runQuery } from "../config/db.js";

// Verify JWT token & authenticate the user
export const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
        return res.status(401).json({
            message: "Not authorized, no token",
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const users = await runQuery(
            "SELECT UserId, FullName, Email, StudentId, Role FROM dbo.Users WHERE UserId = @id",
            { id: decoded.id }
        );

        req.user = users[0];

        if (!req.user) {
            return res.status(401).json({
                message: "Not authorized, user not found",
            });
        }

        next();
    } catch (error) {
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Not authorized, token failed",
            });
        }

        next(error);
    }
};

// Allow access only to admin
export const adminOnly = (req, res, next) => {
    if (!req.user || req.user.Role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin only",
        });
    }

    next();
};
