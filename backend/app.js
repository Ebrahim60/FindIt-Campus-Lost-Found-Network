import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

dotenv.config();

import authRoutes from "./routes/authRoutes.js";
import itemRoutes from "./routes/itemRoutes.js";
import claimRoutes from "./routes/claimRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import metaRoutes from "./routes/metaRoutes.js";

const app = express();

// Common middleware
app.use(
    cors({
        origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    })
);

app.use(express.json({ limit: "100kb" }));

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({ message: "FindIt API is running" });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/meta", metaRoutes);
app.use("/api", analyticsRoutes);

// 404 error handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

export { app };
