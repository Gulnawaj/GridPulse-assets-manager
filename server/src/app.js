import express from "express";
import compression from "compression";
import cors from "cors";
import assets from "./routes/assets.routes.js";
import substations from "./routes/substations.routes.js";
import plan from "./routes/plan.routes.js";
import health from "./routes/health.routes.js";
import { checkDatabaseConnection } from "./controllers/health.controller.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { asyncHandler } from "./middleware/asyncHandler.js";

const app = express();
const allowedOrigins = new Set(
  ["http://localhost:5173", ...(process.env.FRONTEND_URL || "").split(",")]
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    const error = new Error("Origin not allowed by CORS");
    error.status = 403;
    return callback(error);
  },
};

app.set("trust proxy", 1);
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(compression());
app.use(express.json());
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    if (req.path.startsWith("/api/")) {
      console.log(`${req.method} ${req.path} ${Date.now() - startedAt}ms`);
    }
  });
  next();
});
app.get("/health", (req, res) => res.json({ status: "ok" }));
app.get("/", asyncHandler(async (req, res) => {
  const database = await checkDatabaseConnection();
  const databaseMessage = database.connected
    ? "DB connected"
    : "DB not connected";
  const databaseColor = database.connected ? "green" : "red";
  const statusPage = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>GridPulse API</title>
  </head>
  <body>
    <h1>GridPulse API is running</h1>
    <p style="color: ${databaseColor}">${databaseMessage}</p>
    <ul>
      <li><a href="/api/health">/api/health</a></li>
      <li><a href="/api/assets">/api/assets</a></li>
      <li><a href="/api/plan?budget=50000000">/api/plan?budget=50000000</a></li>
    </ul>
  </body>
</html>`;

  res.type("html").send(statusPage);
}));
app.use("/api/assets", assets);
app.use("/api/substations", substations);
app.use("/api", plan);
app.use("/api", health);
app.use((req, res) => {
  res.status(404).json({ error: { message: "Route not found" } });
});
app.use(errorHandler);
export default app;
