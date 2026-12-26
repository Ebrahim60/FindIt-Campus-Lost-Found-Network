import express from "express";

import { protect } from "../middleware/authMiddleware.js";
import {
    getItems,
    getItemById,
    getItemMatches,
    createItem,
    updateItem,
    deleteItem,
} from "../controllers/itemController.js";
import { createClaim } from "../controllers/claimController.js";

const router = express.Router();

router.get("/", protect, getItems);

router.post("/", protect, createItem);

router.get("/:id", protect, getItemById);

router.put("/:id", protect, updateItem);

router.delete("/:id", protect, deleteItem);

router.get("/:id/matches", protect, getItemMatches);

router.post("/:id/claims", protect, createClaim);

export default router;
