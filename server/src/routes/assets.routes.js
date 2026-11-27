// Defines the asset and maintenance API endpoints.
import { Router } from "express";
import { z } from "zod";
import * as c from "../controllers/assets.controller.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
const r = Router();
const asset = z.object({
  name: z.string().min(2),
  type: z.enum([
    "POWER_TRANSFORMER",
    "CIRCUIT_BREAKER",
    "SWITCHGEAR",
    "SURGE_ARRESTER",
    "PROTECTION_RELAY",
    "STATION_BATTERY",
  ]),
  substationId: z.string(),
  installDate: z.string().refine((value) => {
    const date = new Date(value);
    return !Number.isNaN(date.valueOf()) && date <= new Date();
  }, "Install date is required and cannot be in the future"),
  expectedLifeYears: z.number().int().positive(),
  condition: z.enum(["GOOD", "FAIR", "POOR", "CRITICAL"]),
  criticality: z.enum(["LOW", "MEDIUM", "HIGH"]),
  customersServed: z.number().int().nonnegative(),
  hasBackup: z.boolean(),
  replacementCost: z.number().int().nonnegative(),
  manufacturer: z.string().min(1),
});
const log = z.object({
  date: z.string().refine((value) => {
    const date = new Date(value);
    return !Number.isNaN(date.valueOf()) && date <= new Date();
  }, "Maintenance date is required and cannot be in the future"),
  type: z.enum(["INSPECTION", "REPAIR", "OVERHAUL", "TESTING"]),
  notes: z.string().min(1, "Notes are required").max(500, "Notes must be 500 characters or fewer"),
  cost: z.number().int().nonnegative(),
  conditionAfter: z.enum(["GOOD", "FAIR", "POOR", "CRITICAL"]).optional(),
});
r.get("/", asyncHandler(c.listAssets));
r.post("/", validate(asset), asyncHandler(c.createAsset));

r.get("/:id", asyncHandler(c.getAsset));
r.put("/:id", validate(asset.partial()), asyncHandler(c.updateAsset));
r.delete("/:id", asyncHandler(c.deleteAsset));

r.post("/:id/maintenance", validate(log), asyncHandler(c.addMaintenance));
export default r;
