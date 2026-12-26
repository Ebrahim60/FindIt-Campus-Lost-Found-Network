import express from "express";

import { protect } from "../middleware/authMiddleware.js";
import { getMyClaims, getClaimsToReview, reviewClaim } from "../controllers/claimController.js";

const router = express.Router();

router.get("/mine", protect, getMyClaims);

router.get("/review", protect, getClaimsToReview);

router.patch("/:id/review", protect, reviewClaim);

export default router;
