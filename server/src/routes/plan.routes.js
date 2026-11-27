// Defines the maintenance plan and dashboard summary API endpoints.
import { Router } from "express";
import { getPlan, dashboard } from "../controllers/plan.controller.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
const r = Router();

r.get("/plan", asyncHandler(getPlan));
r.get("/dashboard/summary", asyncHandler(dashboard));
export default r;
