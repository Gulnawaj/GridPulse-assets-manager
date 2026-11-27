// Defines the substation listing API endpoint.
import { Router } from "express";
import { listSubstations } from "../controllers/substations.controller.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
const r = Router();

r.get("/", asyncHandler(listSubstations));
export default r;
