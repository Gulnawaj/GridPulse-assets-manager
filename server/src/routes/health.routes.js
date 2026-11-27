// Defines the API endpoint used to check database connectivity.
import { Router } from "express";
import { getHealth } from "../controllers/health.controller.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/health", asyncHandler(getHealth));

export default router;
