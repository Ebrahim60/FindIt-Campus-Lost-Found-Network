import express from "express";

import { protect } from "../middleware/authMiddleware.js";
import { getDashboard, getReports } from "../controllers/analyticsController.js";

const router = express.Router();

router.get("/dashboard", protect, getDashboard);

router.get("/reports", protect, getReports);

export default router;
