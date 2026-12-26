import express from "express";

import { protect } from "../middleware/authMiddleware.js";
import { getMeta } from "../controllers/metaController.js";

const router = express.Router();

router.get("/", protect, getMeta);

export default router;
